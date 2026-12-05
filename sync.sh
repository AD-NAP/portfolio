#!/usr/bin/env sh
# Copy the prototype from the vault into site/ (only the files the page loads), then commit and push to publish.
set -e
S="$(dirname "$0")/../../vault/ideas/portfolio-hero"
D="$(dirname "$0")/site"
cp "$S/hero-concepts.html" "$D/hero-concepts.html"
cp "$S/kurz-about.js" "$S/kurz-kit.js" "$S/kurz-stars.js" "$D/"
cp "$S/vendor/three.module.js" "$S/vendor/three.core.js" "$S/vendor/three-LICENSE" "$D/vendor/"
cp "$S/img/eye.png" "$S/img/zeus.webp" "$S/img/thinker.webp" "$D/img/"
echo "synced"
