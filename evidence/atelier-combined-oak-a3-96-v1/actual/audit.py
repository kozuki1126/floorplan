# Assembled A3 96 one-shot independent read-only audit. No render.
import json,hashlib,pathlib
from PIL import Image
import numpy as np
from numpy.lib.stride_tricks import sliding_window_view
P=pathlib.Path('/tmp/atelier-combined-oak-a3-96-v1-actual')
H=lambda b:hashlib.sha256(b).hexdigest()
receipt=(P/'receipt.json').read_bytes();j=json.loads(receipt)
out={'terminal':'PROVISIONAL_INCOMPLETE' if not j['terminal'].startswith('CAPTURED') else 'MEASURED_SINGLE_ASSEMBLED_A3_96_STILL_PENDING_VISUAL_REVIEW','sourceTerminal':j['terminal'],'receiptSHA256':H(receipt),'frames':[],'qualityAdmission':False,'videoAdmission':False,'method':'Source exact graph/owner/images, decoded RGB8 and descriptive within-current-frame 3x3 median luma residual. No A/B causal claim: prior combined32 differs by both material and sample count.'}
if 'preflight'not in j:
 out['terminal']='HOLD_OR_PREPREFLIGHT_PENDING';out['failure']=j.get('failure');print(json.dumps(out,indent=2));raise SystemExit(0)
p=j['preflight']
staticpath=pathlib.Path('/tmp/atelier-combined-oak-a3-96-v1/static-actual.json');sb=staticpath.read_bytes();assert hashlib.sha1(b'blob '+str(len(sb)).encode()+b'\0'+sb).hexdigest()=='d4b8890195f7f61e8f22355f79c6c2627c894467';s=json.loads(sb)
for k in ('terminal','combinedFingerprintBefore','nonFloorDigestBefore','nonFloorDigestAfter','geometryDigestBefore','geometryDigestAfter','floorGraphBefore','floorGraphAfter','addedNodes','addedImages','linearMultiplierRange','sameLights','masks','triangles'):
 assert p[k]==s[k],k
assert p['nonFloorDigestBefore']==p['nonFloorDigestAfter'] and p['geometryDigestBefore']==p['geometryDigestAfter'] and p['triangles']==64516 and p['addedNodes']==23 and p['addedImages']==0 and p['sameLights']
assert len(p['masks'])==5 and all(x['pixels']==230400 and x['ownerExact']for x in p['masks'])
old=p['sourceImagesBefore'];new=p['sourceImagesAfter'];assert old==new and len(old['rows'])==39
pre=j['preRenderInvariant'];assert pre['sourceImagesExact']and not pre['runtimeOnly'] and pre['allImageRows']==old
# Cross-run compare source rows excluding pointer addresses, which are process-local.
def noaddr(x):return [{k:v for k,v in r.items()if k!='pointer'}for r in x['rows']]
assert noaddr(old)==noaddr(s['sourceImagesBefore'])
out['sourceExact']={'triangles':p['triangles'],'floorAddedNodes':p['addedNodes'],'addedImages':p['addedImages'],'nonFloorExact':True,'geometryUVExact':True,'lightsExact':True,'sourceImages':39,'sourcePackedRowsExact':True,'fiveOwnerMasksExact':True}
mfile=P/'A3-owner.npz';mb=mfile.read_bytes();assert H(mb)==j['maskSHA']
with np.load(mfile,allow_pickle=False)as z:m=z['owner'];roles=z['roles'].tolist()
assert m.shape==(360,640)and m.dtype==np.uint16 and len(set(roles))==len(roles)
prev=pathlib.Path('/tmp/atelier-combined-left1-qt300-v2-preview-actual/V6-A3-owners.npz');assert H(prev.read_bytes())=='7c4fed4ba21d17ab935017560e5dc2174a8e92854ce9abfa51fc79c9f51938e3'
with np.load(prev,allow_pickle=False)as z:assert z['roles'].tolist()==roles and np.array_equal(z['B'],m)
count={k:int(np.count_nonzero(m==i+1))for i,k in enumerate(roles)}
rackids={'fx-atelier-left1','fx-atelier-left2','fx-atelier-left3','fx-atelier-right1','fx-atelier-right2'}
groups={'floor':count.get('Shell_Floor',0),'wall':sum(v for k,v in count.items()if k.startswith('wall-atelier-')),'oldCloth':sum(v for k,v in count.items()if k.startswith('CG_ONLY_ATELIER_GARMENT_')and k.endswith('_cloth')),'newCloth':sum(v for k,v in count.items()if k.startswith('CG_ONLY_ATELIER_LEFT1_GARMENT_')and k.endswith('_cloth')),'rack':sum(v for k,v in count.items()if k in rackids),'checkout':count.get('fx-atelier-checkout',0),'qt':sum(v for k,v in count.items()if k.startswith('CG_ONLY_QT300::')),'screen':count.get('CG_ONLY_QT300::Inactive touch screen surface',0),'outerGlass':count.get('opening-atelier-left-glass',0)+count.get('opening-atelier-right-glass',0),'unknown':int((m==0).sum())}
assert groups==j['freeze']['viewPixelGroups']and sum(count.values())+groups['unknown']==230400 and groups['unknown']==groups['outerGlass']==0
freezeDir=pathlib.Path('/tmp/atelier-combined-oak-source-v1');frb=(freezeDir/'freeze.json').read_bytes();assert H(frb)=='a9e3d2f38a6dcc4ba5361f6c20219145d512bb9747df5ca940464f55deb4e208';fr=json.loads(frb);assert fr==j['freeze']
bm=(freezeDir/'board-mask.npz');assert H(bm.read_bytes())=='3e4939938107d97e26d3bc89bf53060eb3e66fb6cca03d4e2bf8433ef672f765'
with np.load(bm,allow_pickle=False)as z:
 board=z['boardMasks'];floor=z['floor'];owner=z['owner'];assert np.array_equal(owner,m)and board.shape==(12,360,640)
