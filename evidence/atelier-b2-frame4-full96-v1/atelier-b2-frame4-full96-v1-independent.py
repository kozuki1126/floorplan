"""Independent B2 frame4 full640 32→96→32 scope; no render."""
from pathlib import Path as P
import json,hashlib,importlib.util,numpy as np
from PIL import Image
O=P('/tmp/atelier-b2-frame4-full96-v1-actual');HIST=P('/tmp/atelier-right2-successor-b2-v2-preview-actual')
H=lambda b:hashlib.sha256(b).hexdigest()
def exact(p,h):b=p.read_bytes();assert H(b)==h;return b
def png(p):
 with Image.open(p)as im:assert im.mode=='RGB'and im.size==(640,360);return np.asarray(im)
def exr(p):
 src=P('/tmp/atelier-u4-guide-source-v1/stream-exr.py');exact(src,'a8967584b359a903662bb1cf61c41672b4fd0a3c52054f7b0f74c25a2bc6b494');s=importlib.util.spec_from_file_location('m',src);m=importlib.util.module_from_spec(s);s.loader.exec_module(m);v=np.empty((360,640,3),np.float32)
 def cb(row,b):v[row:row+len(b)]=b.transpose(0,2,1)
 h=m.stream(p,(640,360),list('RGB'),cb);assert set(h['channels'])==set('RGB')and h['dataWindow']==h['displayWindow']==[0,0,639,359]and np.isfinite(v).all()and v.min()>=0;return v
def hp(a):return float(np.std(a[1:-1,1:-1]-(a[1:-1,:-2]+a[1:-1,2:]+a[:-2,1:-1]+a[2:,1:-1])/4))
def edge(a,coords):
 d=np.arange(-7,8);q=np.array([[a[y,x+j]for j in d]for y,x in coords]).mean(0);c=float(q[:4].mean()-q[-4:].mean());assert c>=10;p=(q-q[-4:].mean())/c
 def cross(t):
  ids=[i for i in range(3,11)if p[i]>=t and p[i+1]<t];assert ids;i=min(ids,key=lambda i:abs(d[i]+.5));return float(d[i]+(p[i]-t)/(p[i]-p[i+1]))
 pos=cross(.5);w=cross(.1)-cross(.9);assert w>0;return {'contrastDN':c,'positionPx':pos,'widthPx':w}
