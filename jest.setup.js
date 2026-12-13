// Jest setup file for React Native Testing Library
const path = require('path');

require('@testing-library/react-native/dont-cleanup-after-each');

// Mock react-native-reanimated
jest.mock('react-native-reanimated', () => {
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

  return {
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
});

// Mock react-native-svg
jest.mock('react-native-svg', () => {
  const mockReact = require('react');
  const Svg = (props) => mockReact.createElement('Svg', props, props.children);
  const Path = (props) => mockReact.createElement('Path', props);
  
  return {
    __esModule: true,
    default: Svg,
    Svg,
    Path,
  };
});
