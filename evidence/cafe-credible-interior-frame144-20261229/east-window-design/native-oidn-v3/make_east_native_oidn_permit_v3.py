#!/usr/bin/env python3
"""Generate explicit operator permit stdout for exact current East B noise-only OIDN frame trial only."""
import hashlib,json,sys
from pathlib import Path
def sha(b):return hashlib.sha256(b).hexdigest()
def read(p,h):
 b=Path(p).read_bytes();assert sha(b)==h,p;return json.loads(b)
ROUTE='8c127fc6986f62f135b8986b044ead7320ef26b4c5c2b239c3311976a8559d05'
ANCHOR='f24281933b0e34011be9e88fd9eba1f74fb3c834babc3edf6e7a214ae09cb2d1'
DRIVER='663e17f34438409d46aa0d7dba7d9cfee9f1c4692fc412206144a9c904f8c903'
assert sha(Path('/tmp/render_east_court_native_oidn_v3.py').read_bytes())==DRIVER
r=read('/tmp/east-court-combined-preflight-v2.json',ROUTE);a=read('/tmp/east-court-light-anchors-v1.json',ANCHOR)
assert r['terminal']=='EAST_COURT_COMBINED_ROUTE_AND_STRAIGHT_OPTICS_PREFLIGHT_V2_ONLY'and all(r['gates'].values())and r['privatePanePrecisionA1FullFingerprintExact']
assert a['terminal']=='EAST_COURT_CURRENT_14_LIGHT_ANCHORS_PASS_ONLY'and a['sideAnchorsAllPass']and a['nonSideAnchorsAllPass']and a['A1Exact']
prior=read('/tmp/east-court-context-stills-v1/receipt.json','7d9b65c29ac143deed1c65dc4300bfcb4d18aacda3455a5d9147f10ae58ce143')
assert prior['sourceContextControlExact'] and prior['A0A1DecodedRgbExact'] and prior['localBothRolesScreeningPass']
assert sha(Path('/tmp/east-court-context-stills-v1/B-new-court.png').read_bytes())=='e6a6064eb10567180387981422d863ea80e7e1d4be3e305db7a819ba3b1f9784'
profile={'frameIndex':144,'width':640,'height':360,'samples':32,'threads':1,'device':'CPU','seed':17,'denoise':'compositor OIDN genuine Cycles Normal+Albedo','persistentData':False,'arms':['A0-raw','B-denoised','A1-raw','R-raw128'],'referenceSamples':128,'referenceSeed':37,'fixed14ReferenceLights':True,'context':'East current B'}
print(json.dumps({'schema':'east-court-native-oidn-cpu1-permit-v1','action':'render-native-oidn-A0-B-A1-R128-fixed-frame144','priorEastContextReceiptSHA256':'7d9b65c29ac143deed1c65dc4300bfcb4d18aacda3455a5d9147f10ae58ce143','priorEastBPNGSHA256':'e6a6064eb10567180387981422d863ea80e7e1d4be3e305db7a819ba3b1f9784','rendererDriverSha256':DRIVER,'combinedPreflightSHA256':ROUTE,'current14AnchorReceiptSHA256':ANCHOR,'anchorMethodSHA256':'65832538d64e3474906edf1dc831fbc6867c4ea9feaaf21b6dd70d5b895bcb35','blenderBinarySHA256':'0dfe9af0f3e67643ecf15327fa5e14e7315f61d1a81afdcafe76a71b1918e2b4','profile':profile},sort_keys=True,indent=2))