def main():
 out=O/'independent.json';assert not out.exists();q={'terminal':'HOLD_B2_FRAME4_FULL96_LOCAL_QUALITY','wholeQualityAdmission':False,'videoAdmission':False,'nativeMutation':False};g={}
 try:
  r=json.loads((O/'receipt.json').read_bytes());h=json.loads(exact(HIST/'receipt.json','d80e258081748298571f5adde7dff65b80368e7367927916ef65b8215145f021'))
  assert r['terminal']=='CAPTURED_B2_FRAME4_FULL96_ABA_PENDING_INDEPENDENT'and r['sourceTriangles']==71516 and r['frame']==4 and r['resolution']==[640,360]and r['sampleSequence']==[32,96,32]and r['seed']==17 and r['noDenoise']and r['noAdaptive']and not r['nativeMutation']
  for k in ('canonicalSemanticSourceSHA','hiMaskSHA','hiOwnerDigest','lowOwnerDigest','pose','quaternion','richFingerprint','rightFingerprint'):assert r[k]==h[k]
  exact(O/'b2-frame4-hi-owners.npz','59c78a721a8ea956e89046daf3b665f81df0650d821cdeb2ff99cb375cdc905f');z=np.load(O/'b2-frame4-hi-owners.npz',allow_pickle=False);m=z['owner'];roles=z['roles'].tolist();assert H(m.tobytes())==r['hiOwnerDigest']
  fs=r['frames'];assert [x['arm']for x in fs]==['A0','B96','A1']and [x['samples']for x in fs]==[32,96,32]and len({x['stateDigest']for x in fs})==1 and all(x['sourceImagesExact']and x['sourceFingerprintUnchanged']and x['exrSameRenderResult']for x in fs)
  L={};F={};raw={}
  for x in fs:
   k=x['arm'];p=O/x['file'];e=O/x['exrFile'];assert len(exact(p,x['sha256']))==x['bytes']and len(exact(e,x['exrSHA']))==x['exrBytes'];L[k]=png(p);F[k]=exr(e);raw[k]={'PNG':x['sha256'],'EXR':x['exrSHA'],'floatSHA':H(F[k].tobytes())}
  exact(HIST/'B2-frame4.png','98742ffde0f51acfd285cb40b5bad62d23600be30f6ec0c1845288cda8e7e29f');g['A0A1Historical32DecodedExact']=L['A0'].tobytes()==L['A1'].tobytes()==png(HIST/'B2-frame4.png').tobytes();g['A0A1FloatExact']=F['A0'].tobytes()==F['A1'].tobytes()
  Y={k:v.astype(float)@np.array([.2126,.7152,.0722])for k,v in L.items()};V={k:v.astype(float)@np.array([.2126,.7152,.0722])for k,v in F.items()};ro={}
  for k,box,owner in [('floor',(300,230,340,270),'Shell_Floor'),('wall',(300,45,340,85),'wall-atelier-facility-west-reference'),('cloth',(199,110,216,137),'CG_ONLY_ATELIER_GARMENT_4_cloth')]:
   x,y,X,Yy=box;g[k+'PureOwner']=np.all(m[y:Yy,x:X]==roles.index(owner)+1);a,b=[Y[z][y:Yy,x:X]for z in ('A0','B96')];f,ff=[V[z][y:Yy,x:X]for z in ('A0','B96')];na,nb=hp(a),hp(b);assert na>0
   dn=float(b.mean()-a.mean());lm=abs(float(ff.mean()-f.mean()))/max(abs(float(f.mean())),1e-30);ld=abs(float(np.median(ff)-np.median(f)))/max(abs(float(np.median(f))),1e-30)
   g[k+'HPNoiseReduction30pct']=nb<=.7*na;g[k+'MeanDeltaDN5']=abs(dn)<=5;g[k+'LinearMean5pct']=lm<=.05;g[k+'LinearMedian10pct']=ld<=.1;ro[k]={'box':box,'owner':owner,'beforeHP':na,'afterHP':nb,'ratio':nb/na,'meanDeltaDN':dn,'linMeanAbs':lm,'linMedianAbs':ld}
  wall=roles.index('wall-atelier-facility-west-reference')+1;cloth=roles.index('CG_ONLY_ATELIER_GARMENT_2_cloth')+1;coords=[]
  for yy in range(80,175):
   xs=np.where(m[yy]==cloth)[0]
   if len(xs):
    xx=int(xs[0])
    if np.all(m[yy,xx-4:xx]==wall)and np.all(m[yy,xx:xx+4]==cloth):coords.append((yy,xx))
  g['edge54SourceRowsExact']=len(coords)==54;er={}
  try:
   ea,eb=edge(Y['A0'],coords),edge(Y['B96'],coords);cr=eb['contrastDN']/ea['contrastDN'];sh=abs(eb['positionPx']-ea['positionPx']);gr=eb['widthPx']-ea['widthPx'];g['edgeContrast80to125']=.8<=cr<=1.25;g['edgeShiftAtMost1']=sh<=1;g['edgeWidthGrowthAtMostQuarter']=gr<=.25;er={'A0':ea,'B96':eb,'contrastRatio':cr,'shiftPx':sh,'widthGrowth':gr}
  except Exception as e:g['edgeMeasurable']=False;er={'failure':str(e)}
  a,b,c=fs;mean=(a['seconds']+c['seconds'])/2;rss=max(1.15*a['rssPeakKiB'],a['rssPeakKiB']+131072);g['BTimeAtMost3p5x']=b['seconds']<=3.5*mean;g['BRssBound']=b['rssPeakKiB']<=rss;g['A1RetentionBound']=c['rssBeforeKiB']<=rss;g['MemoryPre4GiB']=all(x['memAvailableBeforeKiB']>=4194304 for x in fs);g['MemoryMin3GiB']=all(x['memAvailableMinKiB']>=3145728 for x in fs)
  q.update(raw=raw,roi=ro,edges=er,cost={'renderRatio':b['seconds']/mean,'perArm':{x['arm']:{k:x[k]for k in ('seconds','rssPeakKiB','memAvailableMinKiB')}for x in fs}},scope='Same exact fixed camera full640 still frame4 only, no interpolation/temporal walkthrough/AAA claim.')
 except Exception as e:g['sourceOrInputAuditComplete']=False;q['failure']=str(e)
 g={k:bool(v)for k,v in g.items()};q['gates']=g;ok=bool(g)and all(g.values());q['terminal']='B2_FRAME4_FULL96_LOCAL_QUALITY_PASS_ONLY'if ok else'HOLD_B2_FRAME4_FULL96_LOCAL_QUALITY'
 with out.open('x')as f:json.dump(q,f,indent=2,allow_nan=False);f.write('\n')
 print(q['terminal']);return 0 if ok else 2
if __name__=='__main__':raise SystemExit(main())
