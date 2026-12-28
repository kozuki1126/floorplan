#!/usr/bin/env python3
"""Generate explicit operator permit stdout for exact 14-light context-only frame trial only."""
import hashlib,json,sys
from pathlib import Path
def sha(b):return hashlib.sha256(b).hexdigest()
def read(p,h):
 b=Path(p).read_bytes();assert sha(b)==h,p;return json.loads(b)
ROUTE='8c127fc6986f62f135b8986b044ead7320ef26b4c5c2b239c3311976a8559d05'
ANCHOR='f24281933b0e34011be9e88fd9eba1f74fb3c834babc3edf6e7a214ae09cb2d1'
DRIVER='57c659121fbcda0d15c15a21e803472807c5dca0cfcc74d6d2fd7f9365dbc99b'
assert sha(Path('/tmp/render_east_court_context_stills.py').read_bytes())==DRIVER
r=read('/tmp/east-court-combined-preflight-v2.json',ROUTE);a=read('/tmp/east-court-light-anchors-v1.json',ANCHOR)
assert r['terminal']=='EAST_COURT_COMBINED_ROUTE_AND_STRAIGHT_OPTICS_PREFLIGHT_V2_ONLY'and all(r['gates'].values())and r['privatePanePrecisionA1FullFingerprintExact']
assert a['terminal']=='EAST_COURT_CURRENT_14_LIGHT_ANCHORS_PASS_ONLY'and a['sideAnchorsAllPass']and a['nonSideAnchorsAllPass']and a['A1Exact']
profile={'frameIndex':144,'width':640,'height':360,'samples':32,'threads':1,'device':'CPU','seed':17,'denoise':False,'persistentData':False,'arms':['A0-prior-site','B-new-court','A1-prior-site'],'fixed14ReferenceLights':True}
print(json.dumps({'schema':'east-court-context-only-still-cpu1-permit-v1','action':'render-context-only-A0-B-A1-fixed-frame144','rendererDriverSha256':DRIVER,'combinedPreflightSHA256':ROUTE,'current14AnchorReceiptSHA256':ANCHOR,'anchorMethodSHA256':'65832538d64e3474906edf1dc831fbc6867c4ea9feaaf21b6dd70d5b895bcb35','blenderBinarySHA256':'0dfe9af0f3e67643ecf15327fa5e14e7315f61d1a81afdcafe76a71b1918e2b4','profile':profile},sort_keys=True,indent=2))
