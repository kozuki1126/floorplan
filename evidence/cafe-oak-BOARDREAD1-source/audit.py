"""Independent whole 720p board-scale native raw material audit; never renders."""
import json,hashlib,pathlib,struct,subprocess,sys
import numpy as np
from PIL import Image
P=pathlib.Path;H=lambda p:hashlib.sha256(P(p).read_bytes()).hexdigest();out=P(sys.argv[1]);mode=sys.argv[2];W,HH=1280,720
r=json.loads((out/'board-render-receipt.json').read_text());q=json.loads((out/'source-base-receipt.json').read_text());m=json.loads((out/'board-mask-receipt.json').read_text())
assert r['selectedVariant']=='DINING128_B_ONLY' and r['priorQ2HOLD'] and r['priorQ1FlatHOLD'] and q['gates']=={'opaqueRoles':True,'flatRoles':False,'edgeGroups':True,'glass':True} and m['terminal']=='PASS_BOARDREAD1_EXACT_38_SOURCE_GROUPS'
assert r['boardMaskReceiptSHA']==H(out/'board-mask-receipt.json') and r['boardMaskSHA']==H(out/'board-masks.npz') and r['sourceRoleReceiptSHA']==H(out/'source-base-receipt.json') and r['sourceRoleMaskSHA']==H(out/'source-base-masks.npz')
ref=P('/tmp/cafe-oak-BOARDREAD1-source/source-mask-preflight/board-mask-receipt.json');assert H(ref)=='de992ed345f922b876596a6b53da21a28eb9e4cd67136633aa8f9f111c73af19';ref=json.loads(ref.read_text());assert m['groups']==ref['groups'] and m['fieldSHA']==ref['fieldSHA'] and m['pooledPixels']=={'bright':15506,'dark':16498}
z=np.load(out/'source-base-masks.npz',allow_pickle=False);gmask=np.load(out/'board-masks.npz',allow_pickle=False);assert all(hashlib.sha256(z[k].tobytes()).hexdigest()==v for k,v in q['sourceFieldsSHA'].items()) and all(hashlib.sha256(gmask[k].tobytes()).hexdigest()==v for k,v in m['fieldSHA'].items())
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
 k=arm['arm'];assert H(out/(k+'.png'))==arm['pngSHA'] and H(out/(k+'.exr'))==arm['exrSHA'] and arm['geometrySHA']==r['sourceShapeSHA'];imgs[k]=png(k+'.png');floats[k]=exr(k+'.exr')
assert r['arms'][0]['digest']==r['rowphaseControlDigest']
if mode=='A0':
 assert list(imgs)==['A0'];(out/'A0-native-format.json').write_text(json.dumps({'terminal':'PASS_BOARDREAD1_A0_NATIVE_FULL_RAW_FORMAT','scope':'fresh rowphase-lit control, no old source raw equality claim','imageShape':[720,1280,3]},indent=2)+'\n');sys.exit(0)
assert mode in ('B','final') and r['rowphaseControlRestoredExact'] and r['arms'][1]['digest']!=r['rowphaseControlDigest'] and r['figureEvidence']['atlasFloatRGBA_SHA']=='a8ed93b612761e067a9c6992f3b216b359baa636dced41069ef132db9b971854'
A,B=imgs['A0'],imgs['B'];LA,LB=floats['A0'],floats['B'];a,b,u,v=map(luma,(A,B,LA,LB));delta=b-a;assert not np.array_equal(A,B) and not np.array_equal(LA,LB)
g={};rows={}
br=gmask['bright']>0;da=gmask['dark']>0;assert int(br.sum())==15506 and int(da.sum())==16498 and not(br&da).any()
bm,dm=float(delta[br].mean()),float(delta[da].mean());g.update({'pooledBright':bm>=2,'pooledDark':dm<=-2,'pooledGap':bm-dm>=4});rows['pooled']={'brightDeltaDN':bm,'darkDeltaDN':dm,'gapDN':bm-dm}
for k in ('bright','dark'):
 rr=[]
 for rec in m['groups']:
  if rec['class']!=k:continue
  key=f"{k}-{rec['row']}-{rec['board']}";t=gmask[key]>0;assert int(t.sum())==rec['pixels'] and hashlib.sha256(gmask[key].tobytes()).hexdigest()==rec['sourceMaskSHA'];x=float(delta[t].mean());rr.append({'row':rec['row'],'board':rec['board'],'pixels':rec['pixels'],'deltaDN':x,'pass':x>=1 if k=='bright'else x<=-1})
 assert len(rr)==19;cnt=sum(x['pass']for x in rr);g[k+'Board75pct']=cnt*4>=3*len(rr);rows[k+'BoardGroups']={'count':len(rr),'passing':cnt,'rows':rr}
