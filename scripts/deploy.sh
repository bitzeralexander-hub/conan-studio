#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")/.."
npm run build
touch dist/.nojekyll
# Build the published snapshot without changing the source checkout or its index.
tmp=$(mktemp -d)
trap 'rm -f "$tmp/index"; rmdir "$tmp"' EXIT
export GIT_INDEX_FILE="$tmp/index"
git --work-tree="$PWD/dist" add -f -A -- .
tree=$(git write-tree)
git ls-tree --name-only "$tree" | grep -qx 'index.html'
if git ls-tree --name-only "$tree" | grep -Eq '^(src|node_modules|dist|\.git)$'; then exit 1; fi
parent=()
if git ls-remote --exit-code origin refs/heads/gh-pages >/dev/null; then
 git fetch origin gh-pages
 parent=(-p "$(git rev-parse FETCH_HEAD)")
fi
snapshot=$(git commit-tree "$tree" "${parent[@]}" -m "Publish $(git rev-parse --short HEAD)")
git push origin "$snapshot:refs/heads/gh-pages"
