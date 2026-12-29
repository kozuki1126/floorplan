# Combined V2 representative still independent audit; read-only.
import json,hashlib,pathlib
from PIL import Image
import numpy as np
from numpy.lib.stride_tricks import sliding_window_view
P=pathlib.Path('/tmp/atelier-combined-left1-qt300-v2-preview-actual')
H=lambda b:hashlib.sha256(b).hexdigest()
receipt=(P/'receipt.json').read_bytes();j=json.loads(receipt)
out={'terminal':'PROVISIONAL_INCOMPLETE' if not j['terminal'].startswith('CAPTURED') else 'MEASURED_THREE_COMBINED_STILLS_PENDING_VISUAL_REVIEW','sourceTerminal':j['terminal'],'receiptSHA256':H(receipt),'frames':[],'ownerMasks':[],'qualityAdmission':False,'videoAdmission':False,'method':'Independent RGB8 bytes and source owner NPZ counts. Single-image luma median filter residual descriptive only, not Monte Carlo noise variance or proof of quality.'}
if 'preflight'not in j:
 out['terminal']='HOLD_OR_PREPREFLIGHT_PENDING';out['failure']=j.get('failure');print(json.dumps(out,indent=2));raise SystemExit(0)
p=j['preflight']
def gitread(q,sha):
 b=pathlib.Path(q).read_bytes();assert hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()==sha;return json.loads(b)
combo=gitread('/tmp/atelier-combined-left1-qt300-v1/actual.json','58e3b25f29944b488b6dd578a330ef17d99e30e6')
v6=gitread('/tmp/atelier-facility-entry-checkout-v6/actual.json','f252b26804131b9bd30b03c065dd97280e6a78b1')
v4=gitread('/tmp/atelier-facility-interior-route-v4b/actual.json','3afddc82ca5a86aa9c7a973c311c15b3882c9f2d')
cr={x['id']:x for x in combo['views']+combo['route']};countsRay=0;diffs=[]
for g in p['gridProof']:
 ident=g['id'];s=cr[ident];delta={x['index']:x for x in s['changes']}
 assert len(g['rays'])==s['count']
 for i,r in enumerate(g['rays']):
  a,b=r['a'],r['b'];assert a and b
  if i in delta:
   w=delta[i];assert a['owner']==w['before']['role'] and b['owner']==w['after']['role'];diffs.extend([abs(a['distanceM']-w['before']['distance']),abs(b['distanceM']-w['after']['distance'])])
  else:
   assert a['owner']==b['owner'];diffs.append(abs(a['distanceM']-b['distanceM']))
  countsRay+=1
assert countsRay==2880 and max(diffs)<=2e-5
pd=[]
for path in p['pathProof']:
 s=next(x for x in combo['paths']if x['name']==path['name']);assert len(s['samples'])==len(path['positions'])
 for a,b in zip(path['positions'],s['samples']):
  assert a['point']==b['point'] and a['minBodyNearest']>=.34998 and a['floor']['owner']==b['down']['role'] and a['above']['owner']==b['up']['role']
  pd.extend([abs(a['floor']['distanceM']-b['down']['distance']),abs(a['above']['distanceM']-b['up']['distance'])])
assert len(pd)==206 and max(pd)<=2e-5
assert p['triangles']==64516 and abs(p['positiveSeparationM']-combo['positiveAABBSeparationM'])<=2e-5
out['sourceCross']={'gridRayCount':countsRay,'maxOwnerDistanceErrorM':max(diffs),'pathPositions':sum(len(r['positions'])for r in p['pathProof']),'maxPathDistanceErrorM':max(pd),'triangles':p['triangles'],'positiveAABBSeparateM':p['positiveSeparationM'],'left1Fingerprint':p['left1Fingerprint'],'combinedFingerprint':p['combinedFingerprint']}
def erode(m):
 a=np.pad(m,2,constant_values=False);return np.logical_and.reduce([a[y:y+360,x:x+640]for y in range(5)for x in range(5)])
