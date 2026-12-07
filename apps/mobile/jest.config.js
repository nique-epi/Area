const expoPreset = require('jest-expo/jest-preset');

// gluestack-ui, Uniwind and Legend Motion ship untranspiled ESM: let Babel
// transform them on top of the packages jest-expo already allows.
const [nodeModulesPattern, ...otherPatterns] =
  expoPreset.transformIgnorePatterns;

module.exports = {
  preset: 'jest-expo',
  transformIgnorePatterns: [
    nodeModulesPattern.replace('(?!(', '(?!(@gluestack-ui|@legendapp|uniwind|'),
    ...otherPatterns,
  ],
};
