# Component schema

Each component's parameters are described once, in a JSON Schema file next to its Twig template (`{name}.schema.json`). The Twig documentation comment and the README `Parameters` section are generated from it.

## Commands

```bash
pnpm schema:generate          # regenerate every component that has a schema
pnpm schema:generate button   # only these components (names or file paths)
pnpm lint:schema              # check only, write nothing; exit 1 on any problem
```

Generation is manual: run `pnpm schema:generate` after editing a schema and commit the generated files with it. `pnpm lint:schema` runs in CI and in the pre-commit hook (lint-staged), so a forgotten regeneration is caught.

## What is generated

- **`{name}.html.twig`**: the first `{# … Parameters: … #}` comment is replaced.
- **`README.md`** (only for the template named after its folder): the content between `<!-- generated:parameters:start -->` and `<!-- generated:parameters:end -->`. When converting a component, replace its hand-written `Parameters` section with these two markers, then run the generator.

Both get the same content; only the headings differ (`Parameters:` vs `### Parameters`). Do not edit these parts by hand; edit the schema instead.

## What is checked

On top of the generated files being up to date, every `{% set _x = x|default(value) %}` in the template is compared with the schema:

- a parameter used in the template but missing from the schema
- a default value that differs between the schema and the template
- a default in the template but not in the schema

Defaults that are expressions (eg. an object literal) are skipped. Parameters read without the `_x = x|default()` convention are not detected.

## Writing a schema

Standard [JSON Schema 2020-12](https://json-schema.org/), see `src/components/button/button.schema.json`:

- `title` and `description`: component name and one-line summary
- `properties`: one entry per parameter, with `type` or `enum`, `default` and `description`
  - no `default` means the parameter is listed as `(optional)`
  - `enum` values are listed as `can be 'a', 'b'`
  - nested fields: `properties` (object) or `items.properties` (array)
- another component's structure: `"$ref": "../icon/icon.schema.json"`, shown as `@ecl/icon`
- one parameter of another component: `"$ref": "../icon/icon.schema.json#/properties/icon"`, shown as `icon of @ecl/icon`
- shared parameters: `"$ref": "../../../scripts/component-schema/common.schema.json#/$defs/extra_attributes"`, inlined in the output
- a structure used twice in the same schema: `"$ref": "#/$defs/sources"`, inlined in the output
- Twig blocks: `x-blocks` (not part of JSON Schema), eg. `{ "label": { "description": "…" } }`

Keywords the generator does not render (eg. `allOf`/`if`/`then`) are still valid and useful for validators and tools.
