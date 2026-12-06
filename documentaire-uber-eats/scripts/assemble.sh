#!/usr/bin/env bash
# Assemblage final avec FFmpeg :
#  1. concatène les segments vidéo rendus par Remotion ;
#  2. normalise le son (EBU R128, -16 LUFS intégrés, crête vraie -1,5 dBTP, en deux passes) ;
#  3. produit deux MP4 :
#     - renders/documentaire_uber_eats.mp4            : vidéo + piste de sous-titres activable (SRT intégré) ;
#     - renders/documentaire_uber_eats_soustitre.mp4  : sous-titres incrustés (fichier ASS stylé) ;
#  4. copie le fichier SRT à côté des vidéos.
set -euo pipefail
cd "$(dirname "$0")/.."
P=renders/parts
SRT=subtitles/documentaire_uber_eats.srt
ASS=subtitles/documentaire_uber_eats.ass

ffmpeg -hide_banner -loglevel error -y -f concat -safe 0 -i "$P/list.txt" -c copy "$P/video.mp4"

# passe 1 : mesure
STATS=$(ffmpeg -hide_banner -nostats -i "$P/audio.wav" -af loudnorm=I=-16:TP=-1.5:LRA=11:print_format=json -f null - 2>&1 | sed -n '/^{/,/^}/p')
get() { echo "$STATS" | python3 -c "import json,sys; print(json.load(sys.stdin)['$1'])"; }
# passe 2 : correction linéaire
ffmpeg -hide_banner -loglevel error -y -i "$P/audio.wav" \
  -af "loudnorm=I=-16:TP=-1.5:LRA=11:measured_I=$(get input_i):measured_TP=$(get input_tp):measured_LRA=$(get input_lra):measured_thresh=$(get input_thresh):offset=$(get target_offset):linear=true,aresample=48000" \
  -c:a aac -b:a 256k "$P/audio.m4a"

ffmpeg -hide_banner -loglevel error -y -i "$P/video.mp4" -i "$P/audio.m4a" -i "$SRT" \
  -map 0:v -map 1:a -map 2:s -c:v libx264 -preset slow -crf 16 -pix_fmt yuv420p -profile:v high -c:a copy -c:s mov_text \
  -metadata title="Comment fonctionne Uber Eats ? — documentaire animé" -metadata:s:a:0 language=fra -metadata:s:s:0 language=fra \
  -movflags +faststart renders/documentaire_uber_eats.mp4

ffmpeg -hide_banner -loglevel error -y -i "$P/video.mp4" -i "$P/audio.m4a" \
  -vf "ass=$ASS" -map 0:v -map 1:a -c:v libx264 -preset slow -crf 16 -pix_fmt yuv420p -profile:v high -c:a copy \
  -metadata title="Comment fonctionne Uber Eats ? — documentaire animé (sous-titré)" -metadata:s:a:0 language=fra \
  -movflags +faststart -shortest renders/documentaire_uber_eats_soustitre.mp4

cp "$SRT" renders/documentaire_uber_eats.srt
ls -lh renders/*.mp4 renders/*.srt
