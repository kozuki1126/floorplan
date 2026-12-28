#!/usr/bin/env bash
# Actual Vite config loader only; not a build/browser. Run in exact private stage.
set -euo pipefail
cd /tmp/w5-default-off-1303-private-stage
# fresh process per case, never rely on .env or cached module
probe(){ local w="$1" a="$2" b="$3" expected="$4" aliases="$5"
 VITE_WALKTHROUGH_PACKAGE_V4_PRIVATE="$w" VITE_FLOOR_POINT_PLACEMENT_PILOT="$a" VITE_FICTIONAL_PROJECT_CATALOG_CANDIDATE="$b" EXPECTED_W5="$expected" EXPECTED_ALIASES="$aliases" node --input-type=module <<'JS'
import {loadConfigFromFile} from 'vite';
const expected=process.env.EXPECTED_W5;
let c;try{c=await loadConfigFromFile({command:'build',mode:'production'},'vite.config.ts');}catch(e){if(expected==='reject'&&String(e).includes('Private W5 package cannot be combined')){console.log(JSON.stringify({terminal:'PASS_CONFLICT_REJECTED_BEFORE_BUILD',w5:process.env.VITE_WALKTHROUGH_PACKAGE_V4_PRIVATE,point:process.env.VITE_FLOOR_POINT_PLACEMENT_PILOT,catalog:process.env.VITE_FICTIONAL_PROJECT_CATALOG_CANDIDATE}));process.exit(0)}throw e;}
if(expected==='reject'||!c||c.config.define?.__FLOORPLAN_PRIVATE_W5_V4__!==expected||(c.config.resolve?.alias?.length??0)!==Number(process.env.EXPECTED_ALIASES))throw Error('wrong private gate or existing alias resolution');
console.log(JSON.stringify({terminal:'PASS_CONFIG_ONLY',privateW5:c.config.define.__FLOORPLAN_PRIVATE_W5_V4__,aliases:c.config.resolve?.alias?.length??0}));
JS
}
probe '' '' '' false 0
probe true '' '' false 0
probe 1 '' '' true 0
probe 1 1 0 reject 0
probe 1 0 1 reject 0
probe 1 1 1 reject 0
probe 0 1 1 false 2
