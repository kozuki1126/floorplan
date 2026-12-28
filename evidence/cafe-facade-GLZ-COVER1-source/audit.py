"""Independent CAFÉ GLZ-COVER1 native raw source controls; never renders."""
import json,hashlib,pathlib,struct,subprocess,sys
import numpy as np
from PIL import Image
P=pathlib.Path;H=lambda p:hashlib.sha256(P(p).read_bytes()).hexdigest();out=P(sys.argv[1]);mode=sys.argv[2];W,HH=1280,720
r=json.loads((out/'glz-render-receipt.json').read_text());q=json.loads((out/'source-base-receipt.json').read_text());m=json.loads((out/'native-pane-probe.json').read_text());S=P('/tmp/cafe-facade-GLZ-COVER1-source/static.json');assert H(S)=='c2c8410de0c37ffc09aaf5ab5849ad6e99de2e020be63c198e36ad7eef22b2cd';S=json.loads(S.read_text())
assert r['selectedVariant']=='DINING128_B_ONLY' and q['gates']=={'opaqueRoles':True,'flatRoles':False,'edgeGroups':True,'glass':True} and m['terminal']=='PASS_CAFE_GLZ_NATIVE_SOCKET_RAYS_CLONE_RESTORE_ONLY' and all(m['gates'].values())
assert r['nativeProbeSHA']==H(out/'native-pane-probe.json') and r['sourceMaskSHA']==H(out/'source-base-masks.npz') and r['sourceRoleReceiptSHA']==H(out/'source-base-receipt.json') and r['sourceShapeSHA']==m['sourceShapeSHA'] and r['geometryWithoutSlotsSHA']==m['geometryWithoutSlotsSHA']
z=np.load(out/'source-base-masks.npz',allow_pickle=False);assert all(hashlib.sha256(z[k].tobytes()).hexdigest()==v for k,v in q['sourceFieldsSHA'].items())
assert r['settings']['resolution']==[1280,720,100] and r['settings']['samples']==32 and r['settings']['seed']==17 and not r['settings']['denoise'] and not r['settings']['adaptive']
def png(p):
 a=np.asarray(Image.open(out/p).convert('RGB'));assert a.shape==(HH,W,3);return a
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
 f='/usr/bin/ffmpeg';assert H(f)=='51ed6e2755d9e0a99607670e0783784be02bde417c933e7fc41ec5693b450983';raw=subprocess.check_output([f,'-v','error','-threads','1','-i',str(p),'-frames:v','1','-f','rawvideo','-pix_fmt','gbrpf32le','-']);a=np.frombuffer(raw,dtype='<f4').reshape(3,HH,W)[[2,0,1]].transpose(1,2,0).copy();assert np.isfinite(a).all() and a.min()>=0;return a
def luma(a):return a.astype(np.float64)@np.array([.2126,.7152,.0722])
imgs={};floats={}
for arm in r['arms']:
 k=arm['arm'];assert H(out/(k+'.png'))==arm['pngSHA'] and H(out/(k+'.exr'))==arm['exrSHA'] and arm['geometrySHA']==r['geometryWithoutSlotsSHA'];imgs[k]=png(k+'.png');floats[k]=exr(k+'.exr')
assert r['arms'][0]['digest']==r['sourceFingerprint']
old=P('/tmp/cafe-whole-room-HDR-Q2-actual');qq=P(old/'Q2-receipt.json');assert H(qq)=='5daa0e8eb98f497b44565a0e95c1d1d4410e511956727c483821f1a32e9c7890';oldr=json.loads(qq.read_text());assert r['sourceFingerprint']==oldr['sourceFingerprint'] and r['settings']==oldr['fixedSettings']
historical=old/'seed-17';assert H(historical/'raw.png')==oldr['arms'][0]['files']['raw.png'] and H(historical/'raw.exr')==oldr['arms'][0]['files']['raw.exr']
# Same native source/raster/sample/seed direct raw historical, not prior filtered or display route.
out0=out;out=historical;Aold,Lold=png('raw.png'),exr('raw.exr');out=out0;rgb=bool(np.array_equal(imgs['A0'],Aold));lin=bool(np.array_equal(floats['A0'],Lold))
if mode=='A0':
 assert list(imgs)==['A0'];res={'terminal':'PASS_CAFE_GLZ_HISTORICAL_NATIVE_RAW_RGB0_LINEAR0'if rgb and lin else'HOLD_CAFE_GLZ_HISTORICAL_A0_RAW_MISMATCH','rgbExact':rgb,'linearExact':lin};(out/'A0-native-format.json').write_text(json.dumps(res,indent=2)+'\n');sys.exit(0 if rgb and lin else 2)
