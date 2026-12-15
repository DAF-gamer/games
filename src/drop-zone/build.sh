#!/bin/sh
# Builds drop-zone.html (repo root) from the parts in this folder. Run from anywhere:  sh src/drop-zone/build.sh
# Edit the parts here, never drop-zone.html itself. All the game code goes into ONE <script> tag.
cd "$(dirname "$0")"
OUT=${1:-../../drop-zone.html}
{
 cat a_head.html
 echo "<script>"
 for f in b_world.js c_items.js d_combat.js e_play.js f_flow.js; do grep -v -x -e '<script>' -e '</script>' "$f"; done
 echo "</script>"
 echo "<script>"
 echo "// Visitor counter (no login needed): adds 1 to free public counters at abacus.jasoncameron.dev."
 echo "// Only on the real site. Every page load counts as a view of that page; each browser also counts once"
 echo "// per day as a visitor (all-time total and per-day) and counts its device type (phone, tablet or computer). Fails silently if the service is down."
 grep -m1 '^(function(){if(!/(^|\\.)fightscramble' ../../star-clash.html
 echo "</script>"
 echo "</body>"
 echo "</html>"
} > "$OUT"
echo "built $OUT ($(wc -c < "$OUT") bytes)"
