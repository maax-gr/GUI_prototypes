# Advent Song Calendar: Implementation Spec

A mobile-first web page that works as a gift. Support multiple independently configured calendars, each with its own shareable link and set of songs and messages. Each calendar has 24 doors, one per day from 1 to 24 December 2026. Each door hides one to three songs (Spotify links) plus a short personal message. Calendars can be used simultaneously, including by the same person in the same browser. Used almost exclusively on iOS Safari and Android Chrome.

## 1. Tech and hosting

- Plain HTML, CSS and JavaScript (ES modules). **No build step, no framework.** It must run when served directly by GitHub Pages.
- All asset paths are **relative** (`assets/door-frame.svg`, not `/assets/...`). The site lives under `/<repo-name>/` on Pages.
- All state access goes through `js/storage.js` (see section 8), so the backend can later be swapped for Firebase without touching UI code.
- Suggested structure:

```
index.html
css/style.css
js/app.js          # routing, state machine
js/door.js         # createDoor()
js/dayPage.js      # renderDayPage(), createSongCard()
js/storage.js
js/date.js
data/calendars.json        # maps calendar IDs to song files
data/calendars/regular.json # Steph's calendar using Spotify embeds
data/calendars/metal.json   # metal calendar using Spotify embeds
data/calendars/raw_list/metal.md # source song list for the metal calendar
data/layout.json   # provided, fixed door positions
assets/            # provided SVGs
```

## 2. Data

### Calendar selection and configuration

Each calendar has a stable, unique ID and a separate data file. `data/calendars.json` is the explicit registry of available calendars; currently:

```json
{
  "regular": "data/calendars/regular.json",
  "metal": "data/calendars/metal.json"
}
```

IDs use lowercase letters, digits and hyphens only. Paths in the registry are relative to `index.html`; select files only from this registry, never by constructing a path from arbitrary URL input. To add a calendar, choose a new ID, add its data file and any needed covers, and add its entry to the registry. Do not reuse or rename an ID after sharing its link: it identifies both the calendar and its stored progress.

Share links to the same Pages deployment:

- `https://<user>.github.io/<repo-name>/Advent_Calender_Songs/?calendar=regular`
- `https://<user>.github.io/<repo-name>/Advent_Calender_Songs/?calendar=metal`

The required `calendar` query parameter selects exactly one registered calendar. The same link works on multiple devices; opening one calendar must not change another calendar's content or opened-door state. Multiple configured calendars can run over the same December 2026 dates, without scheduling or activation conflicts.

If `calendar` is missing, duplicated, invalid or unknown, show a clear, friendly error instead of silently choosing a calendar or showing another recipient's content. If the registry or selected data file cannot be loaded or is invalid, show a friendly error and do not render a partial or different calendar.

### Per-calendar data file (e.g. `data/calendars/regular.json`)

```json
{
  "year": 2026,
  "title": "Advent",
  "days": [
    {
      "day": 1,
      "date": "2026-12-01",
      "message": "One sentence from me, max ~140 characters.",
      "songs": [
        {
          "title": "Song title",
          "artist": "Artist",
          "album": "Album or single name",
          "cover": "covers/regular/01-a.jpg",
          "spotifyUrl": "https://open.spotify.com/track/XXXXXXXX"
        }
      ]
    }
  ]
}
```

- The example shows one day; each calendar file must contain all 24 unique days, 1 through 24, with matching dates from `2026-12-01` through `2026-12-24` and `year` 2026.
- Each day's `songs` has **1 to 3** entries. `message` is optional (hidden if empty or missing). Titles, messages, songs and covers are configured independently for each calendar.
- Covers are stored in the repo as square JPGs, 640×640, not hotlinked from Spotify. Cover paths are relative to `index.html`, not the data file. Use calendar-specific directories to avoid collisions between different calendars' covers.
- `spotifyUrl` should be a plain `https://open.spotify.com/track/<id>` link without `?si=` tracking parameters.
- An alternative song format is `{"type": "spotify-embed", "spotifyUrl": "https://open.spotify.com/track/<id>"}`. Spotify's official player supplies its own song information and artwork, so no local metadata or cover is required for that song. Embedded content is loaded only when its unlocked day page is displayed.

### `data/layout.json` (provided)

