"""Q2 two-seed exact whole-room independent optical and stochastic audit. No renderer."""
import json,hashlib,pathlib,struct,subprocess,sys
import numpy as np
from PIL import Image
P=pathlib.Path;H=lambda p:hashlib.sha256(P(p).read_bytes()).hexdigest()
ROOT=P(sys.argv[1]);MODE=sys.argv[2];W,HH=1280,720;tex=P('/tmp/cafe-whole-room-HDR-Q2-source/texture-admission')
r=json.loads((ROOT/'Q2-receipt.json').read_text());q=json.loads((ROOT/'source-base-receipt.json').read_text());t=json.loads((tex/'source-texture-receipt.json').read_text())
assert r['selectedVariant']=='DINING128_B_ONLY' and r['priorQ1Terminal']=='HOLD_Q1_SOURCE_ROLE_GEOMETRY' and not r['priorQ1FlatRoleGate'] and q['gates']=={'opaqueRoles':True,'flatRoles':False,'edgeGroups':True,'glass':True}
assert r['sourceRoleReceiptSHA']==H(ROOT/'source-base-receipt.json') and r['sourceMaskSHA']==H(ROOT/'source-base-masks.npz') and r['textureReceiptSHA']==H(tex/'source-texture-receipt.json') and r['texturePairsSHA']==H(tex/'source-texture-pairs.npy')
assert H(tex/'source-texture-pairs.npy')=='21376de5100a5cea8da560e0a7c77488a1e7e65694109f4693907587afe29134' and H(tex/'source-texture-receipt.json')=='4184cf1a175497d9b95e2e0d08fa379fccc58dd9d65abdda0205cf1076c3af02'
z=np.load(ROOT/'source-base-masks.npz',allow_pickle=False);assert all(hashlib.sha256(z[k].tobytes()).hexdigest()==v for k,v in q['sourceFieldsSHA'].items())
assert all(H(f)==v for f,v in r['executables'].items())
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
def load(seed):
 global out
 out=ROOT/f'seed-{seed}';arm=next(x for x in r['arms']if x['seed']==seed)
 assert arm['sourceUnchangedExact'] and arm['settings']=={**r['fixedSettings'],'seed':seed} and all(H(out/f)==v for f,v in arm['files'].items())
 la,lb=pfm('raw.pfm'),pfm('filtered.pfm');assert np.array_equal(la,exr('raw.exr'))
 A,B=png('A0.png'),png('B.png');assert np.array_equal(A,png('A0-direct.png')) and np.array_equal(A,png('A1.png')) and int(np.abs(A.astype(int)-png('raw.png').astype(int)).max())<=2
 assert not np.array_equal(la,lb) and not np.array_equal(A,B)
 c=json.loads((out/'capture-gate.json').read_text());f=json.loads((out/'filter-receipt.json').read_text());assert c['terminal']=='PASS_NATIVE_EXR_PFM_EXACT' and c['rawEXRSHA']==H(out/'raw.exr') and c['rawPFMSHA']==H(out/'raw.pfm') and f['terminal']=='PASS_FLOAT_ONLY' and f['rawPFMSHA']==H(out/'raw.pfm') and f['filteredPFMSHA']==H(out/'filtered.pfm') and f['noGuidesNoClamp']
 return A,B,la,lb
def luma(a):return a.astype(np.float64)@np.array([.2126,.7152,.0722])
def optics(seed):
 A,B,la,lb=load(seed)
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
 for k,n in q['edgePairCounts'].items():
  xy=z['edge-'+k];assert xy.shape==(n,6,2) and n>=24
  pa=a[xy[:,:,0],xy[:,:,1]].mean(axis=0);pb=b[xy[:,:,0],xy[:,:,1]].mean(axis=0);da=np.diff(pa);db=np.diff(pb)
  i=int(np.argmax(abs(da)));j=int(np.argmax(abs(db)));x=float(da[i]);y=float(db[j]);ra=abs(y/x)if x else None
  # Source inside-to-outside orientation fixed; A0 strongest signed gradient before B comparison.
  g['edge-'+k]=abs(x)>=3 and ra is not None and ra>=.8 and x*y>0 and abs(i-j)<=1
  rows['edge-'+k]={'A0Profile':pa.tolist(),'BProfile':pb.tolist(),'A0Gradient':x,'BGradient':y,'gradientRatio':ra,'displacementPx':abs(i-j),'pairs':n}
 xy=np.load(tex/'source-texture-pairs.npy',allow_pickle=False);assert xy.shape==(t['pairs'],2,2) and len(xy)>=400
 def contrast(x):return float((x[xy[:,0,0],xy[:,0,1]]-x[xy[:,1,0],xy[:,1,1]]).mean())
 x,y=contrast(a),contrast(b);g['sourceFloorTexture']=x>=2 and y/x>=.8;rows['sourceFloorTexture']={'A0SignedContrast':x,'BSignedContrast':y,'ratio':y/x if x else None,'pairs':len(xy)}
 ca,cb=clip(a),clip(b);g['wholeClip']=all(cb[x]<=.01 and cb[x]-ca[x]<=.005 for x in ca);rows['wholeClip']={'A0':ca,'B':cb}
 ok=all(g.values());res={'terminal':'PASS_Q2_SEED_OPTICAL_ONLY'if ok else'HOLD_Q2_SEED_STRICT_OPTICAL_GATES','seed':seed,'gates':g,'metrics':rows,'sourceRawFloatsAndDisplayExact':True,'sourceGeometryUnchanged':True,'scope':'Q2 remaining Q1 optical thresholds exact; original Q1 flat estimator HOLD not rescored here'}
 return res,(A,B,la,lb)