assert mode in ('B','final') and rgb and lin and r['originalSourceRestoredExact'] and r['arms'][1]['digest']!=r['sourceFingerprint'] and r['candidateEvidence']==m['candidateEvidence']
A,B=imgs['A0'],imgs['B'];LA,LB=floats['A0'],floats['B'];a,b,u,v=map(luma,(A,B,LA,LB));d=b-a;assert not np.array_equal(A,B)and not np.array_equal(LA,LB)
g={};rows={}
def clip(x):return {'high':float((x>250).mean()),'low':float((x<1).mean())}
def summary(sel):
 ca,cb=clip(a[sel]),clip(b[sel]);return {'pixels':int(sel.sum()),'meanDeltaDN':float(d[sel].mean()),'meanAbsDeltaDN':float(abs(d[sel]).mean()),'linearMeanRatio':float(v[sel].mean()/u[sel].mean()) if u[sel].mean()>0 else None,'A0Clip':ca,'BClip':cb,'p95DeltaDN':float(np.percentile(b[sel],95)-np.percentile(a[sel],95))}
def clipok(x):return all(x['BClip'][k]<.01 and x['BClip'][k]-x['A0Clip'][k]<=.005 for k in x['A0Clip'])
def control(k,t,glass=False):
 x=summary(t);rows[k]=x;j=x['linearMeanRatio'];g[k]=abs(x['meanDeltaDN'])<=3 and j is not None and .8<=j<=1.25 and clipok(x) and (not glass or abs(x['p95DeltaDN'])<=6)
t=(z['ownerMaterial']==S['selectedOwner']['ownerMaterialId'])&(z['glass']>0);assert int(t.sum())==5358 and hashlib.sha256(t.astype('u1').tobytes()).hexdigest()==S['selectedPureMaskSHA']==m['actualTargetMaskSHA'];x=summary(t);rows['targetPane']=x;g['targetOpticalEffect']=x['meanAbsDeltaDN']>=4;g['targetClip']=clipok(x);g['targetFiniteNativeFloat']=bool(np.isfinite(LA[t]).all()and np.isfinite(LB[t]).all()and LA[t].min()>=0 and LB[t].min()>=0)
for k,x in m['controlPaneMasks'].items():
 sel=(z['ownerMaterial']==int(k))&(z['glass']>0);assert int(sel.sum())==x['pixels'] and hashlib.sha256(sel.astype('u1').tobytes()).hexdigest()==x['maskSHA'] and not(sel&t).any();control('otherPane-'+k,sel,True)
for k in ('floor','ceiling','wall','checkout','table','chair'):
 t0=z['role-'+k]>0;assert int(t0.sum())==q['roleCounts'][k];control(k,t0)
for k,n in q['edgePairCounts'].items():
 xy=z['edge-'+k];assert xy.shape==(n,6,2);pa=a[xy[:,:,0],xy[:,:,1]].mean(0);pb=b[xy[:,:,0],xy[:,:,1]].mean(0);da,db=np.diff(pa),np.diff(pb);i,j=int(np.argmax(abs(da))),int(np.argmax(abs(db)));x,y=float(da[i]),float(db[j]);ratio=abs(y/x)if x else None
 g['edge-'+k]=abs(x)>=3 and ratio is not None and ratio>=.8 and x*y>0 and abs(i-j)<=1;rows['edge-'+k]={'A0SignedGradient':x,'BGradient':y,'ratio':ratio,'displacementPx':abs(i-j)}
ca,cb=clip(a),clip(b);rows['wholeClip']={'A0':ca,'B':cb};g['wholeClip']=all(cb[k]<.01 and cb[k]-ca[k]<=.005 for k in ca)
if mode=='final':
 assert list(imgs)==['A0','B','A1'] and r['terminal']=='GLZ_COVER1_ACTUAL_COMPARE_PENDING' and r['arms'][2]['digest']==r['sourceFingerprint'];g['A0A1DecodedRGB0Linear0']=bool(np.array_equal(A,imgs['A1'])and np.array_equal(LA,floats['A1']))
else:assert list(imgs)==['A0','B']
ok=all(g.values());term=('PASS_CAFE_GLZ_LOCAL_COVERAGE_ONLY_VISUAL_REVIEW_REQUIRED'if mode=='final'else'PASS_CAFE_GLZ_B_OPTICAL_ONLY_A1_PENDING')if ok else'HOLD_CAFE_GLZ_STRICT_OPTICAL_AND_ROOM_CONTROLS'
res={'terminal':term,'gates':g,'metrics':rows,'sourceGeometryAndMasksExact':True,'historicalA0DecodedExact':True,'scope':'single architectural continuous pane coverage hypothesis only, no broader source/lighting/material/AAA/video adoption'}
(out/('comparison.json'if mode=='final'else'B-optical.json')).write_text(json.dumps(res,indent=2)+'\n');print(json.dumps(res,indent=2));sys.exit(0 if ok else 2)
