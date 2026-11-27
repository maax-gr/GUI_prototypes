# Advent Song Calendar

This is a static site: serve this folder over HTTP, then open a calendar link. For local preview:

```sh
python -m http.server 8000
```

Open `http://localhost:8000/?calendar=regular` for Steph's calendar or `http://localhost:8000/?calendar=metal` for the metal calendar. The `regular` ID keeps its existing link and saved progress working. The source song lists are in [`data/calendars/raw_list/`](data/calendars/raw_list/).

When this repository is published from its root on GitHub Pages, the links are:

- Steph: `https://maax-gr.github.io/GUI_prototypes/Advent_Calender_Songs/?calendar=regular`
- Metal: `https://maax-gr.github.io/GUI_prototypes/Advent_Calender_Songs/?calendar=metal`

## Configure a calendar

1. Pick a unique, stable ID containing lowercase letters, numbers and hyphens. Add it and the path to its data file to `data/calendars.json`.
2. Copy a file in `data/calendars/` and edit its title and all 24 days. Each day needs its matching December 2026 date and one to three songs; the message may be empty or omitted. Use plain Spotify track links without query parameters. A newline (`\n`) in the title selects a wider, two-line banner.
3. For Spotify embeds, use `{"type": "spotify-embed", "spotifyUrl": "https://open.spotify.com/track/<id>"}` for each song, as in `regular.json`. Spotify provides the player, song information and artwork; no local cover files are needed. The Spotify logo in the player links to Spotify. Playback and preview availability depend on Spotify and the listener's account. Embed requests are made only when the day page is opened; returning to the calendar unloads the players.
   For the original cover-link format instead, provide each song's title, artist, album, `spotifyUrl` and `cover` path. Add appropriately licensed square 640 x 640 JPG covers under `covers/<calendar-id>/`. Paths are relative to `index.html`.
4. Share `https://<user>.github.io/<repo-name>/Advent_Calender_Songs/?calendar=<calendar-id>` when publishing the repository root. Do not rename or reuse an ID after sharing it; the ID also identifies saved progress. Multiple calendars can use the same dates.

Each calendar keeps separate opened-door progress in the current browser. There is no cross-device sync; if browser storage is blocked, progress lasts only while the page remains open.

Through November 30, 2026, all doors can be opened for testing. From local midnight on December 1, doors automatically follow their normal dates. Test openings are saved separately and do not carry into the real calendar.

To simulate a particular date, set `ALLOW_DATE_OVERRIDE` in `js/date.js` to `true` and add `&today=2026-12-05` to a calendar URL. Set it back to `false` before publishing. Without the override, the local device date determines the mode and when doors unlock.

Calendar links are not private or secret. Anyone with access to the site or public repository can inspect all calendar data and covers, including future days.
