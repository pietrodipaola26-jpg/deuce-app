// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*'],
  },
  {
    files: ["src/**/*.{ts,tsx}"],
    ignores: ["src/components/text.tsx"],
    rules: {
      // React Native's own would skip the website's typefaces.
      "no-restricted-imports": [
        "error",
        { paths: [{ name: "react-native", importNames: ["Text", "TextInput"], message: "Use @/components/text." }] },
      ],
    },
  },
]);
