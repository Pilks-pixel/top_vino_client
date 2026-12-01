/**
 * @filename: lint-staged.config.js
 * @type {import('lint-staged').Configuration}
 */
export default {
  // ESLint runs before Prettier in one list so they never touch a file at once.
  "*.{js,mjs,ts,tsx}": ["eslint --no-warn-ignored", "prettier --write"],
  "*.{json,css,html}": ["prettier --write"],
};
