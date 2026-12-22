#!/bin/bash
# Rebuild the Vite production bundle at each stage using one dependency tree.
set -eu
root=$(pwd)
for ref in e4e9cb3 e5cd8da 3d65f33 34c2b52 f7bb9c8 1ec27dc; do
  dir=$(mktemp -d)
  git archive "$ref" | tar -x -C "$dir"
  ln -s "$root/node_modules" "$dir/node_modules"
  (cd "$dir"; node_modules/.bin/vite build >/dev/null && node tools/cache.mjs >/dev/null)
  printf '%s ' "$ref"
  find "$dir/dist" -type f -printf '%s\n' | awk '{n+=$1}END{print n}'
done
printf 'candidate '
find dist -type f -printf '%s\n' | awk '{n+=$1}END{print n}'
