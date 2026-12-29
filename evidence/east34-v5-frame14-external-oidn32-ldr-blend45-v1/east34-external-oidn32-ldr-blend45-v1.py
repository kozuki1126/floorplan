"""Independent East34 V5 frame14 integrated OIDN fixed32 ABA actual audit."""
from pathlib import Path as P
import json,hashlib,os,sys,shutil,time,resource,numpy as np
from PIL import Image
V=P('/workspace/scratch/ccdb7c42ce26/east34-v5-snapshot');O=V/'external-oidn32-ldr-blend45-v1';H=lambda b:hashlib.sha256(b).hexdigest()
def exact(p,h):b=p.read_bytes();assert H(b)==h,p;return b
def png(p):
 with Image.open(p)as im:assert im.mode=='RGB'and im.size==(640,360);return np.asarray(im)
def hp(a):return float(np.std(a[1:-1,1:-1]-(a[1:-1,:-2]+a[1:-1,2:]+a[:-2,1:-1]+a[2:,1:-1])/4))
def edges(m):
 # Geometry-only deterministic source support; no image input.
 table=[];chair=[]
 for x in range(15,600):
  for y in range(100,330):
   if np.all(m[y:y+4,x]==195)and np.all(np.isin(m[y-4:y,x],[13,224])):table.append((y,x));break
 for y in range(180,340):
  for x in range(15,620):
   if np.all(m[y,x:x+3]==187)and np.all(m[y,x-3:x]==13):chair.append((y,x));break
 assert len(table)==25 and len(chair)==61
 return {'rightTableTop':(table,np.arange(-4,4),3,'vertical'),'leftChairSilhouette':(chair,np.arange(-3,3),2,'horizontal')}
def edge(y,s):
 coords,offs,n,axis=s
 p=np.mean([[y[r+d,c]if axis=='vertical'else y[r,c+d]for d in offs]for r,c in coords],axis=0);contrast=float(p[:n].mean()-p[-n:].mean());assert contrast>10
 f=(p-p[-n:].mean())/contrast
 def cross(t):
  ids=[i for i in range(len(f)-1)if f[i]>=t and f[i+1]<t];assert ids;i=min(ids,key=lambda i:abs(offs[i]+.5));return float(offs[i]+(f[i]-t)/(f[i]-f[i+1]))
 mid=cross(.5);width=cross(.1)-cross(.9);assert width>0
 return {'contrastDN':contrast,'positionPx':mid,'widthPx':width,'profileDN':p.tolist(),'sourceSupport':len(coords)}
def mem():return int(next(x.split()[1]for x in P('/proc/meminfo').read_text().splitlines()if x.startswith('MemAvailable:')))
def guard():assert mem()>=4500000 and min(shutil.disk_usage('/tmp').free,shutil.disk_usage(V).free)>=300*1024**2
def pfm(p,v):
 with p.open('xb')as f:f.write(b'PF\n640 360\n-1.0\n'+v[::-1].astype('<f4').tobytes())
def read(p):
 with p.open('rb')as f:
  assert f.readline().strip()==b'PF'and f.readline().split()==[b'640',b'360']and float(f.readline())==-1.
  a=np.frombuffer(f.read(),dtype='<f4').reshape(360,640,3)[::-1].copy();assert np.isfinite(a).all()and a.min()>=0 and a.max()<=1;return a
