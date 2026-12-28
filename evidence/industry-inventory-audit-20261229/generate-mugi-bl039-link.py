import json,hashlib
from pathlib import Path
R=Path('floorplan-recovered-repo')
A=R/'evidence/MUGI-xfx-reference-prereg/bakery-D-xfx-OFF-reference.floorplan.json'
Q=R/'evidence/aaa-20261223-2020/scale-near/scene.json'
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
assert sha(A)=='1d57f37ae36c3cf6a0f8a26932e0cef24deb93e8782f796ce6f1c6e45050f858'
a=json.loads(A.read_bytes());q=json.loads(Q.read_bytes())
host=next(f for f in a['fixtures'] if f['id']=='fixture-fictional-bakery-mugi-20261227-prep-large')
assert (host['x'],host['y'],host['width'],host['depth'],host['height'],host['rotation'],host['assetPresetId'],host['placementMode'])==(1.65,3.65,1.8,.6,.85,180,'tanico-tre-wt180nb','floor')
f=next(f.copy() for f in q['fixtures'] if f['assetPresetId']=='yamato-uds211w10-min168')
t=next(t.copy() for t in q['fixtureTypes'] if t['id']==f['fixtureTypeId'])
asset=next(v.copy() for v in q['assets'] if v['id']==t['assetModelId'])
assert asset['id']=='builtin-yamato-uds211w10-min168-0.1.2-near-7327b6714950'
assert sha(R/'src/assets/builtin/yamato-uds211w10-min168-v0.1.2-near.glb')=='7327b6714950bd1367b15df35515a2dd875ae757ec32f4a800c2344d7fc8e924'
assert (f['width'],f['depth'],f['height'],f['placementMode'])==(.248,.27,.168,'surface')
fid='fixture-fictional-bakery-mugi-BL039-scale-authored-reference-v1'
tid='type-'+fid
f.update(id=fid,fixtureTypeId=tid,supportFixtureId=host['id'],x=2.426,y=3.815,rotation=180,sourceUrl='https://www.yamato-scale.co.jp/products/50064/')
t['id']=tid
assert not any(x['id']==fid for x in a['fixtures']) and not any(x['id']==tid for x in a['fixtureTypes']) and not any(x['id']==asset['id'] for x in a['assets'])
assert not any(x.get('supportFixtureId')==host['id'] for x in a['fixtures'])
assert (round((f['x']-host['x'])*1000),round((host['x']+host['width']-f['x']-f['width'])*1000),round((f['y']-host['y'])*1000),round((host['y']+host['depth']-f['y']-f['depth'])*1000))==(776,776,165,165)
a['fixtures'].append(f);a['fixtureTypes'].append(t);a['assets'].append(asset)
# Source native remains immutable. App project notes deliberately unchanged: not a claim of requirement fulfillment.
import sys
sys.stdout.write(json.dumps(a,ensure_ascii=False,separators=(',',':')))
