# Components conventions

It's important to know the concept of systems in ECL before developing components. If you are not familiar with the concept yet, read [systems' documentation](../ec-eu-systems.md) first.

Each component in ECL is an npm package. Each package represents an isolated set of source code and assets related to the given component: SCSS, JavaScript, etc. Packages interact with each other based on native npm means: `dependencies`, `devDependencies` and other relevant attributes in the `package.json` manifest.

The following sections touch upon the important aspects of maintaining a component package.

## Manifest file package.json

As mentioned earlier in the introduction, the `package.json` is the first and most important element to attend to when working with components' packages.

Please ensure the presence of the following attributes:

- `name`: name of the package. Follow naming conventions presented in the following section
- `style`: path to a CSS file. This is the main bundled stylesheet (dist/[name].css)
- `main`: path to a JavaScript file. Used by non ES6-aware tools (UMD) (dist/[name].js)
- `module`: path to a JavaScript file. Used by ES6-aware tools like webpack
- `dependencies`: list of other packages' code which is required for the given package

## Naming

- `@ecl/` namespace should be used consistently throughout all packages in order to be published correctly on [ECL npm organisation](https://www.npmjs.com/org/ecl).

Examples:

- `@ecl/menu` - Menu component

## SCSS

Please refer to the [dedicated conventions section regarding SCSS](./scss.md).

## JavaScript

Please refer to the [dedicated conventions section regarding JavaScript](./javascript.md).

## Storybook Stories

Each component should have a `.story.js` file following these conventions:

- Use named exports for each story variant
- Story names should be descriptive: `Default`, `WithIcon`, `Disabled`, etc.
- Include a `demo/data.js` file with sample data for stories
- Use Storybook controls/args for interactive demos

Example structure:

```javascript
import { Demo } from './demo/data.js';

export default {
  title: 'Components/Button',
};

export const Default = () => Demo;
export const Primary = () => /* ... */;
```

## Tests

Each component should have a `.test.js` file with:

- **Snapshot tests**: Ensure HTML output remains consistent
- **Accessibility tests**: Basic axe-core checks (automatically included)

Run tests with:

```bash
pnpm test:components button
```

Update snapshots after intentional changes:

```bash
pnpm test:components button -u
```

## Assets

If a component requires specific assets (images, icons, etc.):

- **Component-specific assets**: Place in a folder inside the component directory
- **Shared resources**: Use existing resource packages at `src/resources/`:
  - `src/resources/icons/` - Shared icon set
  - `src/resources/logo/` - EC/EU logos
  - `src/resources/favicons/` - Favicon sets

Avoid duplicating assets that already exist in resource packages.

## Documentation

Each component should have documentation on the ECL website at:
`src/website/src/pages/{system}/components/{component_name}/`

Required documentation files:

- `index.md` - Component metadata and frontmatter
- `docs/usage.md` - Usage guidelines
- `docs/code.mdx` - Code examples
- `docs/api.mdx` - JavaScript API (if component has JS)
- `docs/accessibility.md` - Accessibility notes
- `{icon}.svg` - Component thumbnail for the website

## Parameters documentation (schema)

A template's parameters are described once, in a [JSON Schema](https://json-schema.org/) file next to it: `{name}.schema.json` for `{name}.html.twig`. Everything else is generated from it:

- the documentation comment at the top of the Twig template
- the `Parameters` and `Blocks` sections of the component `README.md` (shown in the Storybook notes panel)

Components are converted one at a time; see `src/components/button/button.schema.json` for a complete example.

### Writing a schema

- `title` and `description`: component name and a one-line summary
- `properties`: one entry per parameter, with `type` (or `enum` for fixed values), `default` and `description`
  - `default` must be the value used by the template's `|default()`; a parameter without `default` is documented as optional
  - nested fields go in `properties` (objects) or `items.properties` (arrays)
- another component's parameters, when the value is passed to it as a whole: `"$ref": "../video/video.schema.json"` (documented as `@ecl/video`)
- one parameter of another component, eg. an icon object passed as its `icon`: `"$ref": "../icon/icon.schema.json#/properties/icon"` (documented as `icon of @ecl/icon`); the target schema does not need to exist yet
- `extra_classes` and `extra_attributes`: `$ref` the shared definitions in `scripts/component-schema/common.schema.json`
- a structure used twice in the same schema: define it once in `$defs` and `"$ref": "#/$defs/{name}"` (inlined in the output)
- Twig blocks: `x-blocks`, eg. `{ "label": { "description": "Replaces the label markup" } }`

Other JSON Schema keywords (eg. `allOf` / `if` / `then` for options that depend on each other) are allowed: they are not shown in the generated text but are used by validators and tools.

### Workflow

1. Edit `{name}.schema.json`, never the generated parts.
2. Run `pnpm schema:generate` (or `pnpm schema:generate {name}`).
3. Commit the schema together with the regenerated template and README.

### Converting a component

Existing parameter docs are often outdated: use them as a starting point, never as the reference. The code is the reference.

1. Create `{name}.schema.json` from the existing `{# Parameters #}` comment and README.
2. Check every parameter against the template (and its SCSS, JS and included sub-templates):
   - **default**: the value in the `|default()` (or `??`) line; if its type does not match the parameter (eg. `|default([])` on a string), document the code's value and report it as a code issue
   - **allowed values**: what the template logic and the SCSS modifiers (`ecl-{name}--{value}`) actually support; add values that exist only in the code or story, remove those that do not exist
   - **description**: what the template does with the parameter, including the conditions under which it is rendered (read the `if`s) and the parameters it depends on ("requires an icon")
   - **coverage**: remove parameters the template never reads; add the ones it reads but were not documented
   - **README example**: parameters the template ignores, wrong structures and values that do not exist (eg. icon names, checked against the icon set)
3. When the behaviour is not obvious from reading the code (conditions, edge cases such as a single item or a missing optional value), render it: write a temporary test in the component folder that renders the cases with `renderTwigFileAsHtml` from `@ecl/test-utils` and prints the HTML, run it with `pnpm test:components {name}`, then delete it. Tests render with Twing (the `twing` package), a JavaScript port of PHP Twig that closely follows its behaviour. To assert on the markup instead, use `renderTwigFileAsNode`: it returns a wrapper element, so query the component inside it (eg. `container.querySelector('.ecl-button')`) rather than reading attributes from the wrapper.
4. List the differences found between the old docs and the code in the PR description. Fix the documentation, not the code: if the code looks wrong, report it separately.
5. Replace the README `Parameters` section with the `<!-- generated:parameters:start -->` / `<!-- generated:parameters:end -->` markers, then run `pnpm schema:generate` and `pnpm lint:schema`. Snapshots must not change (only comments are touched).

### Reviewing

- A PR that changes how a template uses a parameter (new condition, value, default or parameter) updates the schema in the same PR.
- Every added or changed description is checked against the template, in particular the conditions ("only when…"), dependencies and allowed values.
- A conversion PR lists the differences between the old docs and the code; spot-check a few against the template.
- Generated parts (template comment, README section) are never edited by hand; `pnpm lint:schema` catches it.

`pnpm lint:schema` runs in CI and in the pre-commit hook. It fails when a generated file is out of date, or when the template disagrees with the schema: a `{% set _x = x|default(value) %}` with a different default, or a parameter that is not documented. Read parameters through that pattern so the check can see them.

See [`scripts/component-schema/README.md`](../../scripts/component-schema/README.md) for details.

## Dependencies

When adding dependencies to `package.json`:

- **dependencies**: Packages directly used by the component (imported in SCSS or JS)
- **devDependencies**: Build tools, testing utilities, development-only packages

Example:

```json
{
  "dependencies": {
    "@ecl/icon": "^5.0.0"
  },
  "devDependencies": {
    "@babel/core": "^7.0.0"
  }
}
```