Contains the fixed placement of all 24 doors: `rows` (door count per row: 3,2,3,3,2,3,2,3,3), and for each door `day`, `row`, `col`, `x` (center in % of container width), `dy` (vertical offset in px), `rot` (rotation in degrees) and `variant` (`ochre|teal|rose|plum`). Doors are upright and aligned within each centered row: `dy` and `rot` are zero, with centers at 18%, 50%, 82% for three doors and 34%, 66% for two. The day numbers are intentionally **shuffled**, as on a real advent calendar. **Do not randomize at runtime**; the layout must be identical on every load.

## 3. Calendar screen

- Full-screen portrait layout. Page scrolls vertically (native scrolling). Background is `assets/background.svg` on a fixed layer (use a `position: fixed` pseudo-element or div, `background-size: cover; background-position: center bottom`). Optional drifting snow with `assets/snow-tile.svg` as a slowly translating layer (CSS only, subtle, disabled under `prefers-reduced-motion`).
- Header: `assets/banner.svg` with the selected calendar's `title` as HTML text on top, plus `ornament-star.svg` / `ornament-snowflake.svg` as small decoration. Titles containing a newline use a wider banner and two lines without changing the single-line banner.
- Doors are placed per `layout.json`: row by row, door width = 28% of container width, with each door's `x`, `dy` and `rot` applied. Doors in each row are straight, evenly spaced and center aligned. **Never more than 3 doors per row, also on 320px wide screens.** Rows need enough vertical gap to prevent overlaps.
- Bottom padding of the page: leave room (about 160px) so the last row sits above the hill/village part of the background.

### Door component: `createDoor(dayData, layoutEntry, isOpened)`

Layers, bottom to top, all inside one `<button>` element:

