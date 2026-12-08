import React, { useEffect, useRef } from 'react';
import { View, Animated, Easing, StyleSheet, type StyleProp, type ViewStyle } from 'react-native';
import Svg, { Path, type PathProps } from 'react-native-svg';
import { DS_SEMANTIC, DS_MOTION_LOOP_DURATION } from '../../tokens';
import { useReduceMotion } from '../useReduceMotion';

// `Animated.createAnimatedComponent` forces `collapsable: false` onto the wrapped component's
// props (so the native view isn't flattened out from under the native driver) — react-native-svg's
// web shim doesn't recognize `collapsable` and passes it straight through to the DOM, so an
// animated Path would otherwise log "Received `false` for a non-boolean attribute `collapsable`."
// This wrapper drops it before it reaches the real Path; native platforms never read it off Path.
const AnimatedPath = Animated.createAnimatedComponent(
  React.forwardRef<unknown, PathProps & { collapsable?: boolean }>(({ collapsable: _collapsable, ...rest }, ref) => (
    <Path ref={ref as never} {...rest} />
  )),
);

// A 20×20 viewBox, ~292° arc (radius 9, centre 10,10), 2px stroke. The arc is a single stroke whose
// dash exactly covers its length, so animating the dash offset draws it on (fills) then off (empties).
const ARC_PATH =
  'M19 10C19 11.9289 18.3803 13.8067 17.2323 15.3567C16.0843 16.9067 14.4687 18.0468 12.6236 18.6091C10.7785 19.1714 8.8016 19.126 6.98426 18.4797C5.16692 17.8334 3.6053 16.6203 2.52959 15.0193C1.45388 13.4182 0.920996 11.514 1.00948 9.58714C1.09796 7.66032 1.80313 5.81291 3.02105 4.3172C4.23897 2.8215 5.9052 1.75664 7.77412 1.2796C9.64305 0.802556 11.6158 0.938564 13.4016 1.66758';
const ARC_LEN = 45.9;

export type LoadingVariant = 'circle' | 'linear';

export interface LoadingProps {
  /** Which shape to render. @default 'circle' */
  variant?: LoadingVariant;
  /** Diameter in px — circle only. @default 20 */
  size?: number;
  /** Track width — linear only. @default '100%' */
  width?: number | `${number}%`;
  /** Track/bar thickness — linear only. @default 4 */
  height?: number;
  /** Stroke (circle) / fill (linear) colour. Defaults to the regular text colour. */
  color?: string;
  /** Track (background) colour — linear only. */
  trackColor?: string;
  /** One fill→empty cycle duration in ms. @default DS_MOTION_LOOP_DURATION.spinner (1200) */
  duration?: number;
  style?: StyleProp<ViewStyle>;
}

/**
 * Indeterminate loader — the shape fills up, empties out, then fills again, seamlessly, in either of
 * two variants:
 *  - `circle` (default): a dash slides across the arc's own length over a 2× period, so a single
 *    continuous timing produces the fill→empty→fill motion.
 *  - `linear`: a bar's width animates 0→100%→0% explicitly (two phases — there's no dash-slide
 *    equivalent for a plain width fill).
 * Both are JS-driven (`useNativeDriver: false`), so Fabric-safe: a continuous loop on an
 * always-mounted view, no imperative setValue. Used internally by Button and Pill for their own
 * loading states (circle).
 *
 * With OS Reduce Motion on — and until that setting is known — nothing moves: the circle shows its full
 * open arc and the linear bar a fixed centred third of the track (a still cue, not a progress value).
 * Turning Reduce Motion off, or remounting, starts the animation afresh from its start.
 */
export function Loading({
  variant = 'circle',
  size = 20,
  width = '100%',
  height = 4,
  color = DS_SEMANTIC.text.regular,
  trackColor = DS_SEMANTIC.surface.muted,
  duration = DS_MOTION_LOOP_DURATION.spinner,
  style,
}: LoadingProps) {
  // Still until the OS setting is known (`true` initial), and while Reduce Motion is on. The animated
  // part is a separate inner element, so each (re)start mounts fresh animated state and each stop is
  // an unmount — the accessible wrapper / track stays put throughout.
  const still = useReduceMotion(true);

  if (variant === 'linear') {
    return (
      <View
        style={[styles.track, { width, height, backgroundColor: trackColor, borderRadius: height / 2 }, style]}
        accessible
        accessibilityRole="progressbar"
        accessibilityLabel="Loading"
      >
        {still ? (
          <View style={[styles.fill, styles.stillFill, { height, backgroundColor: color, borderRadius: height / 2 }]} />
        ) : (
          <LinearFill height={height} color={color} duration={duration} />
        )}
      </View>
    );
  }

  return (
    // The accessibility props live on this wrapping View, not the Svg: react-native-svg's web shim
    // forwards unrecognized props straight to the DOM, and `accessible`/`accessibilityRole` would
    // otherwise log "Received `true`/`\"progressbar\"` for a non-boolean/non-standard attribute."
    <View style={style} accessible accessibilityRole="progressbar" accessibilityLabel="Loading">
      <Svg width={size} height={size} viewBox="0 0 20 20" fill="none">
        {still ? (
          <Path d={ARC_PATH} stroke={color} strokeWidth={2} strokeDasharray={ARC_LEN} strokeDashoffset={0} />
        ) : (
          <CircleArc color={color} duration={duration} />
        )}
      </Svg>
    </View>
  );
}

/** Animated circle arc: the dash offset slides ARC_LEN → -ARC_LEN on a loop. Mounting starts it, unmounting stops it. */
function CircleArc({ color, duration }: { color: string; duration: number }) {
  const progress = useRef(new Animated.Value(ARC_LEN)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(progress, { toValue: -ARC_LEN, duration, easing: Easing.inOut(Easing.ease), useNativeDriver: false }),
    );
    loop.start();
    return () => loop.stop();
  }, [duration, progress]);
  return <AnimatedPath d={ARC_PATH} stroke={color} strokeWidth={2} strokeDasharray={ARC_LEN} strokeDashoffset={progress} />;
}

/** Animated linear fill: width 0 → 100% → 0 on a loop. Mounting starts it, unmounting stops it. */
function LinearFill({ height, color, duration }: { height: number; color: string; duration: number }) {
  const progress = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(progress, { toValue: 1, duration, easing: Easing.inOut(Easing.ease), useNativeDriver: false }),
        Animated.timing(progress, { toValue: 0, duration, easing: Easing.inOut(Easing.ease), useNativeDriver: false }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [duration, progress]);
  const fillWidth = progress.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] });
  return <Animated.View style={[styles.fill, { height, backgroundColor: color, width: fillWidth, borderRadius: height / 2 }]} />;
}

const styles = StyleSheet.create({
  track: { overflow: 'hidden' },
  fill: { position: 'absolute', left: 0, top: 0 },
  // Still form of the linear bar: a fixed centred third of the track — indeterminate, not a value.
  stillFill: { left: '33.333%', width: '33.333%' },
});
