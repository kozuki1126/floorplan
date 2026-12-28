"""Independent native 1280×200 crop optical audit; no image resampling or renderer."""
import json,hashlib,pathlib,sys,struct,subprocess
import numpy as np
from PIL import Image
P=pathlib.Path;H=lambda p:hashlib.sha256(P(p).read_bytes()).hexdigest();OUT=P(sys.argv[2]);mode=sys.argv[1];REF=P('/tmp/cafe-oak-newrig-CROP1-probe-actual')
assert H(REF/'source-mask-receipt.json')=='58ed8feeee538843ac6c5e8a340a5c6147511fc7d6832b621828de26574d3f46' and H(REF/'frozen-crop-source-masks.npz')=='067e5a8f517ccef42274e8782c77b35f7964a4ab0d0e30f796cb8c7b47f44216'
q=json.loads((REF/'source-mask-receipt.json').read_text());r=json.loads((OUT/'crop-render-receipt.json').read_text());assert q['terminal']=='PASS_REVAL_CROP1_SOURCE_MASKS_ONLY' and all(q['gates'].values()) and r['sourceProbeReceiptSHA']==H(REF/'source-mask-receipt.json') and r['sourceProbeMaskSHA']==H(REF/'frozen-crop-source-masks.npz') and r['freshMaskSHA']==H(OUT/'frozen-crop-source-masks.npz') and r['sourceShapeSHA']==q['sourceGeometrySHA'] and r['cropResolution']==[1280,200]
z=np.load(OUT/'frozen-crop-source-masks.npz',allow_pickle=False);assert all(hashlib.sha256(z[k].tobytes()).hexdigest()==v for k,v in q['fieldSHA'].items())
def image(p):
 x=np.asarray(Image.open(p).convert('RGB'));assert x.shape==(200,1280,3);return x
def exr(p):
 with p.open('rb') as f:
  assert f.read(4)==bytes.fromhex('762f3101');version=struct.unpack('<I',f.read(4))[0];assert version&255==2
  def nul():
   b=bytearray()
   while True:
    c=f.read(1);assert c
    if c==bytes(1):return bytes(b)
    b.extend(c)
  attrs={}
  while (n:=nul()):
   typ=nul();sz=struct.unpack('<I',f.read(4))[0];assert sz<1_000_000;attrs[n]=(typ,f.read(sz))
 dw=struct.unpack('<4i',attrs[b'dataWindow'][1]);display=struct.unpack('<4i',attrs[b'displayWindow'][1])
 # Canonical native crop-local EXR; no padded full-window decode or arbitrary slice.
 assert dw==display==(0,0,1279,199),(dw,display)
 ch=attrs[b'channels'][1];i=0;names=[]
 while ch[i]:
  j=ch.index(0,i);n=ch[i:j];assert struct.unpack_from('<i',ch,j+1)[0]==2;names.append(n);i=j+17
 assert sorted(names)==[b'B',b'G',b'R']
 ff='/usr/bin/ffmpeg';assert H(ff)=='51ed6e2755d9e0a99607670e0783784be02bde417c933e7fc41ec5693b450983'
 raw=subprocess.check_output([ff,'-v','error','-threads','1','-i',str(p),'-frames:v','1','-f','rawvideo','-pix_fmt','gbrpf32le','-'])
 a=np.frombuffer(raw,dtype='<f4').reshape(3,200,1280)[[2,0,1]].transpose(1,2,0);assert np.isfinite(a).all() and a.min()>=0;return a
def luma(v):return v.astype(np.float64)@np.array([.2126,.7152,.0722])
img={};lin={}
for row in r['arms']:
 name=row['arm'];a=OUT/(name+'.png');b=OUT/(name+'.exr');assert H(a)==row['pngSHA'] and H(b)==row['exrSHA'] and row['geometrySHA']==r['sourceShapeSHA'];img[name]=image(a);lin[name]=exr(b)
