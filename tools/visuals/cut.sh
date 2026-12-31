#!/bin/sh
# Joins the six shots of trailer.cjs into the film behind the opening screen. sh tools/visuals/cut.sh <dir with the shots>
# Half a second of fade between shots. The film starts half a second into the landing and fades back into that same half second at the end, so the loop has no seam.
# The times of the cuts are also in index.html (CUT), where they light the name of the era.
set -e; D=$1; O=$(dirname "$0")/../../visuals/hero; X="xfade=transition=fade:duration=0.5:offset"
ffmpeg -y -v error -i $D/landing.mp4 -i $D/battery.mp4 -i $D/rockets.mp4 -i $D/siege.mp4 -i $D/legion.mp4 -i $D/armour.mp4 -filter_complex "[0]split[p][q];[p]trim=start=0.5,setpts=PTS-STARTPTS,settb=1/30,fps=30[a];[q]trim=end=0.5,setpts=PTS-STARTPTS,settb=1/30,fps=30[z];[1]settb=1/30,fps=30[b];[2]settb=1/30,fps=30[c];[3]settb=1/30,fps=30[d];[4]settb=1/30,fps=30[e];[5]settb=1/30,fps=30[f];[a][b]$X=3[1a];[1a][c]$X=5.9[2a];[2a][d]$X=9[3a];[3a][e]$X=11.9[4a];[4a][f]$X=14.8[5a];[5a][z]$X=17.9,format=yuv420p" -c:v libx264 -crf 12 -preset fast $D/joined.mp4
enc(){ ffmpeg -y -v error -i $D/joined.mp4 -vf "$1" -an -c:v libx264 -profile:v high -preset slow -crf $2 -maxrate $3 -bufsize $4 -g 60 -pix_fmt yuv420p -movflags +faststart $5; }
enc null 23 4500k 9000k $O/film.mp4
enc scale=854:480:flags=lanczos 25 1600k 3200k $O/film-s.mp4
