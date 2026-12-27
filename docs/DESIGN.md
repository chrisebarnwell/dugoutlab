# DugoutLab design system

One idea: **a sports science instrument a volunteer can use with one hand.**
White, mineral and graphite do the work. One neon marks what is live. One font.
See every part on `/design`.

## Where things live

| File | What it holds |
| --- | --- |
| `css/tokens.css` | Every color, size, radius, height and space (`--dl-*`), and the three surfaces |
| `assets/brand/` | Logo, mark, icons. `logo.svg` on light, `logo-white.svg` on graphite and in Dark |
| `css/main.css` | Shared parts: header, footer, buttons, cards, rows, choices, inputs, dialogs, reading pages, tab bar, print |
| `css/home.css`, `css/practice.css`, `css/team.css` | One page each |
| `design.html` | The style page (not linked, not indexed) |
| `.github/scripts/restyle.py` | Moves an older page or branch onto the system |
| `.github/scripts/check_site.py` | Keeps nav, footer and head the same, and blocks old colors and fonts |

Each stylesheet ends with a block called "The Sports Science look". It sits on
top of the base rules above it, so change that block first.

## Surfaces

Parts never use a color directly. They use names like `--bg`, `--ink`, `--fill`,
`--rule`, and those names change with the surface.

| Surface | Used for | How |
| --- | --- | --- |
| Light | Every page | `<body class="paper">` |
| Graphite | Footer, field diagrams, camera views, dialogs of the game tools | `.on-dark` |
| Dark | Page style: Dark, or Auto on a phone in dark mode | `html[data-theme="dark"]`, set before first paint |

Light is the default. The footer switch stores `dl_theme`.

`--fill` is the action color of the surface: graphite on light, neon on graphite
and in Dark. `--on-fill` is the text on it. `--select-bg` is a picked choice, and
it is always neon. Older names (`--gold`, `--forest`) still work inside the tools
and point at the system.

## Rules

- **Neon means live.** The ball in flight, the choice you made, the running
  clock, the arrow on the main button, the current tab. If it is not live, it is
  not neon.
- Neon is a fill with graphite on it. Never text or a thin line on white.
- Forest green is the coaching philosophy band and nothing else.
- One main button per screen. 54px tall. Second button 48px.
- Nothing a coach taps is under 44px, and main controls are 48px or more.
- Geist only: 400 to read, 500 for labels, 560 to 600 for headings and buttons.
  No italics for style, no all caps. Times and counts use even-width numbers.
- Cards: white, 1px border, 10px corners, no shadow. No card inside a card.
- Smallest text is 13px, except the 12px labels in the bottom bar. Body is 16px.
  Inputs are 16px or more, so an iPhone does not zoom in.
- Diagrams drawn for a dark field get `.on-dark` on their box.
- Evidence labels (Research supported, Field tested, Coaching experiment) go on
  only when they are true.

## Before launch

- Remove `js/logo-switch.js` and its line in `.github/scripts/check_site.py`,
  then run `check_site.py --fix`. It is there only to compare two logos.
- Delete the logo that was not picked from `assets/brand/`.

## Contrast (WCAG 2.2 AA asks for 4.5 for text, 3 for large text and controls)

| Pair | Ratio |
| --- | --- |
| Graphite on page | 16.0 |
| Slate on page | 5.7 |
| White on graphite | 17.5 |
| Graphite on neon | 14.5 |
| Neon on forest | 9.9 |
| Second text on graphite | 10.4 |
| Control border on page | 3.2 |

## Why light is the default (evidence vs. judgment)

- For people with normal vision, dark text on a light background gave better
  acuity and proofreading in several studies, more so as text gets smaller
  (summary: Nielsen Norman Group, "Dark Mode vs. Light Mode", Budiu, 2020).
- Some readers do better in dark mode, and many like it, so the switch stays.
- That light also reads better in sunlight on a phone is our judgment. We have
  not tested it at a field.

## Bringing an older branch over

1. Merge the current main into the branch first.
2. Then run `python3 .github/scripts/restyle.py`. It moves the branch's own new
   pages onto the system and leaves pages that are already on it alone.
3. `python3 .github/scripts/check_site.py --fix`, then run it once more. It must say CLEAN.

## Metrics

Privacy-first daily counts (`DL.track(name)` posting to `/api/metric`; event
names are allowlisted in `functions/api/[[route]].js`). Nothing identifies a
person. Read them with D1:

```sql
SELECT day, name, SUM(n) FROM metrics GROUP BY day, name ORDER BY day DESC;
```

What to watch: practice built vs saved vs run vs reflected (the weekly loop),
`practice_reopened` and `return_visit` (are coaches coming back), `lineup_demo`
vs `lineup_built` (does the sample team lead to a real lineup), and the two
homepage buttons.
