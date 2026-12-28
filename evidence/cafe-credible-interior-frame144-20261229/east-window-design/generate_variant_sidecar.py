#!/usr/bin/env python3
"""Create separately named camera-source relink for fictional east-court V1; stdout only."""
import hashlib,json,pathlib,sys,copy
def sha(b):return hashlib.sha256(b).hexdigest()
def read(p,h):
 b=pathlib.Path(p).read_bytes();assert sha(b)==h;return json.loads(b)
old=read('/tmp/cafe-xfx3-cinematography-v3/cinematic-11s-xfx3-off-v3.floorplan-walkthrough.json','1c325791f08d82dbeec158993df0aa45e2cbec2a6859853bc0cd8cc4e04f2795')
cad=read('/tmp/cafe-east-court-native-proof-v1/receipt.json','059be80f6eb339a18da1247f2237d70b145371bc338d4d04b36b6c1ab9273460')
canonical=read('/tmp/cafe-east-court-native-proof-v1/canonical-native.json','b480b2f91876006363c8f63d7dba8a4609c5b667fcc5d5ad8ba26cd94f66da3a')
assert cad['terminal']=='EAST_COURT_NATIVE_PARSE_CAD_FACADE_PASS_ONLY'and canonical['project']['id']=='fictional-cafe-morning-light-east-court-v1'
assert old['source']['sha256']=='34112629de16ea6b2b13cc4579c015299db88a5d322f2cb176e4c9645399cb61'
n=copy.deepcopy(old);n['id']='cafe-east-court-v1-cinematic-11s-reference';n['title']='架空朝灯珈琲 東面固定窓・外庭 11秒 検証前カメラ参考';n['source']={'projectId':'fictional-cafe-morning-light-east-court-v1','documentVersion':4,'profile':old['source']['profile'],'sha256':cad['canonicalSha']}
assert n['shots']==old['shots'] and n['frameRate']==24 and sum(s['durationSeconds']for s in n['shots'])==11
assert n['shots'][1]['transition']['kind']=='hard-cut'and n['shots'][1]['transition']['openingId']=='opening-fictional-cafe-morning-light-entry' and n['shots'][2]['transition']['kind']=='hard-cut'
print(json.dumps(n,ensure_ascii=False,indent=2))
