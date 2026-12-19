#!/bin/sh
# Assemble a local web root (backend + legacy web client + assets) for tests and local runs.
# Usage: scripts/make-docroot.sh && php -S 127.0.0.1:8140 -t build/www
set -e
cd "$(dirname "$0")/.."
rm -rf build/www && mkdir -p build/www
cp -r backend/. build/www/
cp -r legacy-web/. build/www/
cp -r assets build/www/assets
echo "ready: build/www"
