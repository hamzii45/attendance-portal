#!/usr/bin/env bash
set -euo pipefail
ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
OUT_FILE="${1:-$ROOT_DIR/app.tgz}"
tar -czf "$OUT_FILE" -C "$ROOT_DIR" --exclude=".git" --exclude=".github" --exclude="scripts" --exclude="app.tgz" .
echo "Packaged $OUT_FILE"
