"""Frame4 independent holdout fixed owner-based 96-only hybrid; same prereg, no retuning."""
from pathlib import Path as P
import hashlib,json,os,numpy as np
from PIL import Image
O=P('/tmp/atelier-w1-semantic-textile-blend-v1-frame4');S=P('/tmp/atelier-w1-frame4-holdout-v1-actual');REF=S
H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
def need(v,m):
 if not v:raise ValueError(m)
def png(p):
 with Image.open(p)as im:need(im.mode=='RGB'and im.size==(320,180),'PNG fixed size');return np.asarray(im)
def pfm(p):
 with p.open('rb')as f:
  need(f.readline()==b'PF\n'and f.readline()==b'320 180\n'and f.readline()==b'-1.0\n','PFM header');b=f.read()
 need(len(b)==320*180*3*4,'PFM exact bytes');v=np.frombuffer(b,dtype='<f4').reshape(180,320,3)[::-1].copy();need(np.isfinite(v).all()and v.min()>=0,'valid raw linear');return v
def main():
 out=O/'independent-hybrid.json';need(not out.exists(),'fresh independent receipt');d={'terminal':'HOLD_W1_FRAME4_SEMANTIC_HYBRID','qualityAdmission':False,'videoAdmission':False,'wholeVisualAdmission':False,'nativeMutation':False}
 try:
  q=json.loads((S/'extract-receipt.json').read_bytes());need(q['terminal']=='PASS_W1_GENUINE_GUIDE96_INPUTS_ONLY'and all(q['gates'].values())and q['reference192Convergence'],'exact independent frame4 raw reference convergence');p0=P('/tmp/atelier-w1-semantic-textile-blend-v1-frame0/independent-hybrid.json');sha0=os.environ.get('ATELIER_W1_BLEND_FRAME0_AUDIT_SHA','');need(len(sha0)==64 and H(p0)==sha0,'explicit exact frame0 exploratory result, no retune');j0=json.loads(p0.read_bytes());need(j0['terminal']in ('W1_FRAME0_SEMANTIC_HYBRID_EXPLORATORY_PASS_ONLY','HOLD_W1_FRAME0_SEMANTIC_HYBRID'),'frame0 preserved independent result')
  ex=json.loads((S/'extract-receipt.json').read_bytes());ma=json.loads((S/'matched-replay.json').read_bytes());fi=json.loads((S/'filter-receipt.json').read_bytes());a=json.loads((S/'display-A0.json').read_bytes());qq=json.loads((S/'display-Q.json').read_bytes());b=json.loads((S/'display-B-A1.json').read_bytes());mix=json.loads((O/'blend-receipt.json').read_bytes());c=json.loads((O/'display-hybrid.json').read_bytes());oldp=P('/tmp/atelier-w1-frame0-guides96-v1-actual/independent-guided.json');old=json.loads(oldp.read_bytes());need(old['terminal']=='HOLD_W1_GUIDED96_LOCAL_REFERENCE192' and H(oldp)=='2ca44d4a57349782c7ba41ddd504adc3af1f04df244c1c6f5056923b9751cc8f','prior guided HOLD retained')
  need(ex['terminal']=='PASS_W1_GENUINE_GUIDE96_INPUTS_ONLY'and all(ex['gates'].values())and ma['terminal']=='PASS_W1_MATCHED_REPLAY_QUALIFICATION_ONLY'and all(ma['gates'].values())and fi['terminal']=='CAPTURED_OFFICIAL_W1_GUIDED96_FLOAT_ONLY' and fi['exit']==0 and fi['noCleanAux'],'all validated gated inputs')
  need(a['terminal']==qq['terminal']==b['terminal']=='CAPTURED_W1_DISPLAY_ONLY'and a['config']==qq['config']==b['config']==c['config']and a['noRender']and qq['noRender']and b['noRender']and c['noRender']and c['terminal']=='CAPTURED_W1_HYBRID_MATCHED_DISPLAY_ONLY','one identical generated display path')
  for name,record in [('A0-replay',a['A0']),('Q-replay',qq['Q']),('ref192-replay',a['reference192']),('B-guided',b['B']),('A1-replay',b['A1'])]:need(H(S/(name+'.png'))==record['pngSHA']and record['floatRoundtripExact'],'exact display '+name)
  for name in ('beauty','albedo','normal','ref192'):need(H(S/(name+'.pfm'))==ex['inputs'][name]['pfmSHA'],'exact input PFM '+name)
  need(H(S/'B-guided.pfm')==fi['outputSHA'],'exact filtered PFM');need(mix['terminal']=='CAPTURED_W1_FRAME4_SEMANTIC_BLEND_FLOAT_ONLY'and mix['reference192NotUsedInConstruction']and mix['outsideBandExactGuided']and H(O/'C-hybrid.pfm')==mix['outputPFMSHA']==c['pfmSHA']and H(O/'C-hybrid.png')==c['pngSHA'],'exact hybrid input/output')
  A=png(S/'A0-replay.png');B=png(O/'C-hybrid.png');A1=png(S/'A1-replay.png');Q=png(S/'Q-replay.png');R=png(S/'ref192-replay.png')
  g={'A0QA1DecodedExact':np.array_equal(A,Q)and np.array_equal(A,A1),'BNotIdenticalInput':not np.array_equal(A,B)}
  L={k:v.astype(float)@np.array([.2126,.7152,.0722])for k,v in [('A',A),('B',B),('R',R)]};F={k:v.astype(float)@np.array([.2126,.7152,.0722])for k,v in [('A',pfm(S/'beauty.pfm')),('B',pfm(O/'C-hybrid.pfm')),('R',pfm(S/'ref192.pfm'))]}
  z=np.load(S/'successor-owners.npz',allow_pickle=False);need(H(S/'successor-owners.npz')=='12aea56c927905b94eab4315db5980228f9d675a1a4df80ed42fd04cde1632f1','source owner exact');m=z['wideOwner'][4];roles=z['roles'].tolist();w=np.load(O/'weight.npy',allow_pickle=False);need(H(O/'weight.npy')==mix['weightNPYSHA'] and hashlib.sha256(w.tobytes()).hexdigest()==mix['weightRawSHA']=='1e494dfbf8744ae5d0eee2a77a7716cc8cfaaace4381a0d6782babbeb912a6ac','exact frozen semantic weight map');raw=pfm(S/'beauty.pfm');guide=pfm(S/'B-guided.pfm');hybrid=pfm(O/'C-hybrid.pfm');recomputed=np.ascontiguousarray(guide*(np.float32(1)-w[:,:,None])+raw*w[:,:,None],dtype='<f4');g['hybridConvexBlendExact']=recomputed.tobytes()==hybrid.tobytes();g['outsideBandRawExactGuided']=guide[w==0].tobytes()==hybrid[w==0].tobytes()
  rois=[('ceiling',(130,5,170,20),'ceiling-atelier-facility-fitout-reference',True,5),('rearWall',(173,54,208,87),'wall-atelier-facility-rear-reference',True,5),('floor',(120,122,190,155),'Shell_Floor',True,5),('rightCoat',(291,114,297,124),'CG_ONLY_ATELIER_RIGHT2_COAT_cloth',False,2),('rightJacket',(279,108,287,118),'CG_ONLY_ATELIER_RIGHT2_JACKET_cloth',False,2)]
  def hp(v):return float(np.median(np.abs(v[1:-1,1:-1]-(v[:-2,1:-1]+v[2:,1:-1]+v[1:-1,:-2]+v[1:-1,2:])/4)))
  def rmse(a,b):return float(np.sqrt(np.mean((a-b)**2)))
  def block(v,k):
   h,w=v.shape;h=h//k*k;w=w//k*k;return v[:h,:w].reshape(h//k,k,w//k,k).mean((1,3))
  detail={}
  for name,(x0,y0,x1,y1),role,noiseGate,k in rois:
   need(np.all(m[y0:y1,x0:x1]==roles.index(role)+1),'exact owner ROI '+name)
   q={i:v[y0:y1,x0:x1]for i,v in L.items()};f={i:v[y0:y1,x0:x1]for i,v in F.items()}
   meanDN=float(q['B'].mean()-q['R'].mean());medDN=float(np.median(q['B'])-np.median(q['R']));lm=abs(f['B'].mean()-f['R'].mean())/max(abs(f['R'].mean()),1e-30);lmed=abs(np.median(f['B'])-np.median(f['R']))/max(abs(np.median(f['R'])),1e-30)
   nr0,nr1=hp(q['A']),hp(q['B']);er0,er1=rmse(q['A'],q['R']),rmse(q['B'],q['R']);fl0,fl1=rmse(f['A'],f['R']),rmse(f['B'],f['R'])
   g[name+'ReferenceMeanDN5']=abs(meanDN)<=5;g[name+'ReferenceMedianDN5']=abs(medDN)<=5;g[name+'ReferenceLinearMean5pct']=lm<=.05;g[name+'ReferenceLinearMedian10pct']=lmed<=.1
   if noiseGate:g[name+'NoiseDrop25']=nr0>0 and nr1<=nr0*.75;g[name+'ReferenceRaw96Error10pctLower']=er0>0 and er1<=er0*.90 and fl0>0 and fl1<=fl0*.90
   else:g[name+'GarmentReferenceErrorNotWorse']=er1<=er0 and fl1<=fl0;g[name+'GarmentNoiseDrop10']=nr0>0 and nr1<=nr0*.9
   ab,bb,rb=(block(q[i],k)for i in ('A','B','R'));rs=float(rb.std());ratio=float(bb.std()/max(rs,1e-30));br0,br1=rmse(ab,rb),rmse(bb,rb)
   if name in ('floor','rightCoat','rightJacket'):
    g[name+'CoarseDetailReferenceStd80to125']=rs>0 and .8<=ratio<=1.25;g[name+'CoarseDetailReferenceErrorNotWorse']=br1<=br0
   detail[name]={'roi':[x0,y0,x1,y1],'owner':role,'meanDeltaDN':meanDN,'medianDeltaDN':medDN,'linearMeanAbsDrift':float(lm),'linearMedianAbsDrift':float(lmed),'AHighPassMedianDN':nr0,'BHighPassMedianDN':nr1,'AReferenceRMSEDN':er0,'BReferenceRMSEDN':er1,'AReferenceLinearRMSE':fl0,'BReferenceLinearRMSE':fl1,'coarseBlockSize':k,'referenceBlockStd':rs,'BReferenceBlockStdRatio':ratio,'AReferenceBlockRMSE':br0,'BReferenceBlockRMSE':br1}
  stock=roles.index('opening-atelier-stock')+1;coat=roles.index('CG_ONLY_ATELIER_RIGHT2_COAT_cloth')+1;east=roles.index('wall-atelier-facility-east-reference')+1;wall=roles.index('wall-atelier-facility-rear-reference')+1;floor=roles.index('Shell_Floor')+1
  fc=[]
  for x in range(155,196):
   yy=[y for y in range(95,112)if m[y-1,x]==wall and m[y,x]==floor];need(len(yy)==1,'frame4 floorwall owner edge');fc.append((yy[0],x))
  dc=[(y,int(np.where(m[y,80:110]==stock)[0][0]+80))for y in range(60,84)];cc=[(y,int(np.where(m[y]==coat)[0][-1])+1)for y in range(103,120)]
  need(all(m[y-1,x]==wall and m[y,x]==floor for y,x in fc)and all(m[y,x]==stock and m[y,x-1]!=stock for y,x in dc)and all(m[y,x-1]==coat and m[y,x]==east for y,x in cc),'fixed edge owner proof')
  D=np.arange(-7,8,dtype=float)
  def profile(v,coords,vert,pol):return pol*np.array([[v[y,x+off]if vert else v[y+off,x]for off in range(-7,8)]for y,x in coords]).mean(0)
  def measure(p):
   hi=float(p[:4].mean());lo=float(p[-4:].mean());c=hi-lo;need(c>0,'edge contrast');q=(p-lo)/c
   def cross(t):
    ii=[i for i in range(3,11)if q[i]>=t and q[i+1]<t];need(ii,'edge crossing');i=min(ii,key=lambda j:abs(D[j]+.5));return float(D[i]+(q[i]-t)/(q[i]-q[i+1]))
   pos=cross(.5);width=cross(.1)-cross(.9);need(width>0,'edge width');return c,pos,width
  edges={}
  for name,coords,vert,pol in [('rearWallFloor',fc,False,1),('stockDoorLeft',dc,True,1),('right2CoatSilhouette',cc,True,-1)]:
   try:
    ref=measure(profile(L['R'],coords,vert,pol));test=measure(profile(L['B'],coords,vert,pol));aRaw=measure(profile(L['A'],coords,vert,pol));ratio=test[0]/ref[0];shift=abs(test[1]-ref[1]);growth=test[2]-ref[2];g[name+'Contrast80to125']=.8<=ratio<=1.25;g[name+'Shift1px']=shift<=1;g[name+'WidthGrowth1px']=growth<=1;rawRatio=aRaw[0]/ref[0];rawShift=abs(aRaw[1]-ref[1]);rawGrowth=ref[2]-aRaw[2];g[name+'Independent96to192Contrast80to125']=.8<=rawRatio<=1.25;g[name+'Independent96to192Shift1px']=rawShift<=1;g[name+'Independent96to192WidthGrowth1px']=rawGrowth<=1;edges[name]={'reference192':ref,'B':test,'Araw96':aRaw,'contrastRatio':ratio,'shiftPx':shift,'widthGrowthPx':growth,'rawReferenceContrastRatio':rawRatio,'rawReferenceShiftPx':rawShift,'referenceGrowthFromRaw96Px':rawGrowth,'coords':coords,'profilePolarity':pol}
   except Exception as e:g[name+'Measurable']=False;edges[name]={'failure':str(e)}
  capture=json.loads((S/'receipt.json').read_bytes());cap=capture['frames'][3];base96=capture['frames'][1];actual192=capture['frames'][2]['seconds'];seconds=cap['captureSeconds']+fi['wallSeconds']+mix['blendSeconds']+c['seconds'];g['perFramePipelineWithin80pctReference192']=seconds<=.8*actual192
  g['capturePeakRSSBound']=cap['rssPeakKiB']<=max(base96['rssPeakKiB']*1.15,base96['rssPeakKiB']+131072);g['captureHostMin3GiB']=cap['memAvailableMinKiB']>=3145728;g['filterPeakRSS512MiB']=fi['peakRssKiB']<=512*1024;g['filterHostBefore4GiB']=fi['MemAvailableBeforeKiB']>=4194304
  g={k:bool(v)for k,v in g.items()};ok=all(g.values())
  joint=ok and j0['terminal']=='W1_FRAME0_SEMANTIC_HYBRID_EXPLORATORY_PASS_ONLY' and all(j0.get('gates',{}).values());d.update(frame0AuditSHA=sha0,frame0Terminal=j0['terminal'],jointTwoFrameGate='PASS_LOCAL_TWO_FRAME_ONLY'if joint else'HOLD_LOCAL_TWO_FRAME',terminal='W1_FRAME4_SEMANTIC_HYBRID_HOLDOUT_PASS_ONLY'if ok else'HOLD_W1_FRAME4_SEMANTIC_HYBRID',gates=g,roi=detail,edges=edges,efficiency={'guideCaptureSeconds':cap['captureSeconds'],'officialFilterSeconds':fi['wallSeconds'],'hybridBlendSeconds':mix['blendSeconds'],'hybridMatchedDisplaySeconds':c['seconds'],'pipelineSeconds':seconds,'reference192RenderSeconds':actual192,'ratio':seconds/actual192,'sourceSetupAndValidationReplayExcludedForBoth':True,'captureRssPeakKiB':cap['rssPeakKiB'],'filterRssPeakKiB':fi['peakRssKiB'],'captureMinAvailableKiB':cap['memAvailableMinKiB']},matchedNativePNGParity={'raw96':ma['native96Parity'],'reference192':ma['native192Parity'],'max96DN':ma['native96MaxDN'],'max192DN':ma['native192MaxDN'],'historicalParityNotRelaxed':True},priorGuidedHoldRetained=True,priorW1Historical32HoldRetained=True,scope='independent frame4 same fixed frozen 96-only semantic blend; frame0 result and frame4 gates combined without retune. Reference192 never used to construct, no temporal/video/AAA/source adoption')
 except Exception as e:d['failure']=str(e)
 with out.open('x')as f:json.dump(d,f,ensure_ascii=False,indent=2);f.write('\n')
 print(d['terminal']);return 0 if d['terminal']=='W1_FRAME4_SEMANTIC_HYBRID_HOLDOUT_PASS_ONLY'and d.get('jointTwoFrameGate')=='PASS_LOCAL_TWO_FRAME_ONLY'else 2
if __name__=='__main__':raise SystemExit(main())
