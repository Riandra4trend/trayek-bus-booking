# Design system: Trayek

Warm, trustworthy and mobile first. Riders book on their phones, often on patchy signal at a terminal or a roadside pickup point, and crews check tickets in daylight with one hand. Deep teal carries trust and navigation, sunrise orange marks only the step that moves a booking forward, and a cream page keeps a dense seat map calm. Every seat state pairs colour with a pattern and a text label, so reading the map never depends on colour vision.

The tokens live in code in `web/src/styles/tokens.css` (a Tailwind CSS v4 `@theme` block, so each token is both a CSS variable and a utility such as `bg-primary` or `rounded-card`). Seat state styles live in `web/src/styles/index.css`.

## Colour

| Token | Hex | Role |
| --- | --- | --- |
| `--color-primary` (deep teal) | `#0f4c5c` | Headers, navigation, links, the rider's own seat, primary buttons |
| `--color-primary-strong` | `#0a3742` | Hover and pressed teal, operator sidebar panels |
| `--color-primary-soft` | `#e3eef0` | Tinted panels, chips, the hold banner |
| `--color-primary-line` | `#b9d3d9` | Teal outlines, seat map frame |
| `--color-cta` (sunrise orange) | `#f28f3b` | Calls to action only: Cari perjalanan, Tahan kursi, Lanjut ke pembayaran, Periksa tiket. Text on it is always ink |
| `--color-cta-strong` | `#d9741f` | Hover orange |
| `--color-cta-soft` | `#fdebd9` | Demo and synthetic data badges |
| `--color-cream` | `#fff8f0` | Page background |
| `--color-surface` | `#ffffff` | Cards, available seats |
| `--color-sand` | `#f3e7d7` | Neutral chips, empty bars |
| `--color-line` | `#e6d8c5` | Borders and dividers on cream |
| `--color-ink` | `#1b2a33` | Body text, seat outlines, text on orange and grey |
| `--color-ink-muted` | `#4b5b65` | Secondary text |
| `--color-ink-faint` | `#5f6d75` | Tertiary text such as times under stop names |
| `--color-sold` (sold grey) | `#9aa5ab` | Sold seats, always with an ink hatch, an ink outline and a × glyph |
| `--color-held` | `#f1e3cf` | Seats held by other riders, always with an ink dot pattern and a dashed outline |
| `--color-success` / `-soft` | `#1e7a4c` / `#e2f3ea` | Payment received, boarded, resold |
| `--color-warning` / `-soft` | `#8a5a00` / `#fff1d6` | Busy fares, repeat scans, failed payment attempts |
| `--color-danger` / `-soft` | `#b42318` / `#fde8e6` | Errors, the last two minutes of a hold, rejected tickets |

Measured WCAG contrast ratios for the pairs the interface uses:

| Pair | Ratio | Result |
| --- | --- | --- |
| Ink on cream | 13.99 | AAA |
| Cream on deep teal (button and sidebar text) | 9.03 | AAA |
| Deep teal on cream (links, seat numbers) | 9.03 | AAA |
| Ink on sunrise orange (CTA text) | 6.15 | AA |
| White on sunrise orange | 2.40 | Fails, which is why CTA text is ink |
| Ink muted on cream | 6.68 | AA |
| Ink faint on cream | 5.07 | AA |
| Ink on sold grey (seat number on a sold seat) | 5.85 | AA |
| Sold grey on cream | 2.39 | Below 3:1, so a sold seat is never told apart by its fill alone: it has an ink outline, a hatch, a × and a label |
| Ink on held sand | 11.66 | AAA |
| Ink on soft orange (queue badge, access banner, highlighted queue stats) | 12.67 | AAA |
| Cream at 85 percent opacity on deep teal (waiting room explanation) | 7.01 | AAA |
| Success green on its tint (boarded badge, resold badge) | 4.63 | AA |
| Sunrise orange on white (the ring around an inspected seat) | 2.40 | Not used as the only cue: the inspected seat is also `aria-pressed` and named in the detail panel heading |

The ratios were computed with the WCAG 2.x relative luminance formula from the hex values in `tokens.css`.

## Typography

Plus Jakarta Sans, bundled with `@fontsource-variable/plus-jakarta-sans` (no third-party font request at runtime). It was originally designed for the city of Jakarta's identity, and its open shapes read well at small sizes on phones.

- Extra bold (800) for page titles, prices, times and the hold countdown
- Bold (700) for stop names, seat numbers and card titles; semibold (600) for buttons and labels
- Regular (400 to 500) for body copy
- The `.tabular` class sets `font-variant-numeric: tabular-nums` for fares, times, counts and the countdown, so digits do not jump as they change
- Scale: 11 px for captions, 12 to 14 px for supporting text, 16 px for passenger form inputs (no zoom on iOS), 18 to 24 px for prices and times, 28 to 36 px for page titles

## Spacing, radius and elevation

