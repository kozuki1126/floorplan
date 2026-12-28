#!/usr/bin/env python3
"""YORU fresh private fictional ceiling design: retain every existing real asset/fixture/unplaced gap."""
import pathlib,json,hashlib,re,sys
P=pathlib.Path
SRC=P('/workspace/scratch/ccdb7c42ce26/floorplan-recovered-repo/evidence/fictional-store-audit-20261227/ramen.floorplan.json')
ROOT=P('/tmp/offline-cg-source-package-combined-storage-1255-phase2')
SOURCE_SHA='c40c6c344e23c54cff0207fbbe0b6d6fed4999a246d0d909848c86a699f62ad8'
CEILING={'id':'ceiling-fictional-ramen-yoru-main-reference-v1','name':'主天井（架空意匠参考・FL2740）','levelId':'level_ground','x':0,'y':0,'width':8,'depth':11.5,'elevation':2.74,'thickness':0.06,'materialId':'mat_ceiling_white','locked':False}
sha=lambda b:hashlib.sha256(b).hexdigest()
def make():
 a=SRC.read_bytes();assert sha(a)==SOURCE_SHA
 doc=json.loads(a);assert doc['project']['id']=='business-sample-fictional-ramen-yoru'and [doc['project'][k]for k in ('frontage','depth','ceilingHeight')]==[8,11.5,2.8]
 assert len(doc['fixtures'])==len(doc['fixtureTypes'])==24 and len(doc['assets'])==12 and len(doc['walls'])==1 and len(doc['openings'])==3 and not doc['ceilings']
 assert len(doc['project']['planningReference']['gaps'])==5 and all(g['state']=='unplaced-reference'for g in doc['project']['planningReference']['gaps'])
 assert not doc['viewSettings']['layers']['ceilings'] and any(m['id']=='mat_ceiling_white'for m in doc['materials'])
 # Only actual document fields (escaped baselineLayoutKey intentionally unchanged).
 before=b'"ceilings":[]';after=('"ceilings":'+json.dumps([CEILING],ensure_ascii=False,separators=(',',':'))).encode()
 assert a.count(before)==1 and a.count(b'"ceilings":false')==1
 b=a.replace(before,after).replace(b'"ceilings":false',b'"ceilings":true');v=json.loads(b)
 assert v['ceilings']==[CEILING]and v['viewSettings']['layers']['ceilings'] is True
 assert b.replace(after,before).replace(b'"ceilings":true',b'"ceilings":false')==a
 v['ceilings']=[];v['viewSettings']['layers']['ceilings']=False;assert v==doc
 builtin=(ROOT/'src/lib/builtinAssets.ts').read_text();reg=(ROOT/'src/lib/verifiedImportRegistry.ts').read_text();assets=[]
 for x in doc['assets']:
  m=re.fullmatch(r'(.+)-(\d+\.\d+\.\d+)-near-([0-9a-f]{12})',x['storageKey'].removeprefix('builtin:'));assert m
  stem,rev,short=m.groups();f=ROOT/'src/assets/builtin'/f'{stem}-v{rev}-near.glb';bb=f.read_bytes();h=sha(bb)
  assert len(bb)==x['byteLength'] and h.startswith(short)and f.name in builtin and h in reg
  assets.append({'id':x['id'],'sha':h,'size':len(bb),'relativePath':str(f.relative_to(ROOT))})
 types={x['id']:x for x in doc['fixtureTypes']};am={x['id']:x for x in assets}
 fixtures=[{'id':f['id'],'assetId':types[f['fixtureTypeId']]['assetModelId'],'assetSha':am[types[f['fixtureTypeId']]['assetModelId']]['sha'],'levelId':f['levelId']}for f in sorted(doc['fixtures'],key=lambda x:x['id'])]
 ret={'terminal':'YORU_PRIVATE_CEILING_AND_EXISTING_ASSET_SOURCE_ONLY','sourceInventory':{'files':1255,'sha256':'f128aef2c3f0b6df2e03bab15e7899454b630177875e9ac5304a76b509d0d1eb'},'originalSha256':sha(a),'candidateSha256':sha(b),'candidateBytes':len(b),'ceiling':CEILING,'ceilingNominalAreaM2':92,'onlyCeilingAndVisibilityChanged':True,'originalBytesExactAfterReversal':True,'fixtures':fixtures,'assets':sorted(assets,key=lambda x:x['id']),'fixtureCount':24,'assetCount':12,'unplacedGapCount':5,'noOperationOrInstallationClaim':True,'notes':['Authored fictional ceiling only; existing ceiling material cost rules may affect design estimate, no new unit price or purchase.','No fabricated service counter or hood; gaps and original planningReference retained.','Current actual Native/CAD/GLB/CG/visual remain pending.']}
 return b,ret
if __name__=='__main__':
 b,r=make()
 if len(sys.argv)==1:print(json.dumps({'candidate':b.decode(),'receipt':r},ensure_ascii=False))
 else:
  dest,rec=map(P,sys.argv[1:]);assert not dest.exists()and not rec.exists()
  with dest.open('xb')as f:f.write(b)
  with rec.open('x')as f:json.dump(r,f,ensure_ascii=False,indent=2);f.write('\n')
  print(r['terminal'])