def summary(sel):return {'pixels':int(sel.sum()),'meanDeltaDN':float(delta[sel].mean()),'linearMeanRatio':float(v[sel].mean()/u[sel].mean())}
t=gmask['foh']>0;assert int(t.sum())==132778;rr=summary(t);rows['foh']=rr;g['fohMean']=abs(rr['meanDeltaDN'])<=3 and .95<=rr['linearMeanRatio']<=1.05
# Visible pure kitchen floor and all other fixed source roles; actual geometry masks frozen pre-candidate.
kit=(z['role-floor']>0)&(z['floorXY'][:,:,1]>=8.25);assert kit.sum()>=200 and not(kit&t).any()
controls={'kitchenFloor':kit}
for k in ('ceiling','wall','checkout','table','chair','glass'):
 t0=z['glass']>0 if k=='glass'else z['role-'+k]>0;assert int(t0.sum())==q['roleCounts'][k];controls[k]=t0
for k,t0 in controls.items():
 rr=summary(t0);rows[k]=rr;g[k]=abs(rr['meanDeltaDN'])<=3 and .8<=rr['linearMeanRatio']<=1.25
t0=controls['glass'];x=float(np.percentile(b[t0],95)-np.percentile(a[t0],95));rows['glass']['p95DeltaDN']=x;g['glassHighlight']=abs(x)<=6
for k,n in q['edgePairCounts'].items():
 xy=z['edge-'+k];assert xy.shape==(n,6,2);pa=a[xy[:,:,0],xy[:,:,1]].mean(0);pb=b[xy[:,:,0],xy[:,:,1]].mean(0);da0,db=np.diff(pa),np.diff(pb);i,j=int(np.argmax(abs(da0))),int(np.argmax(abs(db)));x,y=float(da0[i]),float(db[j]);ratio=abs(y/x)if x else None
 g['edge-'+k]=abs(x)>=3 and ratio is not None and ratio>=.8 and x*y>0 and abs(i-j)<=1;rows['edge-'+k]={'A0SignedGradient':x,'BGradient':y,'ratio':ratio,'displacementPx':abs(i-j)}
def clip(x):return {'high':float((x>250).mean()),'low':float((x<1).mean())}
ca,cb=clip(a),clip(b);rows['wholeClip']={'A0':ca,'B':cb};g['wholeClip']=all(cb[k]<.01 and cb[k]-ca[k]<=.005 for k in ca)
if mode=='final':
 assert list(imgs)==['A0','B','A1'] and r['terminal']=='BOARDREAD1_ACTUAL_COMPARE_PENDING' and r['originalSourceRestoredExact'] and r['arms'][2]['digest']==r['rowphaseControlDigest'];g['A0A1DecodedRGB0Linear0']=bool(np.array_equal(A,imgs['A1']) and np.array_equal(LA,floats['A1']))
else:assert list(imgs)==['A0','B']
ok=all(g.values());term=('PASS_BOARDREAD1_LOCAL_BOARD_SCALE_ONLY_VISUAL_REVIEW_REQUIRED'if mode=='final'else'PASS_BOARDREAD1_B_OPTICAL_ONLY_A1_PENDING')if ok else'HOLD_BOARDREAD1_STRICT_LOCAL_BOARD_AND_SOURCE_CONTROLS'
res={'terminal':term,'gates':g,'metrics':rows,'sourceMasksAndGeometryExact':True,'priorQ2HOLD':True,'priorQ1FlatHOLD':True,'scope':'whole native 720p board-scale local material cue only; no denoise, no fine grain/AAA/lighting/video adoption'}
(out/('comparison.json'if mode=='final'else'B-optical.json')).write_text(json.dumps(res,indent=2)+'\n');print(json.dumps(res,indent=2));sys.exit(0 if ok else 2)
