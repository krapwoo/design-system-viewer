import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

type ReduceMotionSource = Pick<typeof AccessibilityInfo, 'isReduceMotionEnabled' | 'addEventListener'>;

/**
 * Reads the OS reduce-motion setting once, then follows `reduceMotionChanged` until the returned
 * cleanup runs. Split out from {@link useReduceMotion} so the subscription logic is testable without
 * a hook runner.
 */
export function subscribeReduceMotion(source: ReduceMotionSource, onChange: (enabled: boolean) => void): () => void {
  let active = true;
  // A `reduceMotionChanged` event is newer than any initial read still in flight, so a late read must
  // not override it.
  let eventSeen = false;
  source.isReduceMotionEnabled().then(
    (enabled) => {
      if (active && !eventSeen) onChange(enabled);
    },
    () => {},
  );
  // react-native-web returns nothing here when the platform has no preference to watch.
  const subscription = source.addEventListener('reduceMotionChanged', (enabled) => {
    eventSeen = true;
    if (active) onChange(enabled);
  }) as ReturnType<typeof AccessibilityInfo.addEventListener> | undefined;
  return () => {
    active = false;
    subscription?.remove();
  };
}

// One `AccessibilityInfo` subscription shared by every mounted consumer. react-native-web keeps its
// handlers keyed by the handler's source text, so two identical per-consumer handlers collide and
// removing one silently detaches the other — the shared subscription is present only while at least
// one consumer is mounted, and its callbacks belong to that run alone.
type Listener = (enabled: boolean) => void;
const listeners = new Set<Listener>();
let stopShared: (() => void) | undefined;
// The last value this run successfully learned (false included); reset when the run ends.
let known: boolean | undefined;

function subscribeShared(listener: Listener): () => void {
  listeners.add(listener);
  if (known !== undefined) listener(known);
  if (!stopShared) {
    stopShared = subscribeReduceMotion(AccessibilityInfo, (enabled) => {
      known = enabled;
      for (const each of [...listeners]) each(enabled);
    });
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      stopShared?.();
      stopShared = undefined;
      known = undefined;
    }
  };
}

/**
 * True when the user has asked the OS to reduce motion. Starts as `initial` (the setting is only
 * readable asynchronously; default `false`) and updates as soon as it resolves or changes — animated
 * components should render a static equivalent while this is true. Pass `true` to stay still until the
 * setting is known: a failed initial read then keeps the value `true` until a real change event.
 */
export function useReduceMotion(initial = false): boolean {
  const [reduceMotion, setReduceMotion] = useState(initial);
  useEffect(() => subscribeShared(setReduceMotion), []);
  return reduceMotion;
}
