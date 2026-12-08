// Loading stays still until Reduce Motion is known to be off, and follows the OS setting live. The
// real hook runs against react-native-web's AccessibilityInfo (driven by `setReduceMotion`); only the
// initial read is stubbed where a test needs it pending or rejected. Motion is observed through
// `Animated.loop` start/stop, not wall-clock sampling.
import { describe, it, afterEach, mock } from 'node:test';
import assert from 'node:assert/strict';
import { act } from 'react';
import { declaredStyle, renderKit, settle } from '../../../../test/renderKit';
import { setReduceMotion } from '../../../../test/domBootstrap';
// After renderKit/domBootstrap, which must be the first thing to load react-native-web.
import { AccessibilityInfo, Animated } from 'react-native';
import { Loading, type LoadingVariant } from '../Loading';

/** Counts loops started and stopped, without running any animation. */
function spyLoops() {
  const count = { starts: 0, stops: 0 };
  mock.method(Animated, 'loop', (() => ({
    start: () => { count.starts++; },
    stop: () => { count.stops++; },
  })) as never);
  return count;
}

function stubRead(read: () => Promise<boolean>) {
  mock.method(AccessibilityInfo, 'isReduceMotionEnabled', read as never);
}

/** The named accessible wrapper, and the static shape that is drawn while nothing moves. */
function assertStillCue(container: HTMLElement, variant: LoadingVariant) {
  const wrapper = container.firstElementChild as HTMLElement;
  assert.equal(wrapper.getAttribute('role'), 'progressbar');
  assert.equal(wrapper.getAttribute('aria-label'), 'Loading');
  if (variant === 'circle') {
    assert.ok(wrapper.querySelector('path'), 'the arc is drawn');
  } else {
    const fill = wrapper.firstElementChild as HTMLElement;
    assert.ok(fill, 'the fill is drawn');
    // A fixed third of the track, centred: declared in the stylesheet, not driven inline by an animation.
    const declared = declaredStyle(fill);
    assert.ok(Math.abs(parseFloat(declared.width) - 33.333) < 0.01, `fill width ${declared.width}`);
    assert.ok(Math.abs(parseFloat(declared.left) - 33.333) < 0.01, `fill left ${declared.left}`);
  }
}

for (const variant of ['circle', 'linear'] as const) {
  describe(`Loading ${variant} and Reduce Motion`, () => {
    afterEach(() => {
      mock.restoreAll();
      setReduceMotion(false);
    });

    it('stays still, and named, while the read is pending; starts once it resolves to off', async () => {
      const loops = spyLoops();
      let resolve!: (value: boolean) => void;
      stubRead(() => new Promise<boolean>((done) => { resolve = done; }));
      const { container, cleanup } = renderKit(<Loading variant={variant} />);
      try {
        await settle();
        assert.equal(loops.starts, 0, 'moved before the setting was known');
        assertStillCue(container, variant);
        await act(async () => { resolve(false); });
        assert.equal(loops.starts, 1);
      } finally {
        cleanup();
      }
    });

    it('stays still, and named, when the read is rejected', async () => {
      const loops = spyLoops();
      stubRead(() => Promise.reject(new Error('unsupported')));
      const { container, cleanup } = renderKit(<Loading variant={variant} />);
      try {
        await settle();
        assert.equal(loops.starts, 0);
        assertStillCue(container, variant);
      } finally {
        cleanup();
      }
    });

    it('stays still, and named, when Reduce Motion is already on', async () => {
      const loops = spyLoops();
      setReduceMotion(true);
      const { container, cleanup } = renderKit(<Loading variant={variant} />);
      try {
        await settle();
        assert.equal(loops.starts, 0);
        assertStillCue(container, variant);
      } finally {
        cleanup();
      }
    });

    it('follows the OS setting live: stops on, restarts on off, stops on unmount', async () => {
      const loops = spyLoops();
      const { container, cleanup } = renderKit(<Loading variant={variant} />);
      try {
        await settle();
        assert.deepEqual(loops, { starts: 1, stops: 0 });
        await act(async () => { setReduceMotion(true); });
        assert.deepEqual(loops, { starts: 1, stops: 1 });
        assertStillCue(container, variant);
        await act(async () => { setReduceMotion(false); });
        assert.deepEqual(loops, { starts: 2, stops: 1 });
      } finally {
        cleanup();
      }
      assert.deepEqual(loops, { starts: 2, stops: 2 });
    });
  });
}
