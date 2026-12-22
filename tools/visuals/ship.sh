#!/bin/bash
# ship.sh "message" : regression against live outcomes, smoke, then fast-forward main (never forces)
set -e
cd /home/claude/work
timeout 420 node play.cjs /home/claude/reycevaneeghen/high-ground NEW ww,rome,med,nap 0w > /tmp/pf.txt 2>&1
ok=0; while read -r l; do grep -qF -- "$l" /tmp/a && ok=$((ok+1)) || { echo "DIFF $l"; exit 1; }; done < <(grep '{' /tmp/pf.txt | sed 's/^NEW //')
echo "outcomes same: $ok"; grep "errors 0" /tmp/pf.txt || { tail -5 /tmp/pf.txt; exit 1; }
cd /home/claude/reycevaneeghen/high-ground; for f in visuals/hg-*.js; do node --check $f; done
git add -A; git -c user.name=Claude -c user.email=noreply@anthropic.com commit -qm "$1" || true
git fetch -q origin
if ! git merge-base --is-ancestor origin/main HEAD; then echo "other lane pushed; merging"; git -c user.name=Claude -c user.email=noreply@anthropic.com merge --no-edit origin/main; fi
git push origin HEAD:claude/aaa-visuals HEAD:main 2>&1 | tail -1; git rev-parse --short HEAD
