#!/bin/sh
set -eu
cd "$(dirname "$0")"
encoder=${FFMPEG:-ffmpeg}
score=$(mktemp)
trap 'rm -f "$score"' EXIT
c++ -std=c++17 -O3 src/score.cpp -o "$score"
mkdir -p web/audio
for layer in music water calls; do
    "$score" "$layer" | "$encoder" -v error -f f32le -ar 48000 -ac 2 -i pipe:0 -c:a aac -b:a 128k -movflags +faststart -y "web/audio/$layer.m4a"
done
