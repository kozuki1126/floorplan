# V6 actual 2-still independent read-only audit. No render and no write.
import json,hashlib,pathlib
from PIL import Image
import numpy as np
from numpy.lib.stride_tricks import sliding_window_view
P=pathlib.Path('/tmp/atelier-facility-entry-checkout-v6-preview-actual')
H=lambda b:hashlib.sha256(b).hexdigest()
receipt=(P/'receipt.json').read_bytes();j=json.loads(receipt)
raw=json.loads(pathlib.Path('/tmp/atelier-facility-entry-checkout-v6/actual.json').read_bytes())
out={'terminal':'PROVISIONAL_INCOMPLETE' if not j['terminal'].startswith('CAPTURED') else 'MEASURED_TWO_ACTUAL_STILLS_PENDING_VISUAL_REVIEW','sourceTerminal':j['terminal'],'receiptSHA256':H(receipt),'frames':[],'ownerMasks':[],'qualityAdmission':False,'videoAdmission':False,'method':'Decoded RGB8; source owner NPZ exact per-role and group count; single-frame absolute luma DN residual vs local 3x3 median, eroded owner regions. Descriptive not Monte Carlo variance/noise certification.'}
def erode(m):
 a=np.pad(m,2,constant_values=False)
 return np.logical_and.reduce([a[y:y+360,x:x+640] for y in range(5)for x in range(5)])
def descr(v):return {'n':int(v.size),'median':float(np.median(v)),'mean':float(np.mean(v)),'p90':float(np.quantile(v,.9))}
rackids={'fx-atelier-left1','fx-atelier-left2','fx-atelier-left3','fx-atelier-right1','fx-atelier-right2'}
for q in j['shots']:
 name=q['id']
 mb=(P/(name+'-owner.npz')).read_bytes();assert H(mb)==q['maskSHA']
 with np.load(P/(name+'-owner.npz'),allow_pickle=False)as z:m=z['owner'];roles=z['roles'].tolist()
 assert m.shape==(360,640) and m.dtype==np.uint16 and len(set(roles))==len(roles)
 c={r:int(np.count_nonzero(m==k+1)) for k,r in enumerate(roles)}
 assert c==q['perRole'] and int((m==0).sum())==q['groups']['unknownRay'] and sum(c.values())+int((m==0).sum())==360*640
 groups={'floor':sum(v for k,v in c.items()if k=='Shell_Floor'),'wall':sum(v for k,v in c.items()if k.startswith('wall-atelier-')),'cloth':sum(v for k,v in c.items()if k.startswith('CG_ONLY_ATELIER_GARMENT_')and k.endswith('_cloth')),'rack':sum(v for k,v in c.items()if k in rackids),'checkout':c.get('fx-atelier-checkout',0),'front':c.get('wall-atelier-front',0),'outerGlass':sum(c.get(k,0)for k in('opening-atelier-left-glass','opening-atelier-right-glass')),'unknownRay':int((m==0).sum())}
 assert groups==q['groups'] and groups['floor']>=1000 and groups['wall']>=1000 and groups['outerGlass']==groups['unknownRay']==0
 if name=='A3':assert c['fx-atelier-left2']>=500 and c['fx-atelier-left3']>=500 and groups['rack']+groups['cloth']>=2304
 elif name=='C1':assert groups['checkout']>=11520
 else:raise ValueError(name)
 mask={'name':name,'maskSHA256':H(mb),'groups':groups,'groupPct':{k:round(v/230400*100,4)for k,v in groups.items()},'roleExact':True,'allPixelCount':230400,'perRole':c}
 out['ownerMasks'].append(mask)
 f=next((x for x in j['frames']if x['name']==name),None)
 if f is None:continue
 b=(P/f['path']).read_bytes();assert H(b)==f['sha256']
 im=Image.open(P/f['path']);im.verify();a=np.asarray(Image.open(P/f['path']).convert('RGB'));assert a.shape==(360,640,3)
 luma=a.astype(float)@np.array([.2126,.7152,.0722])
 med=np.median(sliding_window_view(np.pad(luma,1,mode='edge'),(3,3)),axis=(-2,-1));hf=np.abs(luma-med);metrics={}
 for k in ['Shell_Floor','wall-atelier-facility-west-reference','wall-atelier-facility-east-reference','wall-atelier-stock-front','fx-atelier-checkout','ceiling-atelier-facility-fitout-reference']:
  if k not in roles:continue
  core=erode(m==roles.index(k)+1)
  if int(core.sum())<100:continue
  metrics[k]={'lumaDN':descr(luma[core]),'absolute3x3MedianResidualDN':descr(hf[core])}
 out['frames'].append({'name':name,'fileSHA256':H(b),'decodedRGBSHA256':H(a.tobytes()),'maskSHA256':H(mb),'groups':groups,'groupPct':mask['groupPct'],'roleExact':True,'allPixelCount':230400,'metrics':metrics,'wholeLumaDN':descr(luma),'renderSeconds':f['seconds'],'bytes':len(b)})
assert len(out['ownerMasks'])==2
a=j['actualStatic'];dist=[]
for row in a['views']:
 s=next(x for x in raw['rows']if x['id']==row['id']);assert len(row['hits'])==len(s['rays'])==531
 for l,r in zip(row['hits'],s['rays']):
  assert l['owner']==r['hit']['role'];dist.append(abs(l['distanceM']-r['hit']['distance']))
assert len(dist)==1062 and max(dist)<=2e-5
path=next(p for p in raw['paths']if p['arrival']=='A3'and p['checkout']=='C1')
assert len(path['samples'])==len(a['path'])==38
pd=[]
for x,y in zip(a['path'],path['samples']):
 assert x['point']==y['point'] and x['floor']['owner']==y['down']['role']and x['above']['owner']==y['up']['role']and x['minBodyNearest']>=.34998
 pd.extend([abs(x['floor']['distanceM']-y['down']['distance']),abs(x['above']['distanceM']-y['up']['distance'])])
assert max(pd)<=2e-5
out['actualStaticCross']={'ownerRayCount':len(dist),'maxOwnerRayDistanceErrorM':max(dist),'pathPositions':len(a['path']),'maxFloorHeadDistanceErrorM':max(pd),'minActualBodyCenterNearest':min(x['minBodyNearest']for x in a['path']),'triangles':a['triangles']}
print(json.dumps(out,ensure_ascii=False,indent=2))
