#!/usr/bin/env python3
"""Generate explicit operator permit stdout for exact current East B noise-only OIDN frame trial only."""
import hashlib,json,sys
from pathlib import Path
def sha(b):return hashlib.sha256(b).hexdigest()
def read(p,h):
 b=Path(p).read_bytes();assert sha(b)==h,p;return json.loads(b)
ROUTE='8c127fc6986f62f135b8986b044ead7320ef26b4c5c2b239c3311976a8559d05'
ANCHOR='f24281933b0e34011be9e88fd9eba1f74fb3c834babc3edf6e7a214ae09cb2d1'
DRIVER='f76ab7258d46a6fec0c5de0c3e31ed0de93309b01dd0359f03b03ba9dfe63369'
assert sha(Path('/tmp/render_east_court_linear_guides_v1.py').read_bytes())==DRIVER
r=read('/tmp/east-court-combined-preflight-v2.json',ROUTE);a=read('/tmp/east-court-light-anchors-v1.json',ANCHOR)
assert r['terminal']=='EAST_COURT_COMBINED_ROUTE_AND_STRAIGHT_OPTICS_PREFLIGHT_V2_ONLY'and all(r['gates'].values())and r['privatePanePrecisionA1FullFingerprintExact']
assert a['terminal']=='EAST_COURT_CURRENT_14_LIGHT_ANCHORS_PASS_ONLY'and a['sideAnchorsAllPass']and a['nonSideAnchorsAllPass']and a['A1Exact']
prior=read('/tmp/east-court-context-stills-v1/receipt.json','7d9b65c29ac143deed1c65dc4300bfcb4d18aacda3455a5d9147f10ae58ce143')
assert prior['sourceContextControlExact'] and prior['A0A1DecodedRgbExact'] and prior['localBothRolesScreeningPass']
assert sha(Path('/tmp/east-court-context-stills-v1/B-new-court.png').read_bytes())=='e6a6064eb10567180387981422d863ea80e7e1d4be3e305db7a819ba3b1f9784'
profile={'frameIndex':144,'width':640,'height':360,'samples':32,'threads':1,'device':'CPU','seed':17,'denoise':False,'capture':'true linear Combined RGB + genuine Cycles Normal XYZ/Albedo RGB','persistentData':False,'arms':['A0-raw','A1-raw','R-raw128'],'referenceSamples':128,'referenceSeed':37,'fixed14ReferenceLights':True,'context':'East current B'}
print(json.dumps({'schema':'east-court-linear-guide-capture-cpu1-permit-v1','action':'capture-linear-combined-guides-A0-A1-R128-fixed-frame144','priorV3ReceiptSHA256':'30e0960903c98f91bce41f9433e2229f2eb195dc9a6af6f1db18d8d6aba43e5d','priorEastContextReceiptSHA256':'7d9b65c29ac143deed1c65dc4300bfcb4d18aacda3455a5d9147f10ae58ce143','priorEastBPNGSHA256':'e6a6064eb10567180387981422d863ea80e7e1d4be3e305db7a819ba3b1f9784','rendererDriverSha256':DRIVER,'combinedPreflightSHA256':ROUTE,'current14AnchorReceiptSHA256':ANCHOR,'anchorMethodSHA256':'65832538d64e3474906edf1dc831fbc6867c4ea9feaaf21b6dd70d5b895bcb35','blenderBinarySHA256':'0dfe9af0f3e67643ecf15327fa5e14e7315f61d1a81afdcafe76a71b1918e2b4','profile':profile},sort_keys=True,indent=2))