assert not np.any(floor&(m!=roles.index('Shell_Floor')+1))
for row,b in zip(fr['boardGroups'],board):assert int(b.sum())==row['pixels'] and np.all(m[b]==roles.index('Shell_Floor')+1)
out['ownerMask']={'sha256':H(mb),'groups':groups,'groupPct':{k:v/230400*100 for k,v in groups.items()},'priorCombinedMaskExact':True,'frozenBoardGroups':12,'frozenControlRegions':len(fr['controls'])}
if 'postRenderInvariant'in j:
 post=j['postRenderInvariant'];assert post['sourceImagesExact']and post['runtimeOnly'];current=post['allImageRows'];a={r['name']:r for r in old['rows']};b={r['name']:r for r in current['rows']};assert set(b)-set(a)=={'Render Result'}and set(a).issubset(b)and all(b[k]==v for k,v in a.items())and old['materialImageLinks']==current['materialImageLinks']
 rr=b['Render Result'];assert rr['type']=='RENDER_RESULT'and rr['source']=='VIEWER'and rr['size']==[0,0]and rr['colorSpace']==''and rr['packedSha256']is None and all(x[2]!='Render Result'for x in current['materialImageLinks'])
 out['postRenderImageInvariant']={'39SourceRowsAndLinksExact':True,'runtimeRenderResultOnly':True}
def descr(v):return {'n':int(v.size),'median':float(np.median(v)),'mean':float(np.mean(v)),'p90':float(np.quantile(v,.9))}
def erode(mask):
 a=np.pad(mask,2,constant_values=False);return np.logical_and.reduce([a[y:y+360,x:x+640]for y in range(5)for x in range(5)])
for f in j['frames']:
 assert f['samples']==96 and f['name']=='A3';b=(P/f['path']).read_bytes();assert H(b)==f['sha256']
 im=Image.open(P/f['path']);im.verify();a=np.asarray(Image.open(P/f['path']).convert('RGB'));assert a.shape==(360,640,3)
 luma=a.astype(float)@np.array([.2126,.7152,.0722]);med=np.median(sliding_window_view(np.pad(luma,1,mode='edge'),(3,3)),axis=(-2,-1));hf=np.abs(luma-med);metrics={}
 for k in ['Shell_Floor','wall-atelier-facility-west-reference','wall-atelier-stock-front','CG_ONLY_ATELIER_LEFT1_GARMENT_1_cloth']:
  if k not in roles:continue
  core=erode(m==roles.index(k)+1)
  if int(core.sum())>=100:metrics[k]={'lumaDN':descr(luma[core]),'absolute3x3MedianResidualDN':descr(hf[core])}
 out['frames'].append(dict(name=f['name'],fileSHA256=H(b),decodedRGBSHA256=H(a.tobytes()),renderSeconds=f['seconds'],samples=f['samples'],bytes=len(b),metrics=metrics,currentBoardMediansDN=[float(np.median(luma[q]))for q in board]))
if j['terminal'].startswith('CAPTURED'):assert len(out['frames'])==1 and out.get('postRenderImageInvariant')
print(json.dumps(out,ensure_ascii=False,indent=2))
