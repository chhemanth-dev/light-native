// Mock for react-native-svg
const React = require('react');

const Svg = (props) => React.createElement('Svg', props, props.children);
const Path = (props) => React.createElement('Path', props);

module.exports = {
  default: Svg,
  Svg,
  Path,
};