if MODE in ('17','18'):
 seed=int(MODE);v,_=optics(seed);(ROOT/f'seed-{seed}'/'optical.json').write_text(json.dumps(v,indent=2)+'\n');print(json.dumps(v,indent=2));sys.exit(0 if v['terminal']=='PASS_Q2_SEED_OPTICAL_ONLY' else 2)
assert MODE=='final' and r['terminal']=='Q2_TWO_SEED_ACTUAL_PENDING_STOCHASTIC_AUDIT' and [x['seed']for x in r['arms']]==[17,18]
p17,arr17=optics(17);p18,arr18=optics(18)
for seed,p in ((17,p17),(18,p18)):
 assert p['terminal']=='PASS_Q2_SEED_OPTICAL_ONLY' and p==json.loads((ROOT/f'seed-{seed}'/'optical.json').read_text())
A,B,LA,LB=arr17;C,D,LC,LD=arr18;assert not np.array_equal(A,C) and not np.array_equal(LA,LC)
a,b,u,v=map(luma,(A,B,LA,LB));c,d,w,x=map(luma,(C,D,LC,LD))
def ratio(n,d):return n/d if d>0 else (0. if n==0 else None)
rows={};g={};passes=[]
for k,n in q['roleCounts'].items():
 if k=='glass' or n<400:continue
 sel=z['role-'+k]>0;assert int(sel.sum())==n
 ea=float(np.median(abs(a[sel]-c[sel])));eb=float(np.median(abs(b[sel]-d[sel])));norm=float((u[sel].mean()+w[sel].mean())/2);assert norm>0
 fa=float(np.mean(abs(u[sel]-w[sel]))/norm);fb=float(np.mean(abs(v[sel]-x[sel]))/norm);er=ratio(eb,ea);fr=ratio(fb,fa);stable=float(b[sel].mean()-d[sel].mean())
 rows[k]={'pixels':n,'rawEncodedMedianAbsDN':ea,'filteredEncodedMedianAbsDN':eb,'encodedRatio':er,'rawLinearNormalizedMeanAbs':fa,'filteredLinearNormalizedMeanAbs':fb,'linearRatio':fr,'filteredCrossSeedMeanDeltaDN':stable}
 passes.append(er is not None and fr is not None and er<=.8 and fr<=.8);g[k+'NoIncrease']=er is not None and fr is not None and er<=1 and fr<=1;g[k+'StableMean']=abs(stable)<=3
g['fourOpaqueRolesBothRatios']=sum(passes)>=4;rows['opaqueBothPassCount']=sum(passes)
for k in q['edgePairCounts']:
 m=p17['metrics']['edge-'+k];n=p18['metrics']['edge-'+k];x,y=m['BGradient'],n['BGradient'];ra=min(abs(x),abs(y))/max(abs(x),abs(y))if x and y else 0
 i=int(np.argmax(abs(np.diff(m['BProfile']))));j=int(np.argmax(abs(np.diff(n['BProfile']))));g['edge-'+k]=ra>=.8 and x*y>0 and abs(i-j)<=1;rows['edge-'+k]={'B17Gradient':x,'B18Gradient':y,'ratio':ra,'displacementPx':abs(i-j)}
x=p17['metrics']['sourceFloorTexture']['BSignedContrast'];y=p18['metrics']['sourceFloorTexture']['BSignedContrast'];ra=min(x,y)/max(x,y)if x>0 and y>0 else 0;g['sourceTextureAcrossSeeds']=ra>=.8;rows['sourceTextureAcrossSeeds']={'B17':x,'B18':y,'ratio':ra}
sel=z['glass']>0;rows['glassInterSeedDiagnosticOnly']={'rawEncodedMedianAbsDN':float(np.median(abs(a[sel]-c[sel]))),'filteredEncodedMedianAbsDN':float(np.median(abs(b[sel]-d[sel])))}
ok=all(g.values());res={'terminal':'PASS_Q2_TWO_SEED_STOCHASTIC_LOCAL_ONLY_VISUAL_REVIEW_REQUIRED'if ok else'HOLD_Q2_TWO_SEED_STRICT_STOCHASTIC_GATES','gates':g,'metrics':rows,'sourceGeometryExact':True,'bothSeedOpticalPass':True,'originalQ1FlatGateHOLD':True,'scope':'seed-difference noise proxy, not calibrated truth/whole visual acceptance/video approval'}
(ROOT/'comparison.json').write_text(json.dumps(res,indent=2)+'\n');print(json.dumps(res,indent=2));sys.exit(0 if ok else 2)
