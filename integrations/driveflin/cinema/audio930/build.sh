#!/bin/sh
set -eu
cd "$(dirname "$0")"
npm ci --ignore-scripts
npx --yes esbuild@0.25.12 entry.js --format=esm --bundle --minify --outfile=bundle.js
gzip -n -9 -c bundle.js | base64 -w0 > bundle.gz.b64
rm bundle.js
