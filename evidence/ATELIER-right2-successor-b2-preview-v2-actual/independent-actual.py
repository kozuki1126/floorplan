import pathlib,json,hashlib,struct,base64,io,math
import numpy as np
from PIL import Image
P=pathlib.Path;H=lambda b:hashlib.sha256(b).hexdigest();p=P('/tmp/atelier-right2-successor-b2-v2-preview-actual');rb=(p/'receipt.json').read_bytes();r=json.loads(rb)
assert r['terminal']=='CAPTURED_B2_FRAME4_ACTUAL_STILL_V2_PENDING_INDEPENDENT_VISUAL_REVIEW'and r['prereg']=='369297b40c2c729a2196fd54011609d9159cc465'and r['frame']==4 and r['sourceTriangles']==71516 and r['resolution']==[640,360]and r['samples']==32 and r['seed']==17 and r['CPUThreads']==1 and r['noDenoise']and r['noAdaptive']and not r['nativeMutation']and not r['physicalSupportAdmission']and not r['qualityAdmission']and not r['videoAdmission']and not r['wholeVisualAdmission']
assert len(r['frames'])==1;f=r['frames'][0];assert f['file']=='B2-frame4.png'and f['sourceImagesExact']and f['sourceFingerprintUnchanged']and f['pose']==r['pose']and f['hiOwnerDigest']==r['hiOwnerDigest']and f['lowOwnerDigest']==r['lowOwnerDigest']
s0=(p/'b2-static-proof.json').read_bytes();s=json.loads(s0);assert H(s0)==r['acceptedStaticSHA']=='7792af6f83c9b630281cf654b50639ae1112c4571e82b4f0f9644f95b03d0016' and s['terminal']=='PASS_B2_ORIGINAL_RIGHT2_ACTUAL_STATIC_ONLY'and s['triangles']==71516 and s['bodyPass']and s['productionProjectionPass']and s['diagnosticPass']

import copy
def can(o):return json.dumps(o,ensure_ascii=False,separators=(',',':'),sort_keys=True,allow_nan=False).encode()
def roster(x):
 q=x['sourceInvariant']['allImageRows'];rows=q['rows'];links=q['materialImageLinks'];ip={v['name']:v['pointer']for v in rows}
 assert len(rows)==len(ip)==len(set(ip.values()))==39 and all(type(x)is int and x>0 for x in ip.values())and len(links)==55 and len({tuple(x[:3])for x in links})==55 and all(len(x)==4 and x[2]in ip and x[3]==ip[x[2]]for x in links)
 return ip,[{k:y for k,y in x.items()if k!='pointer'}for x in rows],[x[:3]for x in links]
op,orows,olinks=roster(s)
for name,sha in [('prior-pointer-diagnosis.json',r['priorPointerDiagSHA']),('current-pointer-proof.json',r['currentPointerProofSHA'])]:
 bb=(p/name).read_bytes();assert H(bb)==sha
 if name.startswith('prior'):assert sha=='d9321c304555e47a7905e9f19a0f535709a7b83645e10f6c0309263486bef6a7'
 d=json.loads(bb);assert d['terminal']=='PASS_B2_POINTER_BIJECTION_JSON_SERIALIZATION_ONLY'and d['acceptedStaticSHA']==H(s0)and d['completeCanonicalSemanticEqual']and d['allOriginalGatesPass']and d['originalMaskExact']and d['rawChangesOnlyImagePointers']and d['tupleListOnly']and d['pointerBijectionCount']==39 and not d['semanticDiffs']
 cur=d['actualRawRecomputed'];ip,rows,links=roster(cur);assert set(ip)==set(op)and rows==orows and links==olinks
 mp={ip[k]:op[k]for k in op};assert len(mp)==len(set(mp.values()))==39 and d['explicitImagePointerMap']==[dict(image=k,current=ip[k],accepted=op[k])for k in sorted(op)]
 remap=copy.deepcopy(cur);rr=remap['sourceInvariant']['allImageRows'];rr['rows']=[dict(x,pointer=mp[x['pointer']])for x in rr['rows']];rr['materialImageLinks']=[x[:3]+[mp[x[3]]]for x in rr['materialImageLinks']]
 assert can(remap)==can(s)and H(can(remap))==d['canonicalCurrentRemappedSHA']==d['canonicalAcceptedSHA']==r['canonicalSemanticSourceSHA']=='48951e1154206eebe98909d6b9c88cebbd54e6845fe524f685b628a105dc1066'and H(can(cur))==d['canonicalCurrentSHA']and cur['maskBase64']==s['maskBase64']
 if name.startswith('current'):assert cur['sourceInvariant']==r['preRenderInvariant']
