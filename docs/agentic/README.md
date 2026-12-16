# ECL Agentic Skills

Task-oriented guides for AI agents working on ECL. Each skill describes how to approach
a specific recurring task — what to check, in what order, and what to avoid.

These are not reference documentation. For full details on any topic, follow the links
into `docs/conventions/` or `docs/decisions/`.

## Available skills

| Skill                                                       | When to use                                                           |
| ----------------------------------------------------------- | --------------------------------------------------------------------- |
| [ecl-create-component](./ecl-create-component/SKILL.md)     | Scaffolding a brand-new component from scratch                        |
| [ecl-edit-component](./ecl-edit-component/SKILL.md)         | Changing styles, markup, or behaviour of an existing component        |
| [ecl-test-component](./ecl-test-component/SKILL.md)         | Running tests, handling snapshot updates, fixing axe failures         |
| [ecl-review-pr](./ecl-review-pr/SKILL.md)                   | Reviewing a colleague's pull request (local report)                   |
| [ecl-edit-story](./ecl-edit-story/SKILL.md)                 | Adding or modifying Storybook stories and controls                    |
| [ecl-edit-color-tokens](./ecl-edit-color-tokens/SKILL.md)   | Updating EC color tokens from a design export or inline values        |
| [ecl-create-static-page](./ecl-create-static-page/SKILL.md) | Composing a standalone static HTML page/prototype from ECL components |

## Format

Skills follow the open [Agent Skills](https://agentskills.io) format, so any tool that
supports it can load them, and any other tool can read them as plain markdown:

```
ecl-<task>/
  SKILL.md        ← frontmatter (name, description) + the workflow
  reference/      ← details loaded only when the workflow points to them
```

- **`description`** is what an agent reads to decide whether to load the skill. Write it
  in the third person, say what the skill does _and_ when to use it, and include the
  words a user would naturally type.
- **Progressive disclosure** — keep `SKILL.md` focused on the steps and decisions.
  Move material only some tasks need (templates, mapping tables, specialised patterns)
  into `reference/`, linked directly from `SKILL.md` (one level deep, no chains).
- **One owner per rule** — e.g. when to run or update snapshots lives in `ecl-test-component`;
  other skills refer to it instead of repeating it.
- **Explain why** a rule exists rather than relying on capitals or "NEVER"; it lets the
  agent handle the cases the rule did not anticipate.
- **No line numbers** — point to files with a `grep` pattern so the skill survives edits.

### Naming

`ecl-<verb>-<object>`, lowercase and hyphenated, matching the folder name and the
`name:` field.

- **Verb** — one of `create` (something new), `edit` (change something that exists),
  `test`, `review`. Add a new verb only when none of these fits.
- **Object** — the ECL concept the skill acts on, singular unless the skill handles a
  set (`color-tokens`).
- The `ecl-` prefix keeps the skills unambiguous when other skill sets are installed.

## Potential future skills

Not yet written — create when a real task requires it.

| Skill                                     | When it would be used                                                              |
| ----------------------------------------- | ---------------------------------------------------------------------------------- |
| `ecl-edit-component-js`                   | Writing or modifying ECL JS class behaviour (autoInit, init, destroy, events, Map) |
| `ecl-document-component`                  | Adding or updating a component's documentation page (MDX, config.yml, thumbnail)   |
| `ecl-edit-component` → `reference/rtl.md` | RTL considerations when modifying layout or spacing                                |

---

## Tool-specific setup

### Claude Code (web / desktop / CLI)

`.claude/skills` is a symlink to this folder, so the skills are discovered
automatically: Claude loads one when the task matches its description. They can also be
invoked explicitly — type `/ecl` and pick from the autocomplete:

> `/ecl-create-component Add a slider component with JS`

On Windows, cloning needs `git config core.symlinks true` (and Developer Mode) for the
symlink to resolve.

### Other tools (Cursor, GitHub Copilot, Kiro, Codex…)

`.agents/skills` is also a symlink to this folder: it is the shared location read by
tools that support Agent Skills (Cursor, GitHub Copilot, Codex, Gemini CLI…), so they
discover the skills automatically. If a tool only reads its own folder (e.g.
`.kiro/skills/`), point that folder at `docs/agentic/`. Otherwise add `docs/agentic/`
to the tool's project rules or context and reference skills by name:

> "Follow `ecl-edit-component` to add a disabled state to the banner component."

---

## Tips for effective use

- **Be specific about the task.** "Fix the button styles" gives the agent less to work
  with than "Add a hover colour token to the button component".
- **Tasks can span skills.** Modifying a component and adding a story uses both
  `ecl-edit-component` and `ecl-edit-story`; the skills link to each other.
- **Skills are a starting point.** If the agent's output doesn't match ECL conventions,
  check whether the missing rule is in `docs/conventions/` and consider adding it to
  the skill (or its `reference/`).
