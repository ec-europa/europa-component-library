---
name: ecl-edit-story
description: Adds or changes Storybook stories and controls for ECL components ({name}.story.js) — the getArgs / getArgTypes / prepareData pattern, new story variants, toggles for optional content, conditional controls, EC color-mode and icon-picker controls. Use when the user asks to add, fix or tweak a story, a Storybook control/arg, or the Twig include example shown in the notes panel.
---

# ECL Storybook stories and controls

ECL stories follow a specific three-function pattern. Understanding it is required before
adding or modifying any story controls.

Specialised controls have their own reference — read it only when the task needs it:

- [reference/color-mode-control.md](reference/color-mode-control.md) — EC `color_mode`
  select (shared helper, EU-safe)
- [reference/icon-picker.md](reference/icon-picker.md) — Phosphor icon select with a
  `'none'` option

## Before making any changes

Read these two files first — their actual content determines what you can and cannot do:

1. **`{name}.story.js`** — understand the existing `getArgs` / `getArgTypes` / `prepareData`
   signatures. In more complex components they accept `data` as an argument and conditionally
   add controls based on what the data contains (e.g. `if (data.picture) { ... }`).
2. **`demo/`** — list the directory. There may be multiple data files (`data--default.js`,
   `data--image.js`, …). Read the specific one relevant to your task.

## The three functions

```js
// 1. getArgs — extracts flat values from demo data for Storybook controls
//    Only accepts `data` when it actually reads from it.
const getArgs = (data) => ({
  label: data.label,
  variant: data.variant,
  disabled: data.disabled || false,
});

// 2. getArgTypes — defines control UI and constraints
//    Only accepts `data` when it uses it to gate controls conditionally.
const getArgTypes = (data) => {
  const argTypes = {};
  if (data.picture) {
    argTypes.show_picture = { type: 'boolean', ... };
  }
  return argTypes;
};

// 3. prepareData — merges Storybook args back into a deep clone of the data
const prepareData = (data, args) => {
  correctPaths(data);
  const clone = JSON.parse(JSON.stringify(data));
  return Object.assign(clone, args);
};
```

`getArgs` and `getArgTypes` must be aligned — every key in `getArgs` should have a
corresponding entry in `getArgTypes`, and vice versa.

**`data` parameter:** only add it to `getArgs` / `getArgTypes` when the function body
actually reads from it. If neither function needs `data`, leave both as `()` and call
them without arguments. Definition and call site must always match.

## Story export pattern

```js
export const Default = (_, { loaded: { component } }) => component;

Default.render = async (args) => {
  const rendered = await ComponentTemplate(prepareData(defaultData, args));
  return rendered;
};
Default.args = getArgs(defaultData);
Default.argTypes = getArgTypes(defaultData);
Default.storyName = 'default';
Default.parameters = {
  notes: {
    markdown: notes,
    json: ({ args }) => prepareData(defaultData, args),
  },
};
```

**`parameters.notes.json` must be a function, never a static data reference.** The
notes/code addon uses this value to render the Twig include example shown alongside
the story. If a story has any controls (`getArgTypes` returns anything beyond a bare
`{}`), pass `({ args }) => prepareData(data, args)` so the example updates live as
controls change. A static reference (`json: defaultData`) freezes the example at the
initial data and silently goes stale the moment a control is touched — this is a
regression of FRONT-5377, watch for it when adding new stories or copying an older
one as a template. A static reference is only acceptable when the story truly has no
controls that affect the rendered data (e.g. `controls: { disable: true }`, or an arg
like a JS-only focus toggle that never flows into `prepareData`).

## Multiple stories (variants)

Import additional data files and repeat the export pattern:

```js
import dataWithIcon from './demo/data--with-icon';

export const WithIcon = (_, { loaded: { component } }) => component;
WithIcon.render = async (args) => {
  const rendered = await ComponentTemplate(prepareData(dataWithIcon, args));
  return rendered;
};
WithIcon.args = getArgs(dataWithIcon);
WithIcon.argTypes = getArgTypes(dataWithIcon);
WithIcon.storyName = 'with icon';
```

## Adding a new control

1. Read the story file and the relevant data file first (see above).
2. Add the property to the data file with a sensible default, if it doesn't exist.
3. Add it to `getArgs`, reading from `data` if needed. If `getArgs` gates on
   `data.something`, add your control inside the same gate.
4. Add it to `getArgTypes` with the correct control type. Use `if:` to hide it when
   irrelevant (e.g. when a parent toggle is off).
5. Handle it in `prepareData` — apply it to the clone so the template receives the
   updated value.
6. If it affects the Twig template, update the template too.

**Cloning is required for toggles that clear or delete fields.** Some existing stories
mutate `data` directly instead of cloning it. If you add a toggle that sets a field to
`''` or deletes it, the mutation will persist across re-renders, making the toggle
irreversible. In that case, refactor `prepareData` to use the clone pattern and move
`correctPaths` inside it:

```js
const prepareData = (data, args) => {
  correctPaths(data);
  const clone = JSON.parse(JSON.stringify(data));
  if (!args.show_title) {
    clone.title = '';
  }
  // ... other args applied to clone ...
  return clone;
};
```

And update render calls from `prepareData(correctPaths(data), args)` to
`prepareData(data, args)`.

### Select controls always need a `mapping`

Every `select` control needs a `mapping` from each label to its value, even when the
options are already numbers or the mapping looks like a no-op. Without it, the selected
option is lost when the page is reloaded or a story link is shared (args restored from
the URL no longer match an option).

```js
title_level: {
  name: 'heading level',
  type: 'select',
  options: [2, 3, 4],
  control: {
    labels: { 2: 'heading 2', 3: 'heading 3', 4: 'heading 4' },
  },
  mapping: { 'heading 2': 2, 'heading 3': 3, 'heading 4': 4 },
  table: { type: 'int', defaultValue: { summary: '2' }, category: 'Content' },
},
```

### Toggling an optional object

Not every new parameter needs a control — if its usefulness is unclear, ask the user.
When an optional object (image, icon, link…) does need one, expose a boolean toggle
rather than the raw object:

```js
// getArgs
show_image: true,

// getArgTypes
show_image: {
  name: 'image',
  type: { name: 'boolean' },
  description: 'Toggle image visibility',
  table: { type: { summary: 'boolean' }, category: 'Optional' },
},

// prepareData (on the clone)
if (!args.show_image) {
  delete clone.image;
}
```

## Conditional visibility with `if:`

Controls can be shown/hidden based on another arg's value:

```js
// Show only when 'show_picture' is truthy
argTypes.picture_src = {
  ...
  if: { arg: 'show_picture' },
};

// Show only when 'picture_position' is NOT 'top'
argTypes.picture_size = {
  ...
  if: { arg: 'picture_position', neq: 'top' },
};
```

## After making changes

Run `pnpm lint`. Skip snapshot tests for story-only changes: Vitest renders the demo
data directly, so `getArgs`, `getArgTypes` and `prepareData` cannot affect snapshots.
Run them (see `ecl-test-component`) only if the Twig template or demo data also changed.

## Control types reference

| Type string | Storybook control rendered                           |
| ----------- | ---------------------------------------------------- |
| `'string'`  | Text input                                           |
| `'boolean'` | Toggle                                               |
| `'number'`  | Number input                                         |
| `'range'`   | Slider (requires `min`, `max`, `step` in `argTypes`) |
| `'select'`  | Dropdown (requires `options` array and a `mapping`)  |
| `'object'`  | JSON editor (for nested data — use sparingly)        |
