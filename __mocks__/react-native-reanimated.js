// Mock for react-native-reanimated
const mockSharedValue = (value) => ({
  value,
  addListener: () => {},
  removeListener: () => {},
  hasListeners: () => false,
  modify: () => {},
});

const mockUseAnimatedStyle = (callback) => {
  return callback();
};

const Reanimated = {
  default: {
    call: () => {},
    View: 'Animated.View',
  },
  View: 'Animated.View',
  useSharedValue: mockSharedValue,
  useAnimatedStyle: mockUseAnimatedStyle,
  withTiming: (value) => value,
  withSpring: (value) => value,
  withRepeat: (value) => value,
  withSequence: (...values) => values[values.length - 1],
  cancelAnimation: () => {},
  Easing: {
    linear: () => {},
    inOut: (fn) => fn || (() => {}),
    out: (fn) => fn || (() => {}),
    in: (fn) => fn || (() => {}),
    sin: () => {},
    ease: () => {},
    quad: () => {},
  },
  interpolate: (value, input, output) => output[0],
  createAnimatedComponent: (Component) => Component,
};

module.exports = Reanimated;
