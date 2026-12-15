#!/bin/sh
set -eu
cd "$(dirname "$0")/../.."
: "${PUBLIC_ORIGIN:?Set the HTTPS origin without a path}"
: "${BASE_PATH?Set the mount path, or an empty string for a dedicated host}"
export INDEXING_ENABLED="${INDEXING_ENABLED:-false}"
node --input-type=module <<'JS'
const {PUBLIC_ORIGIN: site,BASE_PATH: path,INDEXING_ENABLED: indexing}=process.env;
if(new URL(site).origin !== site || !site.startsWith('https://'))throw Error('Use https://host without a trailing slash');
if(!/^(?:\/[a-zA-Z0-9_-]+)*$/.test(path))throw Error('Invalid mount path');
if(!['true','false'].includes(indexing))throw Error('Check INDEXING_ENABLED');
JS
# Keep the normal test suite independent of the production mount and indexing.
( unset BASE_PATH PUBLIC_ORIGIN INDEXING_ENABLED PAGES_BUILD VERCEL_PROJECT_PRODUCTION_URL; npm run check )
export PAGES_BUILD=true
npm run build
node --test test/pages.test.mjs
