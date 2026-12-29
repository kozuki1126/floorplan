import pathlib,json,hashlib,struct,base64,io,collections
import numpy as np
from PIL import Image
P=pathlib.Path;H=lambda b:hashlib.sha256(b).hexdigest();p=P('/tmp/atelier-right2-successor-q2-v1-preview-actual');r0=(p/'receipt.json').read_bytes();r=json.loads(r0)
assert r['terminal']=='CAPTURED_Q2_ACTUAL_STILL_PENDING_INDEPENDENT_VISUAL_REVIEW' and r['prereg']=='1453a460be993c6e659e65cf8c74a7b9bf828b4a' and r['sourceTriangles']==71516 and r['resolution']==[640,360] and r['samples']==32 and r['CPUThreads']==1 and r['seed']==17 and r['noDenoise']and r['noAdaptive'] and not r['nativeMutation'] and not r['physicalSupportAdmission'] and not r['qualityAdmission'] and not r['videoAdmission'] and not r['wholeVisualAdmission']
assert len(r['frames'])==1;f=r['frames'][0];assert f['file']=='Q2.png' and f['sourceImagesExact'] and f['sourceFingerprintUnchanged'] and f['pose']==r['pose'] and f['ownerDigest']==r['ownerDigest']
s0=(p/'q2-static-proof.json').read_bytes();s=json.loads(s0);assert H(s0)==r['acceptedStaticSHA']=='ca0407a8335fa8b987bdf9371028726f36d8e0739c85faf2cce03d62c9091b13'
assert s['terminal']=='PASS_Q2_CHECKOUT_ACTUAL_STATIC_ONLY' and s['triangles']==71516 and s['pose']==r['pose'] and s['gridGroups']==r['gridGroups'] and s['denseGroups']==r['denseGroups'] and s['projection']==r['projection'] and s['physical']==r['physical'] and all(s[x]for x in ('gridPass','densePass','projectionPass','physicalPass'))
m0=(p/'q2-owners.npz').read_bytes();assert H(m0)==r['maskSHA']==s['maskSHA256']=='a6776479054db334e2319b08c3c39ee75c1b6409e5a0dd929e150ddf7a210dd2' and m0==base64.b64decode(s['maskBase64'])
with np.load(io.BytesIO(m0),allow_pickle=False)as z:
 m=z['owner'];roles=list(z['roles'])
assert m.shape==(360,640) and H(m.tobytes())==r['ownerDigest']==s['ownerDigest']=='3a025b70c3d813753a0e55e93296cf71bd8c1892c8213a49b403709ce343f5a5'
idx={str(k):i+1 for i,k in enumerate(roles)};dc={k:int(np.sum(m==i))for k,i in idx.items()};dc['__UNKNOWN__']=int(np.sum(m==0));assert dc==s['denseRoleCounts'] and dc['__UNKNOWN__']==0
b=(p/f['file']).read_bytes();assert H(b)==f['sha256'] and len(b)==f['bytes'] and b[:8]==b'\x89PNG\r\n\x1a\n' and struct.unpack('>II',b[16:24])==(640,360)
im=np.asarray(Image.open(io.BytesIO(b)).convert('RGB'),dtype=np.uint8);assert im.shape==(360,640,3)
ri=r['preRenderInvariant']['allImageRows'];ro=r['postRenderInvariant']['allImageRows'];assert len(ri['rows'])==39 and len(ri['materialImageLinks'])==55 and ri['rows']==[x for x in ro['rows']if x['name']!='Render Result'] and ri['materialImageLinks']==ro['materialImageLinks'] and r['preRenderInvariant']['sourceImagesExact'] and r['postRenderInvariant']['sourceImagesExact'] and r['postRenderInvariant']['runtimeOnly']
rolesets={'counter':['fx-atelier-checkout'],'device':[k for k in idx if k.startswith('CG_ONLY_QT300::')],'screen':['CG_ONLY_QT300::Inactive touch screen surface'],'coat':['CG_ONLY_ATELIER_RIGHT2_COAT_cloth'],'floor':['Shell_Floor'],'wall':[k for k in idx if k.startswith('wall-atelier-')]}
measure={}
for k,ls in rolesets.items():
 mask=np.isin(m,[idx[z]for z in ls]);ys,xs=np.where(mask);px=im[mask];assert len(px)>0
 measure[k]={'pixels':int(len(px)),'bbox':[int(xs.min()),int(ys.min()),int(xs.max()),int(ys.max())],'medianRGB':[float(x)for x in np.median(px,axis=0)],'stdRGB':[float(x)for x in np.std(px,axis=0)]}
for k in ('counter','device','screen','coat','floor','wall'):assert measure[k]['pixels']==r['denseGroups'][k]
print(json.dumps(dict(terminal='INDEPENDENT_Q2_ACTUAL_STILL_INTEGRITY_PASS_ONLY',receiptSHA=H(r0),pngSHA=H(b),pngBytes=len(b),actualRenderSeconds=f['seconds'],staticProofSHA=H(s0),ownerNPZSHA=H(m0),ownerDigest=H(m.tobytes()),sourceTriangles=71516,sourceImages=39,materialLinks=55,measurements=measure,actualNativePNG=True,priorQ0Q1HoldsPreserved=True,videoAdmission=False,wholeVisualAdmission=False,inAppAdmission=False,physicalSupportAdmission=False),indent=2))
