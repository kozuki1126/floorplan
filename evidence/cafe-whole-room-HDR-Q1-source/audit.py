"""Independent whole-image Q1 source masks and float/display route audit."""
import json,hashlib,pathlib,struct,subprocess,sys
import numpy as np
from PIL import Image
P=pathlib.Path;H=lambda p:hashlib.sha256(P(p).read_bytes()).hexdigest();out=P(sys.argv[1]);r=json.loads((out/'Q1-render-receipt.json').read_text());s=json.loads((out/'Q1-source-receipt.json').read_text());q=json.loads((out/'source-base-receipt.json').read_text());t=json.loads((out/'source-texture-receipt.json').read_text());W,HH=1280,720
assert r['terminal']=='Q1_NATIVE_HDR_FILTER_PENDING_INDEPENDENT_AUDIT' and s['terminal']=='PASS_Q1_FROZEN_NATIVE_SOURCE_MASKS_ONLY' and r['selectedVariant']==s['selectedVariant']=='DINING128_B_ONLY' and r['sourceUnchangedExact'] and r['sourceFingerprint']==s['sourceFingerprint']
assert r['sourceMaskReceiptSHA']==H(out/'Q1-source-receipt.json') and s['sourceRoleReceiptSHA']==H(out/'source-base-receipt.json') and s['sourceMaskSHA']==H(out/'source-base-masks.npz') and s['textureReceiptSHA']==H(out/'source-texture-receipt.json') and s['texturePairsSHA']==H(out/'source-texture-pairs.npy')
assert all(H(out/f)==v for f,v in r['files'].items()) and all(H(f)==v for f,v in r['executables'].items())
assert r['settings']['resolution']==[W,HH,100] and r['settings']['samples']==32 and r['settings']['seed']==17 and not r['settings']['denoise'] and not r['settings']['adaptive']
z=np.load(out/'source-base-masks.npz',allow_pickle=False);assert all(hashlib.sha256(z[k].tobytes()).hexdigest()==v for k,v in q['sourceFieldsSHA'].items());assert all(q['gates'].values()) and t['terminal']=='PASS_Q1_FROZEN_SOURCE_TEXTURE_PAIRS'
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
la,lb=pfm('raw.pfm'),pfm('filtered.pfm');assert np.array_equal(la,exr('raw.exr'))
A,B=png('A0.png'),png('B.png');assert np.array_equal(A,png('A0-direct.png')) and np.array_equal(A,png('A1.png')) and int(np.abs(A.astype(int)-png('raw.png').astype(int)).max())<=2
assert not np.array_equal(la,lb) and not np.array_equal(A,B)
c=json.loads((out/'capture-gate.json').read_text());f=json.loads((out/'filter-receipt.json').read_text());assert c['terminal']=='PASS_NATIVE_EXR_PFM_EXACT' and c['rawEXRSHA']==H(out/'raw.exr') and c['rawPFMSHA']==H(out/'raw.pfm') and f['terminal']=='PASS_FLOAT_ONLY' and f['rawPFMSHA']==H(out/'raw.pfm') and f['filteredPFMSHA']==H(out/'filtered.pfm') and f['noGuidesNoClamp']
def luma(a):return a.astype(np.float64)@np.array([.2126,.7152,.0722])
a,b=luma(A),luma(B);u,v=luma(la),luma(lb)
g={};rows={}
def clip(x):return {'high':float((x>250).mean()),'low':float((x<1).mean())}
def role(k,sel):
 assert sel.any();ca,cb=clip(a[sel]),clip(b[sel]);mean=float(b[sel].mean()-a[sel].mean());rat=float(v[sel].mean()/u[sel].mean()) if u[sel].mean()>0 else None
 rows[k]={'pixels':int(sel.sum()),'meanDeltaDN':mean,'linearMeanRatio':rat,'A0Clip':ca,'BClip':cb}
 g[k]=abs(mean)<=3 and rat is not None and .8<=rat<=1.25 and all(cb[x]<=.01 and cb[x]-ca[x]<=.005 for x in ca)
for k,n in q['roleCounts'].items():
 if k=='glass':
  assert n>=100;sel=z['glass']>0;assert int(sel.sum())==n;role('glass',sel);h=float(np.percentile(b[sel],95)-np.percentile(a[sel],95));rows['glass']['p95HighlightDeltaDN']=h;g['glassHighlight']=abs(h)<=6
 elif n>=400:
  sel=z['role-'+k]>0;assert int(sel.sum())==n;role(k,sel)
def hp(x):return x[1:-1,1:-1]-(x[1:-1,:-2]+x[1:-1,2:]+x[:-2,1:-1]+x[2:,1:-1])/4
ha,hb=hp(a),hp(b)
for k,n in q['flatCounts'].items():
 if n<400:continue
 sel=(z['flat-'+k]>0)[1:-1,1:-1];assert int(sel.sum())==n
 def mad(x):v=x[sel];return float(np.median(abs(v-np.median(v))))
 ma,mb=mad(ha),mad(hb);g['flat-'+k]=mb<=.8*ma if ma else mb==0;rows['flat-'+k]={'A0MAD':ma,'BMAD':mb,'ratio':mb/ma if ma else None}
for k,n in q['edgePairCounts'].items():
 xy=z['edge-'+k];assert xy.shape==(n,6,2) and n>=24
 pa=a[xy[:,:,0],xy[:,:,1]].mean(axis=0);pb=b[xy[:,:,0],xy[:,:,1]].mean(axis=0);da=np.diff(pa);db=np.diff(pb)
 i=int(np.argmax(abs(da)));j=int(np.argmax(abs(db)));x=float(da[i]);y=float(db[j]);ra=abs(y/x)if x else None
 # Source inside-to-outside orientation fixed; A0 strongest signed gradient before B comparison.
 g['edge-'+k]=abs(x)>=3 and ra is not None and ra>=.8 and x*y>0 and abs(i-j)<=1
 rows['edge-'+k]={'A0Profile':pa.tolist(),'BProfile':pb.tolist(),'A0Gradient':x,'BGradient':y,'gradientRatio':ra,'displacementPx':abs(i-j),'pairs':n}
xy=np.load(out/'source-texture-pairs.npy',allow_pickle=False);assert xy.shape==(t['pairs'],2,2) and len(xy)>=400
def contrast(x):return float((x[xy[:,0,0],xy[:,0,1]]-x[xy[:,1,0],xy[:,1,1]]).mean())
x,y=contrast(a),contrast(b);g['sourceFloorTexture']=x>=2 and y/x>=.8;rows['sourceFloorTexture']={'A0SignedContrast':x,'BSignedContrast':y,'ratio':y/x if x else None,'pairs':len(xy)}
ca,cb=clip(a),clip(b);g['wholeClip']=all(cb[x]<=.01 and cb[x]-ca[x]<=.005 for x in ca);rows['wholeClip']={'A0':ca,'B':cb}
ok=all(g.values());q={'terminal':'PASS_Q1_WHOLE_ROOM_TECHNICAL_ONLY_VISUAL_REVIEW_REQUIRED'if ok else'HOLD_Q1_WHOLE_ROOM_STRICT_OPTICAL_GATES','gates':g,'metrics':rows,'sourceRawFloatsAndDisplayExact':True,'sourceGeometryUnchanged':True,'scope':'new whole-room source-specific filter only, no old raster transplant, no visual/AAA or video approval; all prior HOLDs preserved'}
(out/'comparison.json').write_text(json.dumps(q,indent=2)+'\n');print(json.dumps(q,indent=2));sys.exit(0 if ok else 2)
