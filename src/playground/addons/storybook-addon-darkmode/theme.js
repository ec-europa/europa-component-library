import { create } from 'storybook/theming';

export const DARK_MODE_STORAGE_KEY = 'ecl-storybook-dark-mode';

export function getIsDarkMode() {
  return (
    typeof window !== 'undefined' &&
    window.localStorage.getItem(DARK_MODE_STORAGE_KEY) === 'dark'
  );
}

export function createTheme(isDarkMode, system) {
  return create({
    base: isDarkMode ? 'dark' : 'light',
    brandTitle: `ECL v5 ${system}`,
    brandUrl: 'https://github.com/ec-europa/europa-component-library',
  });
}
