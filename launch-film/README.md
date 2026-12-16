# Roster launch film

Play **Roster.mp4** with sound. **Roster.jpg** is the poster. The 28-second master uses H.264 at 1920 × 1080, 60 frames per second and stereo AAC. It includes an original instrumental score and interface sounds. The MP4 metadata is at the front for progressive playback.

Juniper Arts, the people and the report are fictional. The film condenses the Roster interface for legibility. Sam sets up a workspace, publishes Clay Studio and copies its public link into an external message. Maya signs up, then Sam checks in three learners. The Excel export supplies attendance totals for a grant report. Three learners at a 90-minute class give 4.5 contact hours. No app, API or database access is needed to render it.

## Build

Run in this directory with Node 24, Python 3.15, and FFmpeg with libx264 and ffprobe available.

```sh
npm ci
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements.txt
npm run render
```

- `assets.py` prepares type, lighting textures and sphere sprites. `film.cjs` draws each frame and pipes raw pixels to FFmpeg. To inspect one shot after setup, run `node film.cjs sample 12.5` and look in `work/`.
- `score.py` synthesizes the music and sound effects from oscillators and seeded noise. Run `.venv/bin/python score.py && bash finish.sh` to remix an existing picture render.
- `verify.py` validates both streams, decodes the entire file and makes a review sheet in `work/`.

## Credits

The closing lion is the [Columbia Software Solutions logo](https://www.columbiasoftwaresolutions.com/logo.png) from its [official site](https://www.columbiasoftwaresolutions.com/). The logo belongs to Columbia Software Solutions. The four-petal Roster symbol follows the app's vector mark. DM Sans and Lora are distributed through Fontsource under the SIL Open Font License. UI icons come from Lucide under its ISC and MIT licenses.
