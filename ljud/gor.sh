#!/bin/bash
# Gör ljudfilerna i den här mappen av originalen. Kör: bash ljud/gor.sh <mapp med originalen>. Källorna står i KALLOR.md.
UT=$(dirname "$(readlink -f "$0")"); IN=$1; F="ffmpeg -v error -y"
minus() { awk -v a="$1" -v b="$2" "BEGIN{print a-b}"; }
nivan() { ffmpeg -hide_banner -i "$1" -af "$2,ebur128" -f null - 2>&1 | grep -E '^ +I:' | tail -1 | grep -oE -- '-?[0-9.]+' | head -1; }
musik() { # jämnar ut nivån så att inget sticker ut, dämpar diskanten lite och lägger alla låtar lika starkt (-24 LUFS)
  local j="aresample=48000,highpass=f=45,acompressor=threshold=-32dB:ratio=2.6:attack=25:release=700:knee=6,treble=g=-4:f=3500"
  $F -i "$IN/$1.mp3" -map_metadata -1 -af "$j,volume=$(minus -24 "$(nivan "$IN/$1.mp3" "$j")")dB,aresample=24000" -ac 2 -b:a 56k "$UT/$2.mp3"; }
ton() { # en vibrafonton: mjukt anslag, tonar ut på 1,9 sekunder
  local t; t=$(ffmpeg -hide_banner -i "$IN/$1.wav" -af "highpass=f=140,lowpass=f=3200,atrim=0:2,volumedetect" -f null - 2>&1 | grep -oP 'max_volume: \K[-0-9.]+')
  $F -i "$IN/$1.wav" -map_metadata -1 -af "highpass=f=140,lowpass=f=3200,atrim=0:2,volume=$(minus -3 "$t")dB,afade=t=in:d=0.012,afade=t=out:st=0.25:d=1.65:curve=qsin" -ac 1 -ar 32000 -b:a 56k "$UT/$2.mp3"; }
musik gymnopedie-no-1 musik-1 & musik gymnopedie-no-2 musik-2 & musik gymnopedie-no-3 musik-3 & musik meditation-impromptu-02 musik-4 &
ton Vibes_soft_C3_v2_rr1_Main c4 & ton Vibes_soft_G3_v2_rr1_Main g4 & ton Vibes_soft_D4_v2_rr1_Main d5 &
$F -i "$IN/bookPlace2.ogg" -map_metadata -1 -af "highpass=f=150,lowpass=f=1500,lowpass=f=1500,atrim=0:0.2,afade=t=out:st=0.05:d=0.15,volume=-3dB" -ac 1 -ar 32000 -b:a 56k "$UT/tapp.mp3" &
wait