d0=s['diagnostic'][4];assert d0['pose']==r['pose']and d0['quaternion']==r['quaternion']and d0['ownerDigest']==r['lowOwnerDigest']
l0=(p/'b2-static-owners.npz').read_bytes();assert H(l0)==r['staticMaskSHA']==s['maskSHA256']=='cd53192038f957f729ccf8e774b5831981395813ff2bba57fc41e65420fd9107'and l0==base64.b64decode(s['maskBase64'])
with np.load(io.BytesIO(l0),allow_pickle=False)as z:lm=z['owner'];lr=list(z['roles'])
assert lm.shape==(10,180,320)and H(lm[4].tobytes())==r['lowOwnerDigest']
h0=(p/'b2-frame4-hi-owners.npz').read_bytes();assert H(h0)==r['hiMaskSHA']
with np.load(io.BytesIO(h0),allow_pickle=False)as z:hm=z['owner'];hr=list(z['roles'])
assert hm.shape==(360,640)and H(hm.tobytes())==r['hiOwnerDigest']and lr==hr
idx={str(k):i+1 for i,k in enumerate(hr)};dc={k:int(np.sum(hm==i))for k,i in idx.items()};dc['__UNKNOWN__']=int(np.sum(hm==0));assert dc==r['dense640RoleCounts']
n1=['CG_ONLY_ATELIER_LEFT1_GARMENT_'+str(i)+'_cloth'for i in range(1,5)];n2=['CG_ONLY_ATELIER_GARMENT_'+str(i)+'_cloth'for i in range(1,5)]
def group(c):return dict(left1Rack=c.get('fx-atelier-left1',0),left2Rack=c.get('fx-atelier-left2',0),left1Cloth=sum(c.get(k,0)for k in n1),left2Cloth=sum(c.get(k,0)for k in n2),perGarment={k:c.get(k,0)for k in n1+n2},floor=c.get('Shell_Floor',0),wall=sum(v for k,v in c.items()if k.startswith('wall-atelier-')),unknown=c.get('__UNKNOWN__',0),outerGlass=sum(c.get(k,0)for k in ('opening-atelier-left-glass','opening-atelier-right-glass')))
g=group(dc);assert g==r['dense640']and g['left1Cloth']>=2800 and g['left2Cloth']>=4800 and g['left1Rack']>=240 and g['left2Rack']>=240 and all(x>=240 for x in g['perGarment'].values())and g['floor']>=4000 and g['wall']>=4000 and g['unknown']==g['outerGlass']==0
ratio=min(g['left1Cloth'],g['left2Cloth'])/max(g['left1Cloth'],g['left2Cloth']);assert ratio>=.65 and ratio==r['denseBalanceRatio']
for k,x in r['projection'].items():
 b=x['bboxPx'];m=min(b[0],b[1],640-b[2],360-b[3]);assert m==x['minEdgeMarginPx']and m>=12
b=(p/f['file']).read_bytes();assert H(b)==f['sha256']and len(b)==f['bytes']and struct.unpack('>II',b[16:24])==(640,360)
im=np.asarray(Image.open(io.BytesIO(b)).convert('RGB'),np.uint8);assert im.shape==(360,640,3)
ri=r['preRenderInvariant']['allImageRows'];ro=r['postRenderInvariant']['allImageRows'];assert len(ri['rows'])==39 and len(ri['materialImageLinks'])==55 and ri['rows']==[x for x in ro['rows']if x['name']!='Render Result']and ri['materialImageLinks']==ro['materialImageLinks']and r['preRenderInvariant']['sourceImagesExact']and r['postRenderInvariant']['sourceImagesExact']and r['postRenderInvariant']['runtimeOnly']
sets={'rack1':['fx-atelier-left1'],'rack2':['fx-atelier-left2'],'cloth1':n1,'cloth2':n2,'floor':['Shell_Floor'],'wall':[k for k in idx if k.startswith('wall-atelier-')]};measure={}
for key,ls in sets.items():
 ma=np.isin(hm,[idx[k]for k in ls]);ys,xs=np.where(ma);px=im[ma];measure[key]=dict(pixels=len(px),bbox=[int(xs.min()),int(ys.min()),int(xs.max()),int(ys.max())],medianRGB=[float(x)for x in np.median(px,axis=0)],stdRGB=[float(x)for x in np.std(px,axis=0)])
print(json.dumps(dict(terminal='INDEPENDENT_B2_FRAME4_ACTUAL_STILL_V2_INTEGRITY_PASS_ONLY',receiptSHA=H(rb),pngSHA=H(b),pngBytes=len(b),actualRenderSeconds=f['seconds'],priorPointerDiagSHA=r['priorPointerDiagSHA'],currentPointerProofSHA=r['currentPointerProofSHA'],fullCanonicalSemanticSHA=r['canonicalSemanticSourceSHA'],sourceStaticSHA=H(s0),sourceStaticNPZSHA=H(l0),highOwnerNPZSHA=H(h0),highOwnerDigest=r['hiOwnerDigest'],sourceTriangles=71516,sourceImages=39,materialLinks=55,dense640=g,denseBalanceRatio=ratio,minProjectionMarginPx=min(x['minEdgeMarginPx']for x in r['projection'].values()),measurements=measure,nativeMutation=False,actualVideo=False,wholeVisualAdmission=False,physicalSupportAdmission=False),indent=2))