1. `cover` image (first song's cover, `object-fit: cover`), clipped to the arch opening. Only visible once the door was opened; before that, show `assets/door-interior.svg` as a warm backdrop instead. If the first song uses a Spotify embed, keep the generic interior visible after opening instead of an album cover.
2. `assets/door-frame.svg` (140×170 viewBox).
3. `assets/door-leaf-<variant>.svg` (120×150), **hinged on its left edge** (`transform-origin: left center`).
4. Day number as HTML text, centered on the white number plate of the leaf. It must rotate with the leaf.

Geometry relative to the frame (do not eyeball this):

| Element | left | top | width | height |
|---|---|---|---|---|
| frame | 0 | 0 | 100% | 100% |
| leaf / cover / interior | 7.143% | 5.882% | 85.714% | 88.235% |

The number plate center is at 50% horizontally and 34.7% vertically of the leaf, diameter about 33% of the leaf width. The vinyl-record knob is decorative.

Door states: `closed` (leaf shut) and `opened` (leaf rotated about -105° around Y, cover visible). Opened doors stay open permanently.
If a day has several songs, the opened door shows the first cover and a small "+1" or "+2" badge.

Accessibility: `aria-label="Türchen 5, geschlossen"` / `"Türchen 5, geöffnet"`. Door tap targets are at least 44×44px (they are far larger anyway).

## 4. Opening a door

Tap on a door:

**A. Date not reached** (`today < door.date`): door does a short shake (±3°, 300ms), stays closed, and a friendly toast appears near the door or at the bottom (not `alert()`), e.g. *"Dieses Türchen öffnet sich erst am 5. Dezember."* Toast auto-hides after about 2.5s, uses `role="status"`. Tone: warm, never technical.

**B. Date reached, door never opened (first time).** Fully automatic sequence:

1. Mark the day as opened in storage immediately (so a reload mid-animation does not lose it).
2. Preload cover images before starting.
3. Leaf swings open: `rotateY(-105deg)`, 650ms, ease-out, with perspective on the parent. Cover is revealed behind it.
4. Hold about 600ms so the cover can be seen.
5. **Zoom transition**: the cover scales/moves from the door opening into its final position on the day page (FLIP technique, 700ms, ease-in-out), while the calendar fades out and the day page content (message, text) fades in.
6. Day page is shown (URL hash `#day-5`, preserving the calendar query parameter).
7. A tap anywhere during steps 3 to 5 skips straight to the day page.

**C. Door already opened.** Tap does the same zoom transition (step 5/6) directly. No door animation, no hold.

For a day whose first song uses a Spotify embed, replace the cover zoom with a crossfade: there is no local cover to animate.

Rule of thumb for date logic: any door whose date is today or earlier can be opened, in any order.

## 5. Day page: `renderDayPage(dayData)`

Layout (portrait, top to bottom):

1. Back button top left (`assets/icon-back.svg`, 44×44 tap area, respects `env(safe-area-inset-top)`). Returns to calendar.
2. **Message** (one sentence, display typeface, centered), **above** the covers. Hidden if empty.
3. **Cover row**: 1, 2 or 3 cover-link song cards **always side by side, also on phones**. If the day includes Spotify embeds, stack its song cards vertically so the players remain usable on phones.
4. Under each cover: title (bold), artist, album (smaller). Max 2 lines each with ellipsis.

Cover sizing:

| Songs | Cover width |
|---|---|
| 1 | min(86vw, 420px) |
| 2 | ~44vw each |
| 3 | ~28vw each |

Text sizes scale down for 2 and 3 songs (e.g. 15/13/12px for 1 song, 13/12/11px for 3 songs). The row is horizontally centered with 8 to 12px gaps.

### Song card: `createSongCard(song, size)`

- For a cover-link song, the cover is an `<a href="spotifyUrl" target="_blank" rel="noopener">`. Tapping the cover opens Spotify (the app if installed, otherwise the web player).
- Small `assets/icon-play.svg` badge in the cover's bottom-right corner as a hint that it is tappable (scale it with the card).
- For cover-link songs, show a subtle caption below the row: "Tippe auf ein Cover, um es in Spotify zu öffnen."
- For an embed song, show the official Spotify player without a separate link or caption; its Spotify logo links to Spotify. Playback and preview availability depend on Spotify and the listener's account. Unload the player when leaving the day page so it cannot continue playing in the background.

Back navigation: the browser or Android back button must also return to the calendar (use hash routing: `#day-N`, `#` for the calendar). Preserve the selected `calendar` and any enabled `today` query parameter during all navigation, reloads and direct day-page links. When returning, **restore the previous scroll position** and, ideally, reverse-zoom the cover into its door. Direct day-page links must use the selected calendar and enforce the same date check as door taps: a future day must not show its content.

## 6. Touch handling (important)

The most common bug on mobile is doors firing while the person only wants to scroll.

- Doors are real `<button>` elements. Trigger actions **only on `click`**. Never on `touchstart`, `mousedown` or `pointerdown`. Browsers suppress `click` after a scroll gesture, which gives correct tap vs. swipe behavior for free.
- No `preventDefault()` on touch move; never block native scrolling. No horizontal swipe gestures anywhere.
- CSS on doors: `touch-action: manipulation; -webkit-tap-highlight-color: transparent; -webkit-touch-callout: none; user-select: none;`
- Visual press feedback (slight scale to 0.97) only after the press has lasted about 80ms and **cancelled if the pointer moves more than 10px**. Implement with `pointerdown`/`pointermove`/`pointercancel` listeners that only toggle a CSS class, nothing else.
- Ignore clicks while a transition is running (simple state machine: `idle | opening | zooming | dayPage`).
- Use `100dvh` rather than `100vh`; add `viewport-fit=cover` and use `env(safe-area-inset-*)` for paddings. Avoid layout jumps from the iOS Safari URL bar.
- Use only `transform` and `opacity` for animations (GPU friendly). Add `will-change: transform` only during animations.
- Respect `prefers-reduced-motion`: replace door swing and zoom with a simple crossfade (200ms).

## 7. Date logic (`js/date.js`)

- `getToday()` returns the device's **local** date as `YYYY-MM-DD` (build it from `getFullYear/getMonth/getDate`, never via `toISOString()`, which is UTC and shifts the day). Doors therefore unlock at the local midnight of the person.
- Comparison is plain string comparison of `YYYY-MM-DD`.
- Through November 30, 2026, date locks are disabled for testing and every day can be opened. Starting December 1, normal date checks apply automatically, including to direct day links. When the mode changes while the page is open, close any active day and refresh door states.
- For testing: `config.ALLOW_DATE_OVERRIDE = true` enables `?calendar=regular&today=2026-12-05` in the URL. **Must be set to `false` before the gift goes live.** The override applies only to the current page view, not to other calendar links.
- Known and accepted limitation: the check uses the device clock, so someone changing the phone date can peek ahead.

## 8. State (`js/storage.js`)

```js
export function getOpened(calendarId)      // -> { "5": "2026-12-05T08:12:00.000Z", ... }
export function markOpened(calendarId, day) // stores ISO timestamp
```

- Implementation: `localStorage`, one JSON object per calendar, keyed as `advent2026:v1:<calendarId>`. Always use the selected, validated calendar ID for reads and writes.
- During the pre-December test period, use a separate key `advent2026:v1:<calendarId>:preview` so test openings do not carry into the real calendar.
- Wrap every read and write in `try/catch`. If storage is unavailable (private mode), fall back to an in-memory object per calendar and keep working. In-memory progress lasts only for the current page session.
- State is per browser/device; no sync needed for now. Keep the module interface backend-agnostic so Firebase can replace it later.

## 9. Visual design

Mood: a quiet night-time village in the snow, with doors in jewel colors. Music nod: the door knobs are small vinyl records. Avoid default Christmas red/green.

| Token | Value |
|---|---|
| night-950 | `#0B1426` |
| night-800 | `#1B2D55` |
| night-600 | `#34508A` |
| snow | `#EEF1F6` |
| glow | `#FFC857` |
| door colors | ochre `#E3A53B`, teal `#2E9C97`, rose `#D8647C`, plum `#7A5AA6` |

Typography: **Fraunces** (variable, soft serif) for door numbers, title and the daily message; **Figtree** for titles/artist/album and UI text. Self-host the fonts (woff2) or load from Google Fonts. Text on dark uses `snow`. Keep contrast WCAG AA.

Provided assets (`assets/`): `background.svg`, `snow-tile.svg`, `banner.svg`, `door-frame.svg`, `door-interior.svg`, `door-leaf-{ochre,teal,rose,plum}.svg`, `ornament-star.svg`, `ornament-snowflake.svg`, `icon-back.svg`, `icon-play.svg`. Use them as-is (as `<img>` or CSS backgrounds); do not redraw them.

## 10. Acceptance checklist

- [ ] Layout on 320, 375, 390 and 430px wide screens: never more than 3 doors per row, no overlaps, no horizontal scroll.
- [ ] Scrolling by dragging on top of doors never opens one (iOS Safari and Android Chrome).
- [ ] Future door: shake plus friendly message, nothing else happens.
- [ ] First open: swing, hold, auto zoom, day page. Reload: door still open and the sequence does not replay by itself.
- [ ] Re-tapping an opened door zooms into the day page directly.
- [ ] Day page with 1, 2 and 3 songs: covers side by side, text readable, tapping a cover opens its own Spotify link.
- [ ] Embedded days display one player per song, stacked on phones, without separate links or captions. Future days do not load players, and leaving a day unloads them.
- [ ] Back button (UI and browser/Android) returns to the calendar at the same scroll position.
- [ ] Works with `localStorage` blocked.
- [ ] Two configured calendar links work independently over the same dates; each shows its own title, messages, songs and covers.
- [ ] Opening day 5 in one calendar does not open day 5 in the other, including when both are visited in the same browser. Each calendar's own progress survives reload when storage is available.
- [ ] Switching between calendar links with storage blocked does not mix their in-memory progress.
- [ ] Reload, direct day links, UI back and browser/Android back preserve the selected calendar; a direct link to a future day does not reveal it.
- [ ] Missing, duplicate, invalid or unknown calendar IDs, and missing or invalid calendar data, show a friendly error without falling back to another calendar.
- [ ] `?today=` override works only while `ALLOW_DATE_OVERRIDE` is true and can be combined with `?calendar=`.
- [ ] All doors open through November 30; from December 1, future doors and direct links are locked again. Preview openings do not appear in the normal calendar, even when the page stays open across midnight.
- [ ] `prefers-reduced-motion` honored.

## 11. Assumptions to confirm (change before building if wrong)

1. UI texts (dates, error messages, captions and accessibility labels) are in **German**.
2. Before December 1, 2026 all doors are available for testing; thereafter doors unlock Dec 1 to Dec 24 by the device's local date.
3. Day numbers are scattered across the page (shuffled), not in order 1 to 24.
4. Opened doors keep showing the first cover; for embedded songs, they show the generic interior instead.
5. Layout is fixed (not random per load) using the provided `layout.json`.
6. Cover-link calendars use links only. Calendars configured with Spotify embeds display the official players.
7. Covers and calendar data are stored in the repo. Calendar IDs and share links are not passwords: anyone who can access the public repo or page source can find every calendar, including its messages, Spotify links and covers, even before a door unlocks. Separate links provide independent experiences, not privacy or access control.
