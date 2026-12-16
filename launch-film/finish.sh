#!/usr/bin/env bash
set -euo pipefail
ffmpeg -loglevel error -y -i work/picture.mp4 -i work/score.wav -c:v copy -c:a aac -b:a 256k -metadata title="Roster — Columbia Software Solutions" -movflags +faststart Roster.mp4
ffmpeg -loglevel error -y -ss 29.8 -i Roster.mp4 -frames:v 1 -q:v 2 Roster.jpg
