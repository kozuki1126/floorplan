"""R64 exact native raw reference diagnostics, no filter."""
import json,hashlib,pathlib,struct,subprocess,sys
import numpy as np
from PIL import Image
P=pathlib.Path;H=lambda p:hashlib.sha256(P(p).read_bytes()).hexdigest();ROOT=P(sys.argv[1]);W,HH=1280,720
old=P('/tmp/cafe-whole-room-HDR-Q2-actual');q=json.loads((ROOT/'source-base-receipt.json').read_text());r=json.loads((ROOT/'R64-receipt.json').read_text());oldR=json.loads((old/'Q2-receipt.json').read_text());oldOpt=json.loads((old/'seed-17/optical.json').read_text())
assert r['terminal']=='R64_NATIVE_RAW_REFERENCE_PENDING_AUDIT' and r['priorQ2ReceiptSHA']==H(old/'Q2-receipt.json')=='5daa0e8eb98f497b44565a0e95c1d1d4410e511956727c483821f1a32e9c7890' and r['priorQ2OpticalSHA']==H(old/'seed-17/optical.json')=='4b3f8a728ad076511d6fb8591d7ae3d83e9985cc247a90df86bedd29ff90f2e9'
assert oldOpt['terminal']=='HOLD_Q2_SEED_STRICT_OPTICAL_GATES' and r['priorQ1FlatRoleGate']==False and [x['seed']for x in r['arms']]==[17] and r['arms'][0]['filterApplied']==False and r['sourceFingerprint']==oldR['sourceFingerprint'] and r['sourceShapeUVNormalSHA']==oldR['sourceShapeUVNormalSHA'] and r['lights']==oldR['lights'] and r['fixedSettings']=={**oldR['fixedSettings'],'samples':64}
assert r['sourceMaskSHA']==H(ROOT/'source-base-masks.npz') and r['sourceRoleReceiptSHA']==H(ROOT/'source-base-receipt.json');z=np.load(ROOT/'source-base-masks.npz',allow_pickle=False);assert all(hashlib.sha256(z[k].tobytes()).hexdigest()==v for k,v in q['sourceFieldsSHA'].items())
def png(p):
 a=np.asarray(Image.open(out/p).convert('RGB'));assert a.shape==(HH,W,3);return a
def pfm(p):
 with (out/p).open('rb')as f:
  assert f.readline().strip()==b'PF' and f.readline().split()==[b'1280',b'720'] and float(f.readline())==-1;b=f.read()
 assert len(b)==W*HH*3*4;a=np.frombuffer(b,dtype='<f4').reshape(HH,W,3)[::-1].copy();assert np.isfinite(a).all() and a.min()>=0;return a
def exr(p):
 p=out/p
 with p.open('rb')as f:
  assert f.read(4)==bytes.fromhex('762f3101') and struct.unpack('<I',f.read(4))[0]&255==2
  def nul():
   a=bytearray()
   while True:
    c=f.read(1);assert c
    if c==bytes(1):return bytes(a)
    a.extend(c)
  attrs={}
  while (n:=nul()):
   typ=nul();sz=struct.unpack('<I',f.read(4))[0];assert sz<1000000;attrs[n]=(typ,f.read(sz))
 assert struct.unpack('<4i',attrs[b'dataWindow'][1])==(0,0,W-1,HH-1) and struct.unpack('<4i',attrs[b'displayWindow'][1])==(0,0,W-1,HH-1)
 ch=attrs[b'channels'][1];i=0;names=[]
 while ch[i]:
  j=ch.index(0,i);names.append(ch[i:j]);assert struct.unpack_from('<i',ch,j+1)[0]==2;i=j+17
 assert sorted(names)==[b'B',b'G',b'R']
 f='/usr/bin/ffmpeg';raw=subprocess.check_output([f,'-v','error','-threads','1','-i',str(p),'-frames:v','1','-f','rawvideo','-pix_fmt','gbrpf32le','-']);a=np.frombuffer(raw,dtype='<f4').reshape(3,HH,W)[[2,0,1]].transpose(1,2,0).copy();assert np.isfinite(a).all() and a.min()>=0;return a
