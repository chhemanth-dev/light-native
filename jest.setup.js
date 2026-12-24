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

// Mock expo-crypto for encryption service tests
jest.mock('expo-crypto', () => ({
  digestStringAsync: jest.fn((algorithm, data, options) => {
    // Simple mock implementation using Node's crypto module
    const crypto = require('crypto');
    const hash = crypto.createHash('sha256');
    hash.update(data);
    return Promise.resolve(hash.digest('hex'));
  }),
  getRandomBytesAsync: jest.fn((length) => {
    // Generate random bytes for testing
    const crypto = require('crypto');
    return Promise.resolve(new Uint8Array(crypto.randomBytes(length)));
  }),
  CryptoDigestAlgorithm: {
    SHA256: 'SHA256',
  },
  CryptoEncoding: {
    HEX: 'hex',
    BASE64: 'base64',
  },
}));

// Mock @react-native-community/netinfo
jest.mock('@react-native-community/netinfo', () => ({
  __esModule: true,
  default: {
    fetch: jest.fn(() =>
      Promise.resolve({
        type: 'wifi',
        isConnected: true,
        isInternetReachable: true,
      })
    ),
    addEventListener: jest.fn((callback) => {
      // Return unsubscribe function
      return jest.fn();
    }),
  },
}));

// Mock expo-battery
jest.mock('expo-battery', () => ({
  getBatteryStateAsync: jest.fn(() => Promise.resolve(2)), // CHARGING = 2
  getBatteryLevelAsync: jest.fn(() => Promise.resolve(0.8)), // 80%
  BatteryState: {
    UNKNOWN: 0,
    UNPLUGGED: 1,
    CHARGING: 2,
    FULL: 3,
  },
}));

// Mock expo-notifications for SyncScheduler Task 10.4
jest.mock('expo-notifications', () => ({
  scheduleNotificationAsync: jest.fn(() => Promise.resolve('notification-id')),
  setNotificationHandler: jest.fn(),
  AndroidNotificationPriority: {
    MIN: 'min',
    LOW: 'low',
    DEFAULT: 'default',
    HIGH: 'high',
    MAX: 'max',
  },
}));

// Mock @expo/vector-icons for Voice UI tests
jest.mock('@expo/vector-icons', () => {
  const mockReact = require('react');
  return {
    Ionicons: mockReact.forwardRef((props, ref) => {
      return mockReact.createElement('Ionicons', { ...props, ref });
    }),
  };
});
