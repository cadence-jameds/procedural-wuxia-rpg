#!/usr/bin/env bash
# Run from the repository against the unpacked, local-only client.
set -u
: "${A:?evidence directory}" "${QINGXI_URL:?local client URL}" "${LEGACY:?pre-art combat save}"
mkdir -p "$A"/{log,regression,shots,ui,film,moves}
run() {
  local name="$1"
  shift
  "$@" >"$A/log/$name" 2>&1
  local result=$?
  echo "$name $result" | tee -a "$A/log/status"
  return "$result"
}
export PROOF="$A/regression/"
run tests npm test
run bytes node tests/ink3-size.mjs "$A/rc2" "$A/../paper/final" "$A/play" "$A/../Qingxi-Ink-RC2.zip" "$A/../Qingxi-Paper-RC3.zip"
run core node tests/art-core.mjs "$A/rc2"
run study node tests/ink3-study.mjs "$A/rc2"
run routes node tests/rc3-routes.mjs
run shots env PHONE=1 PROOF="$A/shots" node tests/ink3-plates.mjs
run crowd-film env FILM=1 PROOF="$A" node tests/ink3-crowd.mjs .
(
 run browser npm run browser
 run landing node tests/art-landing.mjs
 run import node tests/rc4-import.mjs "$LEGACY"
 run encounters node tests/p51-encounters.mjs
 run screen env PROOF="$A/ui" node tests/art-screen.mjs
 run route-ui node tests/rc3-routes.mjs --browser
) &
regression=$!
(
 run film env PROOF="$A" node tests/ink3-burst.mjs tide reed plum
 for area in ridge tidewild plumwild summit; do
   run "walk-$area" env PROOF="$A" node tests/ink3-walk.mjs "$area"
 done
) &
film=$!
run moves env PROOF="$A/moves" node tests/ink3-takes.mjs
wait "$regression"
wait "$film"
