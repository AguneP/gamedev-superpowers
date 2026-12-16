const tokenOnly = [/^var\(--/, 'inherit'];

export default {
  overrides: [{ files: ['**/*.astro'], customSyntax: 'postcss-html' }],
  ignoreFiles: ['**/tokens.css', '**/fonts.css'],
  rules: {
    'color-no-hex': true,
    'color-named': 'never',
    'function-disallowed-list': ['rgb', 'rgba', 'hsl', 'hsla', 'oklch', 'light-dark'],
    'declaration-property-unit-disallowed-list': {
      '/^(margin|padding|inset|gap|row-gap|column-gap|border|outline|font-size|line-height|letter-spacing|transition|animation|box-shadow|flex|grid-template|width|height|min-width|min-height|max-width|max-height)/': [
        'px', 'rem', 'em', 'ms', 's',
      ],
    },
    'declaration-property-value-allowed-list': {
      'font-family': tokenOnly,
      'font-size': tokenOnly,
      'font-weight': tokenOnly,
      'line-height': tokenOnly,
      'letter-spacing': tokenOnly,
      'z-index': tokenOnly,
      '/^border.*-radius$/': tokenOnly,
    },
  },
};
