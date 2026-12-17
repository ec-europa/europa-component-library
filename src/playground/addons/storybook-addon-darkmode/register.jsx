import React, { useState } from 'react';
import { addons, types, useStorybookApi } from 'storybook/manager-api';
import { createTheme, DARK_MODE_STORAGE_KEY, getIsDarkMode } from './theme.js';

const ADDON_ID = 'ecl/storybook/darkmode';
const TOOL_ID = `${ADDON_ID}/tool`;

function DarkModeToggle() {
  const api = useStorybookApi();
  const [isDarkMode, setIsDarkMode] = useState(getIsDarkMode);
  const system = process.env.STORYBOOK_SYSTEM;

  const toggleDarkMode = () => {
    const nextIsDarkMode = !isDarkMode;
    window.localStorage.setItem(
      DARK_MODE_STORAGE_KEY,
      nextIsDarkMode ? 'dark' : 'light',
    );
    setIsDarkMode(nextIsDarkMode);
    api.setOptions({ theme: createTheme(nextIsDarkMode, system) });
  };

  return (
    <button
      type="button"
      aria-label={`Switch to ${isDarkMode ? 'light' : 'dark'} mode`}
      aria-pressed={isDarkMode}
      title={`Switch to ${isDarkMode ? 'light' : 'dark'} mode`}
      onClick={toggleDarkMode}
      style={{
        alignItems: 'center',
        background: 'transparent',
        border: 0,
        color: 'inherit',
        cursor: 'pointer',
        display: 'flex',
        height: '100%',
        justifyContent: 'center',
        padding: '0 12px',
      }}
    >
      <svg
        aria-hidden="true"
        fill="none"
        height="16"
        viewBox="0 0 24 24"
        width="16"
        stroke="currentColor"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth="2"
      >
        {isDarkMode ? (
          <>
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2m0 16v2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42M2 12h2m16 0h2M4.93 19.07l1.42-1.42m11.3-11.3 1.42-1.42" />
          </>
        ) : (
          <path d="M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6.5 6.5 0 0 0 8.268 8.268c.344-.215.825-.003.803.401" />
        )}
      </svg>
    </button>
  );
}

addons.register(ADDON_ID, () => {
  addons.add(TOOL_ID, {
    type: types.TOOL,
    title: 'Dark mode',
    render: () => <DarkModeToggle />,
  });
});
