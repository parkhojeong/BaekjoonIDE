#!/bin/sh
# Builds the zip to upload to the Chrome Web Store: only what the extension runs
# (no tests, docs or development files).
#   sh scripts/package.sh   ->   dist/baekjoonide-<version>.zip
set -eu
cd "$(dirname "$0")/.."
version=$(sed -n 's/.*"version": *"\([^"]*\)".*/\1/p' manifest.json | head -1)
out="dist/baekjoonide-$version.zip"
mkdir -p dist
rm -f "$out"
zip -r -q -X "$out" manifest.json LICENSE NOTICE THIRD_PARTY_NOTICES.md licenses src third_party icons \
  -x '*.DS_Store' -x 'icons/icon.svg' -x 'third_party/teavm/patch-sdk.py' -x 'third_party/clang/README-yowasp.md'
echo "$out ($(du -h "$out" | cut -f1))"
