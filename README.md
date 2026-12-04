# T&I Tech Impact — weekly documentary (Sunday, 21:00 Dubai; was Thursday 23:00 until 3 Dec 2026)

One documentary a day (up to 6 minutes) about technology and business applications with positive social impact,
rotating across the United States, Europe, Africa, the Middle East, the GCC, South Asia, East Asia and Asia Pacific.

**Every video:** frame 0 is the thumbnail → 30-second "In this film" summary → series ident → 4 short documentary
chapters → outro. Real stock footage and photos (Pexels, Pixabay), animated infographics (stat cards, bars, dotted world
map, timeline, newspaper, split screen, 3D screens, film strip, 3D photo parallax, multiframe panels), film grain, documentary
transitions (film burn, glitch, power zoom, flash), subtitles, a different Kokoro voice every day and a low ducked music bed.
Style references: see `REFERENCES.md`.

## Style blocks (from 3 Dec 2026)
The whole style changes every 3 episodes; inside a block each episode still differs in colours, background, voice and approach.
Blocks are listed in `BLOCKS` in `scripts/pick_topic.mjs`. When a block is used up the picker logs `NEW BLOCK NEEDED` and falls back
to the older engines, so build the next style before its third episode airs.
- **Block 2: Story engine** (`src/v6/Story.tsx`, looks 13 to 15). No agenda slide, no fixed chapter list: a cold open, then chapters shaped by the version.
  - 3 Dec, look 13 **Case file**: dark investigation board, pinned paper clues, red string, typewriter type; chapters "Clue one/two/three", "The verdict"; voice am_fenrir.
  - 10 Dec, look 14 **A day in 2030**: bright off white world, floating cards, serif type, a year badge that rolls back to today; chapters titled by year; voice af_heart.
  - 17 Dec, look 15 **The numbers game**: black and green grid, giant rolling numerals, green bar cuts; five chapters, one number each; voice bf_emma.
- YouTube uploads now set "altered or synthetic" (AI narrator) and ask for the playlist "T&I News | Stories Behind the Technology"
  (`playlistIds`; PostEverywhere ignores it with a warning until they enable playlists, so add the video in YouTube Studio until then).

## How a day runs
1. **n8n** — workflow *T&I Tech Impact Docs — Daily Documentary*, 21:00 Dubai: picks region (daily rotation), sector
   (least recently used), voice and look, then starts `render.yml` here with that topic.
2. **GitHub Actions** (`.github/workflows/render.yml`):
   1. `scripts/write.mjs` — web research (OpenRouter web search), then the script; rejects drafts that are too short/long,
      use numbers not in the research, invent quotes, or repeat visuals. Up to 3 sectors / 3 drafts.
   2. `scripts/render.py` — Kokoro voice + timeline → stock media → Remotion render → music/SFX mix → -14 LUFS.
   3. Release with `video.mp4`, `summary.mp4` (30 s, for X), `cover.jpg`, `props.json`, `research.json`.
   4. `scripts/post.mjs` (only when posting is on) — waits for 21:00 Dubai (Sunday only), posts the full film to Facebook 7748,
      LinkedIn T&I News 9116 and YouTube 7751 (with chapters), then the 30 s summary to X 7747 with the YouTube link as a reply.

## Secrets (Settings → Secrets and variables → Actions)
`OPENROUTER_API_KEY`, `PEXELS_API_KEY`, `PIXABAY_API_KEY`, `PE_API_KEY`. Optional variable `LOGO_URL` (PNG of the T&I logo).

## Local
`npm ci`, `pip install kokoro-onnx soundfile scipy numpy pillow`, Kokoro files in `models/`, then
`python3 scripts/render.py props.sample.json`. `npm run studio` previews the template.

## Your own assets
- `public/music/user-*.mp3` — licensed tracks are used before the built-in generated beds (`scripts/gen_music.py`).
- `public/logo.png` — your logo (otherwise a typographic T&I NEWS mark is drawn).
