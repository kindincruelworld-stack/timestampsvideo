# ⏱ Timestamp Studio

Browser-based timestamp / date-timelapse video generator. No backend, no API keys. Renders frames on a canvas, synthesizes clock sounds with Web Audio, and exports **MP4** (WebCodecs + mp4-muxer) with a real-time **WebM** fallback.

## Deploy (GitHub → Netlify)
1. Push this folder to a GitHub repo (`git init && git add . && git commit -m "init" && git push`).
2. Netlify → **Add new site → Import from Git** → pick the repo.
3. Build command: *(empty)* · Publish directory: `.` (already set in `netlify.toml`). Deploy.

## Local preview
```
npx serve .
```
(Open via `http://localhost`, not `file://` — WebCodecs needs a secure context.)

## Notes
- MP4 export needs Chrome / Edge (desktop or Android). Firefox/Safari use the WebM fallback, which records in real time.
- The mp4-muxer library loads from jsDelivr (`app.js` → `MUX`). For production, download it into the repo and change the URL.
- Presets: use **Save preset** in the header, then render locally with the CLI:

```
pip install pillow
python render_cli.py preset.json --font path/to/font.ttf -o out.mp4   # needs ffmpeg on PATH
```
The CLI supports hard-cut rendering, easing, holds and all text tokens (no audio, no transition animations).
