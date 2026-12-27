# DugoutLab design system

One idea: **a serious coaching tool a volunteer can use with one hand.** The look
is Modern Heritage: warm white pages, forest green, a muted gold and thin lines. See every part live on `/design`.

## Neon: a pinch, in three places

`--dl-neon` (#B9FF2E) appears only here:

1. **The logo.** On light, "Lab" is neon on a forest block with square corners,
   like the diamond. On dark there is no block, because the page is already green.
   In one color, the letters are cut out of the block.
2. **The menu.** The middle line of the menu button, held in a forest edge, and
   the small diamond beside the page you are on.
3. **The arrow on a main button**, on light pages.

It always sits on forest or inside a forest edge. Alone on cream it is 1.1:1 and
nobody can see it. If a page looks like a neon design, there is too much.

## Where things live

| File | What it holds |
| --- | --- |
| `css/tokens.css` | Every color, size, radius, height and space (`--dl-*`), and the three surfaces |
| `css/main.css` | Shared parts: header, footer, buttons, cards, rows, choices, inputs, dialogs, reading pages, tab bar, print |
| `css/home.css`, `css/practice.css`, `css/team.css` | One page each |
| `design.html` | The style page (not linked, not indexed) |
| `.github/scripts/restyle.py` | Moves an older page or branch onto the system |
| `.github/scripts/check_site.py` | Keeps nav, footer and head the same, and blocks old colors and fonts |

## Surfaces

Parts never use a color directly. They use names like `--bg`, `--ink`, `--fill`,
`--rule`, and those names change with the surface.

| Surface | Used for | How |
| --- | --- | --- |
| Light | Every page | `<body class="paper">` |
| Forest | Coaching philosophy, field diagrams, camera views, dialogs of the game tools | `.on-dark` |
| Dark | Page style: Dark, or Auto on a phone in dark mode | `html[data-theme="dark"]`, set before first paint |

Light is the default. The footer switch stores `dl_theme`.

`--fill` is the action color of the surface: forest on light, cream on forest and in
Dark. There is one button treatment on dark panels: cream main button, outlined second
button. Gold there is only a small drawn detail, never a button. `--on-fill` is the text on it. `--select-bg` is a picked choice.

## What gets a menu spot

Four things: Practice, Lineups, Drills, More. The first three are what a coach uses
every week. Every other tool lives on `tools.html` (More), in one of its five groups.
The menu, footer and bottom bar come from `NAV` in `check_site.py` and `tabs` in
`js/site.js`. A new tool gets a line on More, not a menu spot.

## Pictures

A picture earns its place only if a coach, parent or player would do something
differently because it is there: where to stand, which way to run, how high to hang a
target, a player's own numbers. No art for looks, and no icon beside a line in a list.
Icons stay on buttons and in the bottom bar. If a drill picture does not match its
written setup, fix it or cut it.

## Rules

- One main button per screen. 54px tall. Second button 48px.
- Nothing a coach taps is under 44px, and main controls are 48px or more.
- Plus Jakarta Sans 600 for headings. Inter 400 to 600 for the rest.
  No third font, no italics for style, no all caps.
- Text on gold is always dark. Gold is never a line of text, on white or on green.
- Cards: white, 1px border, 12px corners, no shadow. Main buttons are full round.
- Smallest text is 13px, 12px in the bottom bar. Body is 16px. Inputs are 16px or more, so an iPhone
  does not zoom in.
- Diagrams drawn for a dark field get `.on-dark` on their box.
- Evidence labels (Research supported, Field tested, Coaching experiment) go on
  only when they are true.

## Shared parts (a page does not draw its own)

All of these live in `css/main.css` under "One product: the shared part behind every tool".

| Need | Use |
| --- | --- |
| Main button | `btn btn-primary` |
| Second button | `btn btn-secondary` |
| Pick one or more | a pill button that turns solid when it has `on`, `active` or `sel` |
| Switch between views | pill segments: `segs`, `dl-tabs`, `tm-seg` |
| Label | `tag`, or `tag tag-gold` with the small diamond |
| Close, help, add | 48px round icon button |
| Box | `card`. A box inside a box is the quiet beige one |
| Words to say to a kid | the pale gold cue box. Nothing else uses pale gold as a box |
| Opens and closes | `details` with the shared arrow |
| Behind a pop-up | `--dl-dim` |

Corners come from `--dl-r-button`, `--dl-r-input` and `--dl-r-card`. The checker fails
a page that sets its own corner size, main button, gold border or backdrop, so old
styles cannot come back.

## Contrast (WCAG 2.2 AA asks for 4.5 for text, 3 for large text and controls)

| Pair | Ratio |
| --- | --- |
| Text on page | 16.5 |
| Second text on page | 5.9 |
| Forest on page | 11.2 |
| White on forest | 11.9 |
| Dark forest on gold | 5.9 |
| Second text on forest | 8.7 |
| Neon on forest | 9.9 |
| Neon on page | 1.1, so never alone |
| Control border on page | 3.6 |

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
