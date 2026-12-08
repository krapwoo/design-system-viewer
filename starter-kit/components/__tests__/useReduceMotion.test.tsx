// Ported from QQ's `useReduceMotion.test.ts`: the pure subscription function, against a fake source.
import { describe, it, afterEach, mock } from 'node:test';
import assert from 'node:assert/strict';
import { act, useState } from 'react';
import { settle, withKitAsync } from '../../../test/renderKit';
import { setReduceMotion } from '../../../test/domBootstrap';
// After renderKit/domBootstrap, which must be the first thing to load react-native-web.
import { subscribeReduceMotion, useReduceMotion } from '../useReduceMotion';

function fakeSource(initial: boolean | Error) {
  let listener: ((enabled: boolean) => void) | undefined;
  const remove = mock.fn();
  const source = {
    isReduceMotionEnabled: mock.fn(() => (initial instanceof Error ? Promise.reject(initial) : Promise.resolve(initial))),
    addEventListener: mock.fn((_event: string, callback: (enabled: boolean) => void) => {
      listener = callback;
      return { remove };
    }),
  };
  return { source: source as never, emit: (value: boolean) => listener?.(value), remove };
}

describe('subscribeReduceMotion', () => {
  it('reports the initial OS setting', async () => {
    const { source } = fakeSource(true);
    const onChange = mock.fn();
    subscribeReduceMotion(source, onChange);
    await Promise.resolve();
    assert.deepEqual(onChange.mock.calls.map((call) => call.arguments), [[true]]);
  });

  it('follows reduceMotionChanged', () => {
    const { source, emit } = fakeSource(false);
    const onChange = mock.fn();
    subscribeReduceMotion(source, onChange);
    emit(true);
    assert.deepEqual(onChange.mock.calls.at(-1)?.arguments, [true]);
  });

  it('ignores a late initial read and later events after cleanup, and removes the subscription', async () => {
    const { source, emit, remove } = fakeSource(true);
    const onChange = mock.fn();
    const cleanup = subscribeReduceMotion(source, onChange);
    cleanup();
    await Promise.resolve();
    emit(true);
    assert.equal(onChange.mock.callCount(), 0);
    assert.equal(remove.mock.callCount(), 1);
  });

  it('does not let a late initial read override a newer change event', async () => {
    const { source, emit } = fakeSource(false);
    const onChange = mock.fn();
    subscribeReduceMotion(source, onChange);
    emit(true);
    await Promise.resolve();
    assert.deepEqual(onChange.mock.calls.map((call) => call.arguments), [[true]]);
  });

  it('survives a rejected initial read', async () => {
    const { source } = fakeSource(new Error('unsupported'));
    const onChange = mock.fn();
    subscribeReduceMotion(source, onChange);
    await Promise.resolve();
    assert.equal(onChange.mock.callCount(), 0);
  });
});

// The real hook against react-native-web's AccessibilityInfo, which the harness drives through
// `setReduceMotion`. Two consumers are mounted together on one persistent React root; the one that
// mounted first goes away and the other must still follow the OS setting.
describe('useReduceMotion with several consumers', () => {
  afterEach(() => setReduceMotion(false));

  const seen: Record<string, boolean> = {};
  function Probe({ id }: { id: string }) {
    seen[id] = useReduceMotion();
    return null;
  }
  let hideFirst: () => void = () => {};
  function Harness() {
    const [showFirst, setShowFirst] = useState(true);
    hideFirst = () => setShowFirst(false);
    // The `false` slot keeps the second probe in place, so it is not remounted when the first goes.
    return (
      <>
        {showFirst && <Probe id="first" />}
        <Probe id="second" />
      </>
    );
  }

  it('starts false, and the remaining consumer still follows a change after another unmounts', async () => {
    await withKitAsync(<Harness />, async () => {
      await settle();
      assert.deepEqual(seen, { first: false, second: false });
      await act(async () => { hideFirst(); });
      await act(async () => { setReduceMotion(true); });
      assert.equal(seen.second, true, 'the surviving consumer missed the change');
      await act(async () => { setReduceMotion(false); });
      assert.equal(seen.second, false, 'the surviving consumer missed the change back');
    });
  });
});