def srgb_linear(v):return np.where(v<=.04045,v/12.92,((v+.055)/1.055)**2.4)
def main():
 assert sys.argv[1:]==['root-authorized-east34-external-oidn32-ldr-blend45-v1']and len(os.sched_getaffinity(0))==1 and not O.exists();guard()
 S=V/'external-oidn32-ldr-v1';r=json.loads(exact(S/'receipt.json','1c23c0086b45dda9dac3b97b1283f255a4e2395e90645c522747e9d73beaeab4'));assert r['terminal']=='HOLD_EAST34_EXTERNAL_OIDN32_LDR_LOCAL'and len(r['gates'])==36 and sum(r['gates'].values())==28
 for n,x in r['raw'].items():assert len(exact(S/n,x['sha256']))==x['bytes']
 baseline=V/'render-14/anchor-14.png';historical=exact(baseline,'bed7f5ac9559a9ae484f9446ed02a110ce02ae27395e258714156d59862400b6');a=png(baseline);assert H(a.tobytes())=='423fe59567ec1543c3276f286e080b216a1f5084efaa264a0b7a46fa58d55105'
 assert (S/'A0.png').read_bytes()==(S/'A1.png').read_bytes()==historical and (S/'A0.pfm').read_bytes()==(S/'A1.pfm').read_bytes()
 d=read(S/'A0.pfm');f=read(S/'B.pfm');assert np.array_equal(d,a.astype(np.float32)/np.float32(255)) and np.array_equal(np.rint(f*255).astype(np.uint8),png(S/'B.png'))
 M=P('/tmp/east34-entry-source-v1/actual-static-v3/anchor-masks.npz');exact(M,'91c16797a7ad92c3cc91a14a8caa3b36031b25af47aeabc0eb1944a951b9d5bb');z=np.load(M,allow_pickle=False);m=z['owner14'];names=z['ownerNames'].tolist()
 assert m.shape==(360,640)and names[13]=='Shell_Floor'and names[224]=='wall-fictional-cafe-service-redesign-kitchen-front'and names[163]=='ceiling-fictional-cafe-P0-service-reference-v1'and names[195]=='fixture-fictional-cafe-morning-light-seat1-t'and names[187]=='fixture-fictional-cafe-morning-light-seat0-c0s'
 # Heldout determined exclusively from geometry: first 40x40 owner224 non-overlap in row-major y/x 10px grid.
 prior=[(250,260,370,320),(90,125,180,185),(120,15,210,55),(230,230,420,255),(240,0,390,30)]
 cand=[(x,y,x+40,y+40)for y in range(80,320,10)for x in range(10,590,10)if np.all(m[y:y+40,x:x+40]==224)and all(x+40<=A or x>=C or y+40<=B or y>=D for A,B,C,D in prior)];assert cand[0]==(80,80,120,120)
 O.mkdir();q={'terminal':'HOLD_EAST34_EXTERNAL_OIDN32_LDR_BLEND45_LOCAL','priorV1HOLDUnchanged':True,'priorV1RawReceiptSHA':H((S/'receipt.json').read_bytes()),'fixedUniformFilterWeight':.45,'noNewDenoiseOrRender':True,'noAdaptiveOrROIWeights':True,'noClampingOrToneChange':True,'LDRDisplayDomainOnly':True,'sceneLinearRadiometryNotMeasured':True,'wholeVisualAdmission':False,'videoAdmission':False,'heldOutGeometryFirstROI':cand[0]};g={}
 try:
  guard();start=time.monotonic();pre=mem()
  for k in ('A0','A1'):shutil.copyfile(baseline,O/(k+'.png'))
  b=(d.astype(np.float64)*.55+f.astype(np.float64)*.45).astype(np.float32);assert b.min()>=0 and b.max()<=1 and np.isfinite(b).all()
  pfm(O/'B45.pfm',b);assert np.array_equal(read(O/'B45.pfm'),b);Image.fromarray(np.rint(b*255).astype(np.uint8),mode='RGB').save(O/'B45.png')
  sec=time.monotonic()-start
  L={'A0':png(O/'A0.png'),'B':png(O/'B45.png'),'A1':png(O/'A1.png')}
  g['V1RawInputAndHistoricalAliasesExact']=(O/'A0.png').read_bytes()==(O/'A1.png').read_bytes()==historical
  g['FixedUniformFloatAndNearestQuantizationExact']=np.array_equal(L['B'],np.rint(b*255).astype(np.uint8))and not np.array_equal(L['B'],a)and not np.array_equal(L['B'],png(S/'B.png'))
  g['HistoricalSourceOwnerMaskAndHeldoutExact']=True
  g['OutputLDRRangeNoClamp']=True
  g['ResourcePreAndPostAndWall']=pre>=4500000 and mem()>=4500000 and sec<=30 and resource.getrusage(resource.RUSAGE_SELF).ru_maxrss<=524288
  q.update(blendWallSeconds=sec,preMemAvailableKiB=pre,postMemAvailableKiB=mem(),processHwmKiB=resource.getrusage(resource.RUSAGE_SELF).ru_maxrss,rawFloatSHA=H(b.tobytes()))
  assert all(bool(x)for x in g.values()),'source/actual gate HOLD'
  Y={k:v.astype(float)@np.array([.2126,.7152,.0722])for k,v in L.items()};Vv={k:srgb_linear(v.astype(float)/255.)@np.array([.2126,.7152,.0722])for k,v in L.items()};ro={}
  specs=[('floor',(250,260,370,320),13,7200),('wall',(90,125,180,185),224,5400),('ceiling',(120,15,210,55),163,3600),('farFloor',(230,230,420,255),13,4750),('heldOutWall',(80,80,120,120),224,1600)]
  for k,box,owner,count in specs:
   x,y,X,Yy=box;mask=m[y:Yy,x:X];g[k+'ExactPureOwner']=mask.size==count and np.all(mask==owner);a,b=[Y[t][y:Yy,x:X]for t in('A0','B')];f,z0=[Vv[t][y:Yy,x:X]for t in('A0','B')];n0,n1=hp(a),hp(b);assert n0>0
   delta=float(b.mean()-a.mean());med=float(np.median(b)-np.median(a));lm=float(z0.mean()/f.mean()-1)
   g[k+'HPResidualReduction35pct']=n1<=.65*n0;g[k+'DisplayMeanWithin3DN']=abs(delta)<=3;g[k+'DisplayMedianWithin5DN']=abs(med)<=5
   ro[k]={'box':box,'pixels':count,'owner':names[owner],'beforeHP':n0,'afterHP':n1,'residualReduction':1-n1/n0,'displayMeanDeltaDN':delta,'displayMedianDeltaDN':med,'displayLinearMeanRelativeDeltaInformational':lm,'sRGBLumaP05P50P95A0':np.quantile(a,[.05,.5,.95]).tolist(),'sRGBLumaP05P50P95B':np.quantile(b,[.05,.5,.95]).tolist()}
  box=(240,0,390,30);x,y,X,Yy=box;g['HotspotExactPureOwner']=m[y:Yy,x:X].size==4500 and np.all(m[y:Yy,x:X]==163);a,b=[Y[t][y:Yy,x:X]for t in('A0','B')];f,z0=[Vv[t][y:Yy,x:X]for t in('A0','B')];hot={'box':box,'meanDeltaDN':float(b.mean()-a.mean()),'medianDeltaDN':float(np.median(b)-np.median(a)),'p95DeltaDN':float(np.quantile(b,.95)-np.quantile(a,.95)),'displayLinearMeanRelativeDeltaInformational':float(z0.mean()/f.mean()-1)}
  g['HotspotMeanWithin2DN']=abs(hot['meanDeltaDN'])<=2;g['HotspotMedianWithin3DN']=abs(hot['medianDeltaDN'])<=3;g['HotspotP95Within3DN']=abs(hot['p95DeltaDN'])<=3
  rgbDelta=np.mean(L['B'].astype(float)-L['A0'].astype(float),axis=(0,1));g['GlobalRGBChannelMeansWithin3DN']=np.max(abs(rgbDelta))<=3
  clip={k:float(np.mean(np.max(v,axis=2)>=250))for k,v in L.items()};g['GlobalNearWhiteClipIncreaseAtMost0p1PercentagePoint']=clip['B']-clip['A0']<=.001
  ed={}
  for k,s in edges(m).items():
   a,b=edge(Y['A0'],s),edge(Y['B'],s);ratio=b['contrastDN']/a['contrastDN'];shift=abs(b['positionPx']-a['positionPx']);width=b['widthPx']-a['widthPx']
   g[k+'Contrast85to115pct']=.85<=ratio<=1.15;g[k+'ShiftMax0p75Px']=shift<=.75;g[k+'WidthGrowthMax0p5Px']=width<=.5;ed[k]={'A0':a,'B':b,'contrastRetention':ratio,'shiftPx':shift,'widthGrowthPx':width}
  q.update(roi=ro,hotspot=hot,edges=ed,globalRgbChannelMeanDeltaDN=rgbDelta.tolist(),globalNearWhiteClipFractions=clip,scope='Uniform 45% external-filtered float +55% original LDR display-domain only; no new filter/render, no HDR or scene-linear convergence. Heldout geometry ROI on same frame is not independent new scene. Whole quality and manual visual separate.')
  g['PriorHOLDAndOriginalUnchanged']=H((S/'receipt.json').read_bytes())=='1c23c0086b45dda9dac3b97b1283f255a4e2395e90645c522747e9d73beaeab4'and baseline.read_bytes()==historical
 except Exception as e:g['CompleteActualSourceAndComparisonAudit']=False;q['failure']=str(e)
 q['raw']={p.name:{'sha256':H(p.read_bytes()),'bytes':p.stat().st_size}for p in O.iterdir()if p.is_file()}
 g={k:bool(v)for k,v in g.items()};q['gates']=g;ok=bool(g)and all(g.values());q['terminal']='EAST34_EXTERNAL_OIDN32_LDR_BLEND45_LOCAL_METRICS_PASS_PENDING_MANUAL_REVIEW'if ok else'HOLD_EAST34_EXTERNAL_OIDN32_LDR_BLEND45_LOCAL'
 with (O/'receipt.json').open('x')as f:json.dump(q,f,indent=2,allow_nan=False);f.write('\n')
 print(q['terminal']);return 0 if ok else 2
if __name__=='__main__':raise SystemExit(main())
