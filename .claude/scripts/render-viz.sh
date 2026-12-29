#!/usr/bin/env bash
# render-viz — render a Mermaid or SVG source file to PNG for the maker agents.
#
# Claude Code port of extensions/visual-tools. The makers author the source
# with Write/Edit, preview with this script, LOOK at the PNG with Read, and
# publish once it's correct.
#
#   render-viz.sh mermaid <file.mmd>              preview → <file>.png
#   render-viz.sh svg     <file.svg>              preview → <file>.png
#   render-viz.sh mermaid <file.mmd> <slug>       publish → viz/viz-<slug>-<timestamp>.png
#
# Mermaid renders through @mermaid-js/mermaid-cli (via npx) using an installed
# Chrome/Chromium when one is found. SVG renders through rsvg-convert, falling
# back to ImageMagick.

set -euo pipefail

MERMAID_CLI="@mermaid-js/mermaid-cli@11.4.2"
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
VIZ_DIR="$ROOT/viz"

usage() {
  sed -n '7,9p' "$0" | sed 's/^# \{0,1\}//' >&2
  exit 2
}

[[ $# -ge 2 && $# -le 3 ]] || usage
kind="$1"
src="$2"
slug="${3:-}"
[[ -f "$src" ]] || { echo "source not found: $src" >&2; exit 1; }
if [[ -n "$slug" && ! "$slug" =~ ^[a-z0-9][a-z0-9-]*$ ]]; then
  echo "slug must be short-kebab-case: $slug" >&2
  exit 2
fi

preview="${src%.*}.png"

find_chrome() {
  local c
  for c in google-chrome-stable google-chrome chromium chromium-browser; do
    command -v "$c" && return 0
  done
  for c in "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" \
           "/Applications/Chromium.app/Contents/MacOS/Chromium"; do
    [[ -x "$c" ]] && { echo "$c"; return 0; }
  done
  return 1
}

render_mermaid() {
  local cfg chrome
  cfg="$(mktemp --suffix=.json 2>/dev/null || mktemp)"
  trap 'rm -f "$cfg"' RETURN
  if chrome="$(find_chrome)"; then
    printf '{"executablePath":"%s","args":["--no-sandbox"]}\n' "$chrome" >"$cfg"
    export PUPPETEER_SKIP_DOWNLOAD=1
  else
    printf '{"args":["--no-sandbox"]}\n' >"$cfg"
  fi
  npx -y "$MERMAID_CLI" -q -i "$src" -o "$preview" -p "$cfg" -s 2 -b white
}

render_svg() {
  # -z 2 doubles the intrinsic size for crispness.
  if command -v rsvg-convert >/dev/null; then
    rsvg-convert -z 2 -b white "$src" -o "$preview" && return 0
  fi
  if command -v magick >/dev/null; then
    magick -density 192 -background white "$src" "$preview" && return 0
  fi
  echo "SVG render failed (tried rsvg-convert, then magick)" >&2
  return 1
}

case "$kind" in
  mermaid) render_mermaid ;;
  svg) render_svg ;;
  *) usage ;;
esac

[[ -f "$preview" ]] || { echo "render produced no image" >&2; exit 1; }

if [[ -z "$slug" ]]; then
  echo "preview: $preview"
  exit 0
fi

mkdir -p "$VIZ_DIR"
filename="viz-$slug-$(date +%Y%m%d-%H%M%S).png"
cp "$preview" "$VIZ_DIR/$filename"
echo "filename: $filename"
echo "path: $VIZ_DIR/$filename"
