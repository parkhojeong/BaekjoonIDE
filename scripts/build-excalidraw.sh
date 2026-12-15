#!/bin/sh
# Builds third_party/excalidraw/ (the Notes tab's sketch pad) from npm: Excalidraw and React
# bundled into ES modules an extension page can load, its stylesheet and fonts, and the
# license texts of everything bundled (licenses/Excalidraw-bundle.txt, licenses/Excalidraw-fonts.txt).
#
#   sh scripts/build-excalidraw.sh
#
# Needs Node and network access to npm. Left out: Mermaid import (a stub; it would add
# megabytes) and the Xiaolai font (12 MB of Chinese handwriting; Korean text falls back to a
# system font either way).
set -eu
cd "$(dirname "$0")/.."
ROOT=$(pwd)
EXCALIDRAW=0.18.1
REACT=18.3.1
ESBUILD=0.28.2
FONTSOURCE=5.3.1

work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
cd "$work"
npm init -y >/dev/null
npm install --silent --no-audit --no-fund "@excalidraw/excalidraw@$EXCALIDRAW" "react@$REACT" "react-dom@$REACT" \
  "esbuild@$ESBUILD" "@fontsource/nunito@$FONTSOURCE"

cat > entry.js <<'EOF'
export { Excalidraw, MainMenu } from '@excalidraw/excalidraw';
export { createElement, useState, useEffect, useRef } from 'react';
export { createRoot } from 'react-dom/client';
EOF
echo "export const parseMermaidToExcalidraw = () => { throw new Error('Mermaid is not included'); };" > mermaid-stub.js

out="$ROOT/third_party/excalidraw"
rm -rf "$out"
npx esbuild entry.js --bundle --format=esm --splitting --minify --target=chrome120 \
  --outdir="$out" --entry-names=excalidraw '--chunk-names=chunks/[name]-[hash]' \
  --define:process.env.NODE_ENV='"production"' --alias:@excalidraw/mermaid-to-excalidraw=./mermaid-stub.js \
  --legal-comments=none --metafile=meta.json --log-level=warning

# Excalidraw adds a CDN (esm.sh) after EXCALIDRAW_ASSET_PATH as a place to get its fonts
# from; point that at the extension's own copy too, so nothing is asked of the network.
node - "$out" <<'EOF2'
const fs = require('fs');
const dir = `${process.argv[2]}/chunks`;
const cdn = /`https:\/\/esm\.sh\/[^;]*?\/dist\/prod\/`/g;
let found = 0;
for (const name of fs.readdirSync(dir)) {
  const file = `${dir}/${name}`;
  const code = fs.readFileSync(file, 'utf8');
  const patched = code.replace(cdn, () => { found++; return 'globalThis.EXCALIDRAW_ASSET_PATH'; });
  if (patched !== code) fs.writeFileSync(file, patched);
}
if (found !== 1) throw new Error(`expected one CDN fallback in the bundle, found ${found}`);
EOF2

dist=node_modules/@excalidraw/excalidraw/dist/prod
cp "$dist/index.css" "$out/excalidraw.css"
mkdir -p "$out/fonts"
for font in "$dist"/fonts/*; do
  [ "$(basename "$font")" = Xiaolai ] || cp -R "$font" "$out/fonts/"
done

# Licenses of the bundled packages, as found in meta.json.
node - "$ROOT/licenses/Excalidraw-bundle.txt" <<'EOF'
const fs = require('fs');
const meta = require('./meta.json');
const mit = (holder) => `MIT License

Copyright (c) ${holder}

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
`;
// Packages published without a license file: their license is MIT (package.json); the
// holder is the one in the project's repository.
const missing = { '@excalidraw/excalidraw': '2020 Excalidraw', '@radix-ui/': '2022 WorkOS' };
const names = new Set();
for (const file of Object.keys(meta.inputs)) {
  const m = file.match(/node_modules\/((?:@[^/]+\/)?[^/]+)/);
  if (m) names.add(m[1]);
}
let text = 'Third-party software bundled in third_party/excalidraw/ (built by scripts/build-excalidraw.sh)\n';
for (const name of [...names].sort()) {
  const dir = `node_modules/${name}`;
  const pkg = require(`./${dir}/package.json`);
  const file = fs.readdirSync(dir).find((f) => /^(licen[cs]e|copying)/i.test(f));
  let body;
  if (file) body = fs.readFileSync(`${dir}/${file}`, 'utf8');
  else {
    const holder = Object.entries(missing).find(([prefix]) => name.startsWith(prefix))?.[1];
    if (!holder || pkg.license !== 'MIT') throw new Error(`no license text for ${name}`);
    body = mit(holder);
  }
  text += `\n${'='.repeat(78)}\n${name} ${pkg.version} (${pkg.license ?? 'MIT'})\n${'='.repeat(78)}\n\n${body.trim()}\n`;
}
fs.writeFileSync(process.argv[2], text);
EOF

# The fonts: SIL Open Font License 1.1 (the text taken from a font package), except Comic
# Shanns (MIT).
{
  cat <<'EOF'
Fonts bundled in third_party/excalidraw/fonts/ (shipped with @excalidraw/excalidraw)

- Excalifont, Virgil: Copyright (c) Excalidraw, SIL Open Font License 1.1
  https://github.com/excalidraw/excalidraw
- Assistant: Copyright The Assistant Project Authors, SIL Open Font License 1.1
  https://github.com/hafontia/Assistant
- Nunito: Copyright 2014 The Nunito Project Authors, SIL Open Font License 1.1
  https://github.com/googlefonts/nunito
- Lilita One: Copyright (c) 2011 Juan Montoreano, SIL Open Font License 1.1
  https://github.com/google/fonts/tree/main/ofl/lilitaone
- Cascadia Code: Copyright (c) Microsoft Corporation, SIL Open Font License 1.1
  https://github.com/microsoft/cascadia-code
- Liberation Sans: Copyright (c) Red Hat, Inc., SIL Open Font License 1.1
  https://github.com/liberationfonts/liberation-fonts
- Comic Shanns: Copyright (c) Shannon Miwa, MIT License
  https://github.com/shannpersand/comic-shanns

EOF
  sed -n '/^-*$/,$p' node_modules/@fontsource/nunito/LICENSE | sed '1,/SIL OPEN FONT LICENSE/{/SIL OPEN FONT LICENSE/!d;}'
} > "$ROOT/licenses/Excalidraw-fonts.txt"

echo "third_party/excalidraw: $(du -sh "$out" | cut -f1)"
