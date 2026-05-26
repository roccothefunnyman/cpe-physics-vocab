# CLAUDE.md

Context for Claude Code when working in this repo.

## What this project is

A flashcard web app for 9th grade CPE Science **semester 2 physics** final review. Hosted on GitHub Pages at `/app/`. Sibling to `cpe-science-practice` (the multiple-choice quiz app) and `algebra-practice`, but with a different interaction model: front-of-card term → flip → back-of-card definition.

Definitions are written at a 9th-grade level and grounded in NGSS HS-PS2 (forces/motion), HS-PS3 (energy), and HS-PS4 (waves and EM).

## Architecture

```
source/Physics_Vocab.md ──> py build.py ──> app/vocab.json
                                                  │
                                                  ▼
                                            app/index.html
                                            app/app.js
                                            app/style.css
```

- `app/` is what GitHub Pages serves
- `source/` is the editable content
- `build.py` is the only build step

## Source markdown format

```markdown
## Unit 1: Motion (Kinematics)

### Velocity
The speed of an object in a specific direction. A vector quantity, measured in m/s.

### Acceleration
The rate at which an object's velocity changes over time. Measured in m/s².
```

The build script is strict about:
- `## Unit N: Label` headers (drives unit assignment)
- `### Term` headers (one per card)
- Plain text definition body until the next `###` or `##`

## App interaction model

Front of card shows the term. Click/tap or press Space to flip; the back shows the definition.

Three verdicts per card:
- **Got it** (Right arrow) — marks card `known`
- **Review again** (Left arrow) — marks card `review`
- **Skip** (Down arrow) — no mark, just advance

Verdicts persist in `localStorage` under `physics_vocab_stats_v1`. Session order persists in `sessionStorage` so a refresh resumes mid-deck.

Unit filter chips toggle on and off; an empty selection means "all units." Selected units persist in `localStorage` under `physics_vocab_units_v1`.

## Common edits

**Add a term:** add a `### Term` block under the right unit section in `source/Physics_Vocab.md`. Run `py build.py`. Commit and push.

**Add a unit:** add `## Unit N: Label` in the source markdown and at least one term beneath it. The build script and the app discover units dynamically from the markdown, so no JS changes are needed for new units.

**Bump cache buster:** when editing `app/style.css` or `app/app.js`, increment the `?v=N` query in `app/index.html` so browsers don't serve stale cached copies.

## Writing style

- Plain English appropriate for a 9th grader.
- Lead the definition with the core concept, then give the formula or unit if relevant.
- No em dashes. Use commas, parentheses, or colons.
- One short paragraph per definition. No multi-paragraph entries.
- Examples are welcome when they make the concept land faster.

## Deployment

GitHub Pages serves from `main` branch root. README sits at `/`, app lives at `/app/`. Push to `main` and Pages rebuilds automatically.

URL: https://roccothefunnyman.github.io/cpe-physics-vocab/app/

## Origin

Built specifically because the CPE teacher said the final exam is semester 2 physics only. Same author/owner as `cpe-science-practice`, but the flashcard format is better suited to vocab drilling than the MC quiz format.
