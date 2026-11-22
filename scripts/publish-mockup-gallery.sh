#!/usr/bin/env bash
# Publish projects/mockup-gallery to the public GitHub Pages repository.
#
# The design monorepo can stay private. The public repository remains the
# deploy target because GitHub Pages serves it at:
#   https://shipschematic.github.io/mockup-gallery/
#
# Usage:
#   bash scripts/publish-mockup-gallery.sh --dry-run
#   bash scripts/publish-mockup-gallery.sh
#
# Override the target with MOCKUP_GALLERY_REMOTE if needed.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
SOURCE="$ROOT/projects/mockup-gallery"
REMOTE="${MOCKUP_GALLERY_REMOTE:-https://github.com/shipschematic/mockup-gallery.git}"
DRY_RUN=0

for arg in "$@"; do
  case "$arg" in
    --dry-run) DRY_RUN=1 ;;
    -h|--help)
      sed -n '2,18p' "$0"
      exit 0
      ;;
    *)
      echo "unknown argument: $arg" >&2
      exit 2
      ;;
  esac
done

if [ ! -f "$SOURCE/index.html" ]; then
  echo "missing source: $SOURCE/index.html" >&2
  exit 1
fi

TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

echo "cloning $REMOTE"
git clone --depth 1 "$REMOTE" "$TMP/repo"

# .git is never touched. Keep existing .github workflows in the deploy repo.
rsync -a --delete \
  --exclude .git \
  --exclude .github \
  "$SOURCE/" "$TMP/repo/"

git -C "$TMP/repo" add -A
if git -C "$TMP/repo" diff --cached --quiet; then
  echo "no changes to publish"
  exit 0
fi

if [ "$DRY_RUN" -eq 1 ]; then
  echo "dry run: changes that would be published"
  git -C "$TMP/repo" diff --cached --stat
  exit 0
fi

git -C "$TMP/repo" commit -m "deploy: sync mockup gallery from design monorepo"
git -C "$TMP/repo" push origin HEAD:main
echo "published https://shipschematic.github.io/mockup-gallery/"
