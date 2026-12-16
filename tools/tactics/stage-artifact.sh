#!/bin/sh
# Stages this commit as a claude.ai artifact: the game's own files only, with three.js r128 bundled (MIT) so nothing loads from a CDN.
# sh tools/tactics/stage-artifact.sh <empty dir> <path to three r128 package>
set -e; out=$1; three=$2; mkdir -p "$out/vendor"; git archive HEAD | tar -x -C "$out"; rm -rf "$out/tools" "$out/.claude" "$out/skills-lock.json" "$out/README.md" "$out/base/HANDOFF.md"
cp "$three/build/three.min.js" "$out/vendor/three.min.js"; cp "$three/LICENSE" "$out/vendor/THREE-LICENSE.txt"
python3 - "$out/index.html" <<'P'
import sys;p=sys.argv[1];s=open(p).read()
a='<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>';assert s.count(a)==1;s=s.replace(a,'<script src="vendor/three.min.js"></script>')
i=s.find('</title>');s=s[:i+8]+'\n<meta name="claude:search" content="High Ground is a 3D browser strategy game where you command an army as its general across four campaigns: WWII, Roman, Knights and Napoleonic. You deploy troops in battle plans, then give move, attack, hold and formation orders as the battle plays out. This build has French against British in the Napoleonic campaign with line, column and square formations.">'+s[i+8:]
open(p,'w').write(s)
P