- Spacing follows Tailwind's 4 px scale; page gutters are 16 px on phones (`--page-gutter`) and content tops out at 72 rem
- Touch targets are at least 44 px (`--touch-target`); seats are 48 px squares with an 8 px gap (`--seat-size`, `--seat-gap`)
- Radius: 999 px chips, 10 px seats, 12 px fields and buttons, 16 px cards, 24 px tickets and panels
- Elevation: `--shadow-card` for cards, `--shadow-bar` for the sticky action bar, `--shadow-focus` (a 3 px orange ring) for keyboard focus

## Components

All components are in-house React components on native elements, styled with the tokens:

- **Seat map** (`components/seat-map.tsx`, `seat-button.tsx`): a `fieldset` of native buttons laid out like the vehicle (door, front, driver on the right), each named for screen readers with seat, state and segment, for example "Kursi 3B, Terjual, untuk Cirebon → Semarang". It has three modes (`SEAT_MAP_MODE` in `lib/seat-style.ts`): riders select free seats, the operator inspects any seat, and read-only views select nothing. Seats that cannot be chosen are `aria-disabled`
- **Seat legend** (`components/seat-legend.tsx`): the five states with the same swatches as the map
- **Segment banner**: the whole route as a stepper with the rider's legs highlighted, so it is clear that availability is for that part of the trip only
- **Hold countdown**: a sticky banner with a progress bar; it turns red in the last two minutes and announces that once through a polite live region instead of reading every second
- **Waiting room** (`features/passenger/seats/_components/waiting-room.tsx`): a teal panel that explains why the rider is queueing, the queue number in 48 px tabular figures, the people ahead, an estimate rounded up to whole minutes, an orange progress bar (`role="progressbar"`) and three plain promises (the page continues on its own, seats are not held while waiting, access after admission is time limited). The number sits in a polite live region
- **Seat inspector** (`features/operator/trip/_components/seat-inspector.tsx`): the operator's detail panel for one seat, with the state and booking code on every leg and one action, block or unblock. When the seat has a booking on any leg the button is disabled and the panel says why, matching the server rule
- **Switch** (`components/switch.tsx`): `role="switch"` with the words Aktif or Nonaktif beside the track, so the state is never colour only
- **Buttons** (`components/button.tsx`): CTA (orange, ink text), primary (teal), secondary (outlined), ghost
- **Cards, badges, stat cards, fields, date field, empty, error and loading states** in `web/src/components/`
- **Operator pieces**: leg load bars, leg tabs (city names, even columns on desktop, a scroll strip on phones), the seat by leg matrix with booking codes and clickable seat rows, the manifest per stop with boarded badges, scan results, waiting room cards with live queue figures
- **QR codes** are rendered as SVG with `qrcode.react`, in ink on white

## Seat states

| State | Fill | Pattern | Outline | Glyph and label |
| --- | --- | --- | --- | --- |
| Available | White | None | Teal, solid | Seat number, "Tersedia" |
| Yours | Deep teal | Solid | Dark teal | ✓, "Pilihan Anda" |
| Held by others | Held sand | Ink dots | Ink, dashed | …, "Ditahan penumpang lain" |
| Sold | Sold grey | Ink diagonal hatch | Ink, solid | ×, "Terjual" |
| Blocked | White | Ink cross-hatch | Ink, solid | #, "Tidak dijual" |

## Accessibility rules

- Colour is never the only signal: seat states add a pattern, a glyph and a text label; statuses use badges with words
- Text meets WCAG AA contrast (table above), and text on orange is always ink
- Every interactive element is a native button, link, input or select with a visible label; icons are `aria-hidden` or labelled
- Keyboard focus shows a 3 px orange ring
- Live updates are polite: the hold warning is announced once, scan results use `role="status"`, errors use `role="alert"`
- Touch targets are 44 px or larger and primary actions sit within thumb reach in a sticky bottom bar
- Motion is minimal and `prefers-reduced-motion` turns off the loading shimmer and seat transitions
- Every main screen fits a 390 px phone without sideways page scrolling; wide tables scroll inside their own card, and every scroll container is positioned so screen-reader-only labels inside it cannot widen the page. The Playwright run checks nine screens (`e2e/tests/responsive.spec.ts`)

## Why it fits

Riders compare departures and pick seats on mid-range Android phones, often outdoors, so the passenger flow is a single column with large targets, high-contrast text and one orange action per screen. The leg stepper and the seat map make the unusual idea (a seat can be free on your legs even if someone else is sitting there earlier) visible without explanation. On a peak day the waiting room replaces a spinning page or an error with a number, an estimate and a promise, in the same teal and orange as the rest of the flow, because riders who understand the queue are less likely to refresh or give up. The operator console is desktop first because dispatchers and agents work at a counter: dense tables, the seat by leg matrix and the manifest per stop put the whole trip on one screen, using the same tokens so both sides read as one product; on a phone it collapses to a 2 by 2 navigation grid, compact stat cards and tables that scroll inside their own card. Bahasa Indonesia copy, Rupiah amounts and WIB times match how riders and crews already talk about trips.
