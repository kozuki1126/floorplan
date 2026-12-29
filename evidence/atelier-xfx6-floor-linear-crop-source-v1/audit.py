"""Strict source/crop lineage plus raw scene-linear statistics; no render or edits."""
import sys,json,hashlib,math,importlib.util
from pathlib import Path as P
import numpy as np
from PIL import Image
D=P('/tmp/atelier-xfx6-floor-linear-crop-source-v1');O=P('/tmp/atelier-xfx6-floor-linear-crop-actual-v1');H=P('/tmp/atelier-facility-xfx6-cg-actual-v1');S=P('/tmp/atelier-xfx6-sampling96-new-vm-actual-v1/sampling')
HIST='10e712d1b445efd892b41cb8905993576548d3b7e9251b0cc908058f640cff3a';CROP=(160,90,480,360)
def sha(b):return hashlib.sha256(b).hexdigest()
def need(x,m):
 if not x:raise ValueError(m)
def pin(p,h):
 b=p.read_bytes();need(sha(b)==h,'SHA '+str(p));return b
def img(p):
 with Image.open(p) as a:need(a.mode=='RGB','RGB PNG');return np.array(a)
def canonical(a):
 need(isinstance(a,list) and len(a)==18 and all(set(x)=={'owner','material','emissionColor','emissionStrength'} for x in a) and len({(x['owner'],x['material']) for x in a})==18,'OFF exact row count')
 return sorted(json.dumps(x,sort_keys=True,separators=(',',':'),allow_nan=False)for x in a)
def stats(v):
 return {'mean':float(np.mean(v)),'median':float(np.median(v)),'std':float(np.std(v)),'q05_25_75_95':[float(w)for w in np.quantile(v,[.05,.25,.75,.95])]}
def luma(v):return v.astype(float)@np.array([.2126,.7152,.0722])
def capture(k,h,owner,masks):
 d=O/k;r=json.loads((d/'receipt.json').read_bytes());p=r['preflight'];hp=h['preflight'];sig=p['signature'][:];n=96 if k=='B' else 32;need(sig[6]==n,'sample count');sig[6]=32
 need(sig==hp['signature'] and all(p[a]==hp[a]for a in ('nativeFingerprint','allGeoFingerprint','nativeTriangles','presentationTriangles','sourceBarRays','sourceActorRays','camera','rawRolePixels','erodedPixels')) and canonical(p['nativeOFFMaterials'])==canonical(hp['nativeOFFMaterials']) and r['analyticActors']==h['analyticActors'],'same source/camera/lights')
 for a in ('rawFinalReceiptSHA','rawSHA','nativeSHA','preregSHA'):need(r[a]==h[a],'exact '+a)
 for a in ('nativeMutation','physicalInstallationAdmission','luxAdmission','videoAdmission','wholeVisualAdmission'):need(r[a] is False,'admission '+a)
 need(r['terminal']=='CAPTURED_ATELIER_XFX6_LINEAR_CROP_PENDING_INDEPENDENT','actual capture')
 pin(d/'owner-mask.npz',p['maskSHA']);m=np.load(d/'owner-mask.npz',allow_pickle=False);need(np.array_equal(owner,m['owner'])and np.array_equal(masks,m['masks']),'same owner mask')
 f=r['frames'];need(len(f)==1 and f[0]['arm']==k and f[0]['file']==k+'.png' and f[0]['samples']==n,'actual one PNG');pin(d/f[0]['file'],f[0]['sha256']);a=img(d/f[0]['file']);need(a.shape==(270,320,3),'exact crop image shape')
 # Crucial: crop may alter sample sequence; do not assume equivalence.
 fullrec=json.loads((S/k/'receipt.json').read_bytes());ff=fullrec['frames'][0];pin(S/k/ff['file'],ff['sha256']);full=img(S/k/ff['file']);x,y,X,Y=CROP;expected=full[y:Y,x:X];diff=np.max(np.abs(a.astype(int)-expected.astype(int)),axis=2)
 need(np.array_equal(a,expected),'crop/full decoded exact failed: '+k+' differing='+str(int(np.sum(diff>0)))+' max='+str(int(diff.max())))
 q=r['linearCapture'];need(q['cropXYXY']==list(CROP) and q['cropSignature']==[True,True,.25,.75,0,.75,0,10] and q['colorSpace']=='Linear Rec.709' and q['sourceCombinedOnly'] is True,'scene-linear capture contract')
 exr=pin(d/q['file'],q['sha256']);need(exr[:4]==b'\x76\x2f\x31\x01','OpenEXR magic');pin(d/q['arrayFile'],q['arraySha256']);v=np.load(d/q['arrayFile'],allow_pickle=False);need(v.shape==(270,320,3)and v.dtype==np.float32 and np.isfinite(v).all() and q['min']==float(v.min())and q['max']==float(v.max()),'untouched finite linear raster')
 spec=importlib.util.spec_from_file_location('exr_zip',D/'exr-zip.py');mod=importlib.util.module_from_spec(spec);spec.loader.exec_module(mod);decoded,header=mod.decode(exr);need(np.array_equal(decoded,v),'independent EXR FLOAT ZIP decoding exact native-loaded float raster')
 perf=json.loads((O/(k+'-perf.json')).read_bytes());need(perf['returncode']==0 and perf['peakRssKiB']>0 and perf['childWallSeconds']>=f[0]['seconds']>0,'actual cost')
 return a,v,perf