def load(d,arm):
 global out
 out=d;assert arm['sourceUnchangedExact'] and all(H(out/f)==v for f,v in arm['files'].items())
 a=png('A0.png');la=pfm('raw.pfm');assert np.array_equal(la,exr('raw.exr')) and np.array_equal(a,png('A0-direct.png')) and int(np.abs(a.astype(int)-png('raw.png').astype(int)).max())<=2
 return a,la
A,LA=load(old/'seed-17',oldR['arms'][0]);B,LB=load(ROOT,r['arms'][0]);assert not np.array_equal(A,B) and not np.array_equal(LA,LB)
assert not (ROOT/'filtered.pfm').exists() and not (ROOT/'B.png').exists()
def luma(x):return x.astype(np.float64)@np.array([.2126,.7152,.0722])
a,b,u,v=map(luma,(A,B,LA,LB));rows={};g={}
for k,n in q['roleCounts'].items():
 sel=z['glass']>0 if k=='glass' else z['role-'+k]>0
 if n<400:continue
 ra=float(v[sel].mean()/u[sel].mean());g['linearConvergence-'+k]=.95<=ra<=1.05
 rows[k]={'pixels':n,'linearMeanRatio':ra,'encodedMeanDeltaDN':float(b[sel].mean()-a[sel].mean()),'A32HighClip':float((a[sel]>250).mean()),'R64HighClip':float((b[sel]>250).mean()),'A32P95':float(np.percentile(a[sel],95)),'R64P95':float(np.percentile(b[sel],95))}
def hp(x):return x[1:-1,1:-1]-(x[1:-1,:-2]+x[1:-1,2:]+x[:-2,1:-1]+x[2:,1:-1])/4
ha,hb=hp(a),hp(b)
for k,n in q['flatCounts'].items():
 if n<400:continue
 sel=(z['flat-'+k]>0)[1:-1,1:-1]
 def mad(x):p=x[sel];return float(np.median(abs(p-np.median(p))))
 x,y=mad(ha),mad(hb);g['flatNoiseProxy-'+k]=y<=.85*x if x else y==0;rows['flatNoiseProxy-'+k]={'A32MAD':x,'R64MAD':y,'ratio':y/x if x else None}
assert sum(k.startswith('flatNoiseProxy-')for k in g)==2
for k,n in q['edgePairCounts'].items():
 xy=z['edge-'+k];pa=a[xy[:,:,0],xy[:,:,1]].mean(0);pb=b[xy[:,:,0],xy[:,:,1]].mean(0);da=np.diff(pa);db=np.diff(pb);i=int(np.argmax(abs(da)));j=int(np.argmax(abs(db)));x,y=float(da[i]),float(db[j]);g['rawEdgeSupport-'+k]=abs(y)>=3 and abs(j-2)<=1;rows['rawEdgeSupport-'+k]={'A32Profile':pa.tolist(),'R64Profile':pb.tolist(),'A32SignedGradient':x,'R64SignedGradient':y,'R64OffsetFromSourceCrossingPx':j-2}
tp=P('/tmp/cafe-whole-room-HDR-Q2-source/texture-admission/source-texture-pairs.npy');assert H(tp)==r['texturePairsSHA']=='21376de5100a5cea8da560e0a7c77488a1e7e65694109f4693907587afe29134';xy=np.load(tp,allow_pickle=False);assert xy.shape==(4096,2,2)
def contrast(x):return float((x[xy[:,0,0],xy[:,0,1]]-x[xy[:,1,0],xy[:,1,1]]).mean())
x,y=contrast(a),contrast(b);assert abs(x-oldOpt['metrics']['sourceFloorTexture']['A0SignedContrast'])<1e-9;g['sourceFloorRawContrast']=y>=2;rows['sourceFloorRawContrast']={'A32':x,'R64':y,'sourcePairs':len(xy)}
res={'terminal':'PASS_R64_RAW_CAUSAL_REFERENCE_ONLY_VISUAL_HOLD'if all(g.values())else'HOLD_R64_RAW_REFERENCE_SUPPORT','gates':g,'metrics':rows,'sourceShapeLightingExact':True,'noFilter':True,'priorQ2OpticalHOLD':True,'priorQ1FlatRoleHOLD':True,'scope':'native samples-only causal reference, not whole quality or new lighting candidate; no OIDN or temporal claim'}
(ROOT/'comparison.json').write_text(json.dumps(res,indent=2)+'\n');print(json.dumps(res,indent=2));sys.exit(0 if all(g.values())else 2)
