# Read-only independent actual three-still audit. No render and no write.
import json,hashlib,pathlib,collections
from PIL import Image
import numpy as np
from numpy.lib.stride_tricks import sliding_window_view
P=pathlib.Path('/tmp/atelier-facility-interior-route-v4b-preview-actual')
H=lambda b:hashlib.sha256(b).hexdigest()
j=json.loads((P/'receipt.json').read_bytes())
out={'terminal':'PROVISIONAL_INCOMPLETE' if not j['terminal'].startswith('CAPTURED') else 'MEASURED_THREE_ACTUAL_STILLS_PENDING_VISUAL_REVIEW','sourceTerminal':j['terminal'],'frames':[],'qualityAdmission':False,'videoAdmission':False,'method':'Decoded RGB8; owner NPZ exact count; single-frame luma high-frequency residual (absolute DN vs 3x3 median) measured only eroded homogeneous source owner regions, descriptive not temporal variance/noise certification.'}
def erode(m):
 a=np.pad(m,2,constant_values=False)
 return np.logical_and.reduce([a[y:y+360,x:x+640] for y in range(5)for x in range(5)])
def descr(v):return {'n':int(v.size),'median':float(np.median(v)),'mean':float(np.mean(v)),'p90':float(np.quantile(v,.9))}
for f in j['frames']:
 name=f['name'];q=next(s for s in j['shots']if s['name']==name)
 b=(P/f['path']).read_bytes();assert H(b)==f['sha256']
 im=Image.open(P/f['path']);im.verify();a=np.asarray(Image.open(P/f['path']).convert('RGB'))
 assert a.shape==(360,640,3)
 mb=(P/(name+'-owner.npz')).read_bytes();assert H(mb)==q['maskSHA']
 with np.load(P/(name+'-owner.npz'),allow_pickle=False)as z:m=z['owner'];roles=z['roles'].tolist()
 assert m.shape==(360,640) and m.dtype==np.uint16 and len(set(roles))==len(roles)
 c={r:int(np.count_nonzero(m==k+1)) for k,r in enumerate(roles)}
 assert c==q['perRole'] and int((m==0).sum())==q['groups']['unknownRay'] and sum(c.values())+int((m==0).sum())==360*640
 groups={'floor':sum(v for k,v in c.items()if k=='Shell_Floor'),'wall':sum(v for k,v in c.items()if k.startswith('wall-atelier-')),'cloth':sum(v for k,v in c.items()if k.startswith('CG_ONLY_ATELIER_GARMENT_')and k.endswith('_cloth')),'checkout':c.get('fx-atelier-checkout',0),'front':c.get('wall-atelier-front',0),'unknownRay':int((m==0).sum())}
 assert groups==q['groups']
 luma=a.astype(float)@np.array([.2126,.7152,.0722])
 med=np.median(sliding_window_view(np.pad(luma,1,mode='edge'),(3,3)),axis=(-2,-1));hf=np.abs(luma-med)
 metrics={}
 for k in ['Shell_Floor','wall-atelier-facility-west-reference','wall-atelier-stock-front','ceiling-atelier-facility-fitout-reference']:
  if k not in roles:continue
  core=erode(m==roles.index(k)+1)
  if int(core.sum())<100:continue
  metrics[k]={'lumaDN':descr(luma[core]),'absolute3x3MedianResidualDN':descr(hf[core])}
 out['frames'].append({'name':name,'fileSHA256':H(b),'decodedRGBSHA256':H(a.tobytes()),'maskSHA256':H(mb),'groups':groups,'groupPct':{k:round(v/230400*100,4)for k,v in groups.items()},'roleExact':True,'allPixelCount':230400,'metrics':metrics,'wholeLumaDN':descr(luma),'renderSeconds':f['seconds'],'bytes':len(b)})
if len(out['frames'])==3:
 assert [x['name']for x in out['frames']]==['start','midpoint','end']
 out['clothIncreaseRatio']=out['frames'][-1]['groups']['cloth']/out['frames'][0]['groups']['cloth']
print(json.dumps(out,ensure_ascii=False,indent=2))