def main():
 h=json.loads(pin(H/'receipt.json',HIST));m=np.load(H/'owner-mask.npz',allow_pickle=False);owner=m['owner'];masks=m['masks'];roi=json.loads(pin(D/'roi-freeze.json','e5c1895b5ee4337a31937f1bd652012547e1fa38558b693c070054781acefd88'))
 a,u,pa=capture('A0',h,owner,masks)
 if sys.argv[1:]==['--a0-only']:return {'terminal':'PASS_A0_CROP_FULL_DECODED_EXACT_ONLY','historicalParity':False}
 b,v,pb=capture('B',h,owner,masks);c,w,pc=capture('A1',h,owner,masks);need(np.array_equal(a,c)and np.array_equal(u,w),'restoration exact PNG and raw linear float')
 rows=[];role={'floor':0,'wall':1,'cloth':2};cx,cy,X,Y=CROP
 for r in roi['roi']:
  x,y,X,Y=r['boxXYXY'];k=role[r['role']];need(masks[k,y:Y,x:X].all(),'exact frozen ROI owner');i=(slice(y-cy,Y-cy),slice(x-cx,X-cx));A=luma(a)[i];B=luma(b)[i];U=luma(u)[i];V=luma(v)[i]
  s,t=stats(A),stats(B);sl,tl=stats(U),stats(V)
  rows.append({'role':r['role'],'boxXYXY':r['boxXYXY'],'A0DisplayDN':s,'BDisplayDN':t,'A0LinearY':sl,'BLinearY':tl,'displayMedianDriftDN':t['median']-s['median'],'linearRelativeMeanDrift':(tl['mean']-sl['mean'])/sl['mean'] if sl['mean'] else None,'linearRelativeMedianDrift':(tl['median']-sl['median'])/sl['median'] if sl['median'] else None})
 return {'terminal':'PASS_DIAGNOSTIC_RAW_LINEAR_CROP_EQUIVALENT_ONLY_PRIOR_SAMPLING_HOLD_UNCHANGED','restorationExact':True,'historicalParity':False,'roi':rows,'wholeVisualAdmission':False,'causeAdmission':False,'limits':'Raw combined linear statistics narrow the hypothesis; no direct/indirect pass separation and no causal claim from one seed.'}
if __name__=='__main__':
 try:q=main();print(json.dumps(q,indent=2,allow_nan=False));sys.exit(0)
 except Exception as e:print(json.dumps({'terminal':'HOLD_LINEAR_CROP_STRICT','error':str(e)}));sys.exit(2)