assert r['arms'][0]['digest']==r['originalCombinedDigest']==q['sourceFingerprint']
if mode=='A0':
 assert list(img)==['A0'];(OUT/'A0-native-format.json').write_text(json.dumps({'terminal':'PASS_CROP1_A0_NATIVE_RGB_FORMAT','actualPNGShape':[200,1280,3],'actualEXRFloatRGBShape':[200,1280,3],'scope':'new own crop control; no prior raster equality claim'},indent=2)+'\n');sys.exit(0)
assert mode in ('B','final') and r['originalSourceRestoredExact'] and r['candidateEvidence']==q['candidateEvidence'] and r['arms'][1]['digest']!=r['originalCombinedDigest']
a,b=luma(img['A0']),luma(img['B']);la,lb=luma(lin['A0']),luma(lin['B']);d=b-a
def mask(k):t=z[k]>0;assert int(t.sum())==q['counts'][k];return t
br,da=mask('bright'),mask('dark');bm,dm=float(d[br].mean()),float(d[da].mean())
values=[float(d[mask(f'{i}-high')].mean()-d[mask(f'{i}-low')].mean())for i in range(len(q['groups']))];n=sum(x>=2 for x in values)
M={'brightDeltaDN':bm,'darkDeltaDN':dm,'brightDarkGapDN':bm-dm,'withinBoardDeltaDN':values,'withinBoardPassCount':n,'withinBoardTotal':len(values)}
g={'bright':bm>=2,'dark':dm<=-2,'gap':bm-dm>=4,'boardGroups80pct':n*5>=4*len(values)}
def contrast(v,k):return float(v[mask(k+'Neighbor')].mean()-v[mask(k+'Joint')].mean())
oa,ob,na,nb=contrast(a,'old'),contrast(b,'old'),contrast(a,'new'),contrast(b,'new');M['joints']={'A0Old':oa,'BOld':ob,'A0New':na,'BNew':nb,'oldReduction':oa-ob,'newGain':nb-na};g.update({'oldSourceContrast':oa>=2,'newCandidateContrast':nb>=2,'oldRelocationReduction':oa-ob>=2,'newRelocationGain':nb-na>=2})
t=z['roles']==1;assert int(t.sum())==q['roleCounts']['FOH'];v={'pixels':int(t.sum()),'meanDeltaDN':float(d[t].mean()),'linearMeanRatio':float(lb[t].mean()/la[t].mean())};M['target']=v;g['targetMean']=abs(v['meanDeltaDN'])<=3 and .95<=v['linearMeanRatio']<=1.05;M['clip']=float((b>250).mean());g['clip']=M['clip']<.01
assert q['roleCounts']['kitchenFloor']==0 and not q['kitchenVisualControl'];M['kitchen']='outside crop; source material exact only, no visual claim';M['room']='not a full image or video, exact source graph only'
if mode=='final':
 assert list(img)==['A0','B','A1'] and r['terminal']=='CROP1_ACTUAL_COMPARE_PENDING' and r['arms'][2]['digest']==r['originalCombinedDigest'];g['A0A1DecodedRGB0Linear0']=bool(np.array_equal(img['A0'],img['A1'])and np.array_equal(lin['A0'],lin['A1']))
else:assert list(img)==['A0','B']
ok=all(g.values());terminal=('PASS_CROP1_LOCAL_MATERIAL_ONLY_VISUAL_REVIEW_REQUIRED'if mode=='final' else'PASS_CROP1_B_OPTICAL_ONLY_A1_PENDING')if ok else'HOLD_CROP1_STRICT_LOCAL_OPTICAL_GATES'
res={'terminal':terminal,'gates':g,'metrics':M,'sourceGeometryAndMasksExact':True,'sourceRestoredExact':True,'scope':'native crop material appearance only under current authored light; prior overall CG/REVAL1 HOLD unchanged; no whole-room, kitchen visual, video or adoption claim'}
(OUT/('comparison.json'if mode=='final'else'B-optical.json')).write_text(json.dumps(res,indent=2)+'\n');print(json.dumps(res,indent=2));sys.exit(0 if ok else 2)
