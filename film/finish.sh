#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
ffmpeg=${FFMPEG:-ffmpeg}
folder=${1:?Provide the frame output directory}
mkdir -p "$folder"
node film/subtitles.mjs > "$folder/dive.srt"
"$ffmpeg" -v error -i web/audio/music.m4a -i web/audio/water.m4a -i web/audio/calls.m4a \
-filter_complex "[0:a]volume=2.85[m];[1:a]volume='1.43-0.8*t/180+0.74*exp(-pow((t-9)/2,2))+0.45*exp(-pow((t-55)/3,2))':eval=frame[w];[2:a]volume='2.9*exp(-2.6*pow(t/180,2))':eval=frame[c];[m][w][c]amix=inputs=3:normalize=0,afade=t=in:st=0:d=2,afade=t=out:st=174:d=6,alimiter=limit=0.89:level=false:latency=1" \
-t 180 -ar 48000 -c:a pcm_s24le -y "$folder/soundtrack.wav"
"$ffmpeg" -v error -i "$folder/clip0.mp4" -i "$folder/soundtrack.wav" -i "$folder/dive.srt" \
-map 0:v -map 1:a -map 2:s -c:v copy -c:a aac -b:a 256k -c:s mov_text -disposition:s:0 0 \
-metadata:s:s:0 language=kor -metadata title=ABYSS -movflags +faststart -t 180 -y "$folder/ABYSS-4K.mp4"