def descr(v):return {'n':int(v.size),'median':float(np.median(v)),'mean':float(np.mean(v)),'p90':float(np.quantile(v,.9))}
roles=None;maps={};rackids={'fx-atelier-left1','fx-atelier-left2','fx-atelier-left3','fx-atelier-right1','fx-atelier-right2'}
for shot in p['shots']:
 key=shot['key'];file=P/(key+'-owners.npz');mb=file.read_bytes();assert H(mb)==shot['maskSHA']
 with np.load(file,allow_pickle=False)as z:A=z['A'];B=z['B'];rr=z['roles'].tolist()
 if roles is None:roles=rr
 assert rr==roles and A.shape==B.shape==(360,640)and A.dtype==B.dtype==np.uint16
 a={k:int((A==i+1).sum())for i,k in enumerate(roles)};b={k:int((B==i+1).sum())for i,k in enumerate(roles)}
 assert a==shot['Aroles'] and b==shot['Broles'] and sum(a.values())+int((A==0).sum())==230400 and sum(b.values())+int((B==0).sum())==230400
 diff=A!=B;target=np.isin(B,[i+1 for i,k in enumerate(roles)if k.startswith(('CG_ONLY_QT300::','CG_ONLY_ATELIER_LEFT1_GARMENT_'))]);assert np.array_equal(diff,target)and int(diff.sum())==shot['changedPixels']
 groups={'floor':b.get('Shell_Floor',0),'wall':sum(v for k,v in b.items()if k.startswith('wall-atelier-')),'oldCloth':sum(v for k,v in b.items()if k.startswith('CG_ONLY_ATELIER_GARMENT_')and k.endswith('_cloth')),'newCloth':sum(v for k,v in b.items()if k.startswith('CG_ONLY_ATELIER_LEFT1_GARMENT_')and k.endswith('_cloth')),'rack':sum(v for k,v in b.items()if k in rackids),'checkout':b.get('fx-atelier-checkout',0),'qt':sum(v for k,v in b.items()if k.startswith('CG_ONLY_QT300::')),'screen':b.get('CG_ONLY_QT300::Inactive touch screen surface',0),'outerGlass':b.get('opening-atelier-left-glass',0)+b.get('opening-atelier-right-glass',0),'unknown':int((B==0).sum())}
 assert groups==shot['groups']and groups['floor']>=1000 and groups['wall']>=1000 and groups['unknown']==groups['outerGlass']==0
 if key=='V6-C1':
  old=pathlib.Path('/tmp/atelier-checkout-qt300-cg-v1-preview-actual/B-owner.npz');assert H(old.read_bytes())=='fdae69f7cdd9cd20cff0174f4d778f8ccc917608aca4d92d37eb9c88286e8b8f'
  with np.load(old,allow_pickle=False)as z:remap=np.array([0]+[roles.index(k)+1 for k in z['roles'].tolist()],dtype=np.uint16);assert np.array_equal(remap[z['owner']],B)
  assert groups['qt']>=2000 and groups['screen']>=500 and groups['checkout']>=11520
 if key=='V6-A3':assert b['fx-atelier-left2']>=500 and b['fx-atelier-left3']>=500 and groups['rack']+groups['oldCloth']+groups['newCloth']>=2304 and groups['newCloth']>=100 and groups['qt']==0
 if key=='V4b-key-0.5':assert groups['newCloth']>=100 and groups['oldCloth']>=500
 maps[key]=(A,B)
 out['ownerMasks'].append(dict(key=key,sha256=H(mb),changedPixels=int(diff.sum()),groups=groups,groupPct={k:v/230400*100 for k,v in groups.items()},oldClothBaseline=sum(v for k,v in a.items()if k.startswith('CG_ONLY_ATELIER_GARMENT_')and k.endswith('_cloth'))))
for f in j['frames']:
 name=f['name'];b=(P/f['path']).read_bytes();assert H(b)==f['sha256']
 im=Image.open(P/f['path']);im.verify();a=np.asarray(Image.open(P/f['path']).convert('RGB'));assert a.shape==(360,640,3);B=maps[name][1]
 luma=a.astype(float)@np.array([.2126,.7152,.0722]);med=np.median(sliding_window_view(np.pad(luma,1,mode='edge'),(3,3)),axis=(-2,-1));hf=np.abs(luma-med);metrics={}
 for k in ['Shell_Floor','wall-atelier-facility-west-reference','wall-atelier-facility-east-reference','wall-atelier-stock-front','fx-atelier-checkout','CG_ONLY_QT300::Inactive touch screen surface','CG_ONLY_ATELIER_LEFT1_GARMENT_1_cloth']:
  if k not in roles:continue
  core=erode(B==roles.index(k)+1)
  if int(core.sum())<100:continue
  metrics[k]={'lumaDN':descr(luma[core]),'absolute3x3MedianResidualDN':descr(hf[core])}
 out['frames'].append(dict(name=name,fileSHA256=H(b),decodedRGBSHA256=H(a.tobytes()),renderSeconds=f['seconds'],bytes=len(b),metrics=metrics))
print(json.dumps(out,ensure_ascii=False,indent=2))
