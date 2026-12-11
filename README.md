# Arduino Learning Environment

A three-screen learning prototype for people who have never built a physical interaction before. You state a requirement in plain language, review a structured plan with the parts it needs, and then work through a view where the wiring, the steps and the code stay linked to each other.

![Three-pane view](docs/screen-3-three-panes.jpg)

Point at any step and the matching loop in the circuit and the matching lines of code light up together. The three panes are not synchronised with each other; they are three projections of one binding table, so they cannot disagree.

## How it works

```
Screen 1  request          Screen 2  plan + parts        Screen 3  build view
┌────────────┐   →   ┌──────────────────┐   →   ┌──────────────────────────┐
│ "blink an  │       │ plan, parameters,│       │ circuit / steps / code    │
│  LED"      │       │ part cards       │       │ highlight follows one step│
└────────────┘       └──────────────────┘       └──────────────────────────┘
```

![Screen 1](docs/screen-1-request.jpg)
![Screen 2](docs/screen-2-plan.jpg)

Each of the three templates ships with hand-authored data: every step records the circuit elements it touches and the lines of code it owns. That table is the single source of truth — the highlight in any pane is derived from it, and the parameter for a template (blink interval, light threshold) is stored once and substituted at render time.

`node validate.mjs` checks the data: referenced circuit elements must exist, a line of code may not be claimed by two steps, and parameter values may not be hard-coded in text. Three templates, 27 steps, 42 lines, 40 circuit elements, all assertions green.

## Generation

Three templates only cover three things. When the text does not match a template and a model is configured, the model is asked for a **blueprint** rather than an answer: which parts, what connects to what as a netlist, and what each step does. Geometry is computed in code, from the real pin coordinates, and a validator discards any blueprint with an unknown pin, an unattributed code line, or an empty netlist.

![Generated relay project](docs/generated-relay.jpg)

The relay above spans two nets — coil on one, contacts on the other. The part is drawn once and both loops connect to different pins on it.

## Running it

```bash
node serve.mjs          # http://127.0.0.1:8123
```

`index.html` also opens straight from the filesystem, since all data is loaded as plain scripts. The local server adds `/api/health`, `/api/config` and `/api/chat`, and keeps the model key on this machine instead of in the browser.

To use a model, copy `chat.config.example.json` to `chat.config.json` and fill in a key. Without one the prototype still runs; the conversational layer falls back to hand-written replies.

```bash
node validate.mjs       # data assertions
```

## Layout

| Path | What it is |
|---|---|
| `index.html` | the three screens |
| `js/app.js` | screen state machine, hash routing, language switch |
| `js/chat.js` | screen 1: intent matching, plan card, model calls |
| `js/parts.js` | screen 2: part cards, detail panel, plan/parameter controls |
| `js/workspace.js` | screen 3: the single `activeStep`, keyboard navigation |
| `js/blueprint.js` | blueprint → project: placement, routing, generated SVG |
| `js/gen.js` | asks a model for a blueprint and validates it |
| `js/i18n.js` | Chinese/English dictionary |
| `data/projects.js` | part library and the three templates |
| `data/circuits.js` | the three circuit drawings, generated |
| `data/library.js` | 13 Fritzing parts: artwork, normalised size, pin names |
| `tools/build-circuits.py` | circuit generator: pin coordinates → SVG |
| `docs/` | screenshots and the write-up |

## Credits

Component artwork comes from the [Fritzing parts library](https://github.com/fritzing/fritzing-parts), licensed CC BY-SA 3.0. Pin names were read from each part's `.fzp` definition. See `assets/parts/CREDITS.md`.

## Status

A teaching prototype, not a product. Known limits: the validator checks structure, not electrical correctness; routing is chain-based, so a part spanning several nets gets long wires; and the generative path has not been evaluated with real learners yet.
