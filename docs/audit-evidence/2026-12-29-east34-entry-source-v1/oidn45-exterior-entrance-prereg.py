"""Source-only exterior/entrance OIDN uniform45% generalization prereg. Never calls filter or render."""
from pathlib import Path as P
import numpy as np,json,hashlib
from PIL import Image
V=P('/workspace/scratch/ccdb7c42ce26/east34-v5-snapshot');S=P('/tmp/east34-entry-source-v1')
H=lambda p:hashlib.sha256(P(p).read_bytes()).hexdigest();M=S/'actual-static-v3/anchor-masks.npz';assert H(M)=='91c16797a7ad92c3cc91a14a8caa3b36031b25af47aeabc0eb1944a951b9d5bb'
z=np.load(M,allow_pickle=False);names=z['ownerNames'].tolist()
PINS={2:{'dir':'render-2','png':'anchor-02.png','pngSHA':'1cc45ad6c9b07ea8d21465226107fddda49f0daa1e796fb2573d4ca398587027','receiptSHA':'49892fb9f48249aaf94b496549bcd1c82bc9045aa777782c7363a0bf30e320f4'},8:{'dir':'render-8-retry-v2','png':'anchor-08.png','pngSHA':'c16985f57ef408424672ed31886c8f876509e016facc68110e8cd85ac5c733df','receiptSHA':'e0f6622802639e3b7ce473d2b9ffe6d3ccee1e78ac1152177ed4dbf0700fae09'}}
assert H(V/'external-oidn32-ldr-blend45-v1/receipt.json')=='853ad0e271bf1ebb1d00ea781dde8217a29d35650bdbf737ebc78c2ffb3ac156'
prior=json.loads((V/'external-oidn32-ldr-blend45-v1/receipt.json').read_bytes());assert prior['terminal']=='EAST34_EXTERNAL_OIDN32_LDR_BLEND45_LOCAL_METRICS_PASS_PENDING_MANUAL_REVIEW'and len(prior['gates'])==38 and all(prior['gates'].values())
def hp(a):return float(np.std(a[1:-1,1:-1]-(a[1:-1,:-2]+a[1:-1,2:]+a[:-2,1:-1]+a[2:,1:-1])/4))
def profile(y,coords,offs,n,axis,reverse):
 p=np.mean([[y[r+(d if axis=='v'else 0),c+(d if axis=='h'else 0)]for d in offs]for r,c in coords],axis=0);p=p[::-1]if reverse else p;contrast=float(p[:n].mean()-p[-n:].mean());assert contrast>10
 f=(p-p[-n:].mean())/contrast
 def cross(t):
  ids=[i for i in range(len(f)-1)if f[i]>=t and f[i+1]<t];assert ids
  i=min(ids,key=lambda i:abs(offs[i]+.5));return float(offs[i]+(f[i]-t)/(f[i]-f[i+1]))
 pos=cross(.5);w=cross(.1)-cross(.9);assert w>0
 return {'contrastDN':contrast,'positionPx':pos,'widthPx':w,'profileDN':p.tolist(),'sourceSupport':len(coords)}
def coords(A,B,bbox,n,axis,swap):
 if swap:A,B=B,A
 x,y,X,Y=bbox;out=[]
 if axis=='h':
  for r in range(y,Y):
   for c in range(max(x,n+1),min(X,640-n-1)):
    if np.all(A[r,c-n:c])and np.all(B[r,c:c+n]):out.append([r,c]);break
 else:
  for c in range(x,X):
   for r in range(max(y,n+1),min(Y,360-n-1)):
    if np.all(A[r-n:r,c])and np.all(B[r:r+n,c]):out.append([r,c]);break
 return out
# Fixed rectangular regions selected from pure historical source masks + baseline image only, before any external filter.
specs={2:[('skyNeutral','owner',225,[10,10,90,50],False),('sidewalkNeutral','owner',170,[10,285,70,300],False),('leftGlazing','owner',209,[255,138,285,168],True),('rightOpeningGlazingView','owner',218,[440,128,470,158],True),('closedDoorLeaf0','feature',1,[310,145,335,185],True),('closedDoorLeaf1','feature',2,[360,145,385,185],True),('signBand','owner',220,[250,93,310,103],False)],8:[('approachNeutral','owner',168,[315,330,355,340],False),('plinthNeutralFinish','owner',219,[0,310,40,325],False),('leftGlazing','owner',209,[50,35,90,75],True),('rightGlazing','owner',209,[480,35,520,75],True),('closedDoorLeaf0','feature',1,[205,60,265,100],True),('closedDoorLeaf1','feature',2,[330,60,390,100],True)]}
def edge_specs(i,a,f):
 boxDoor=(280,125,430,275)if i==2 else(150,40,510,320);boxGlass=(25,110,615,250)if i==2 else(5,10,635,350)
 frame=np.isin(a,[157,160,216])&(f==0);glass=np.isin(a,[209,217,218]);frameG=np.isin(a,[157,160,156,158,161,162,219])
 e=[('closedLeaf0Jamb',f==1,frame,boxDoor,3,'h',True,True)]
 if i==2:
  e+=[('glazingFrameHorizontal',glass,frameG,boxGlass,3,'h',False,False),('signBandGlyphVertical',a==220,np.isin(a,[222,223]),(35,87,255,120),2,'v',False,False)]
 else:
  e+=[('closedLeaf1Jamb',f==2,frame,boxDoor,3,'h',False,False),('glazingFrameVertical',glass,frameG,boxGlass,3,'v',False,False)]
 return e
out={'schema':'EAST34_EXTERNAL_OIDN32_LDR_BLEND45_EXTERIOR_ENTRANCE_GENERALIZATION_V1_PREREG','scope':'Independent actual heldout frames2 and8; frozen source ROIs and edges before OIDN output. Historical owner masks first-hit, no opacity/physical radiance claim. No adaptive weighting, no new render, no video or temporal claim. Neutral controls protect brightness/clip; noisy glass/door ROIs retain previous residual35% criterion. No threshold changes following actual test.','priorInterior45ReceiptSHA':'853ad0e271bf1ebb1d00ea781dde8217a29d35650bdbf737ebc78c2ffb3ac156','priorInteriorFullLDRHoldSHA':'1c23c0086b45dda9dac3b97b1283f255a4e2395e90645c522747e9d73beaeab4','historicalV3OwnerMaskSHA':H(M),'filter':{'version':'OIDN2.5.1 CPU RT high quality LDR sRGB','uniformWeight':.45,'inputOriginalWeight':.55,'noGuides':True,'noClamp':True,'nearestRGB8QuantizeOnly':True,'singleThreadCPUAffinity':True},'thresholds':{'targetHPResidualReductionAtLeast':.35,'roiDisplayMeanWithinDN':3,'roiDisplayMedianWithinDN':5,'edgeContrastRetentionMin':.85,'edgeContrastRetentionMax':1.15,'edgeShiftMaxPx':.75,'edgeWidthGrowthMaxPx':.5,'globalRGBChannelMeanWithinDN':3,'maxChannelNearWhiteAtLeastDN':250,'globalAndROIClipFractionIncreaseMax':0,'priorFilterWallMaxSeconds':30,'priorFilterPeakParentChildSumKiB':524288,'priorFilterHostStartKiB':4500000,'priorFilterHostFloorKiB':3145728,'priorBlendWallMaxSeconds':30,'priorBlendHostStartAndEndKiB':4500000,'priorBlendParentHwmKiB':524288},'frames':{}}
for i,pin in PINS.items():
 p=V/pin['dir']/pin['png'];r=p.parent/'receipt.json';assert H(p)==pin['pngSHA']and H(r)==pin['receiptSHA'];rr=json.loads(r.read_bytes());assert rr['terminal']=='CAPTURED_EAST34_V5_FRESH_REOPEN_STILL_PENDING_INDEPENDENT_VISUAL_REVIEW'and rr['snapshotReadOnlyExact']and rr['freshPostRenderSourceCameraRigExact']and rr['frames'][0]['frameIndex']==i
 rgb=np.asarray(Image.open(p));assert rgb.shape==(360,640,3)and rgb.dtype==np.uint8 and hashlib.sha256(rgb.tobytes()).hexdigest()==rr['frames'][0]['decodedRgbSHA256']
 Y=rgb.astype(float)@np.array([.2126,.7152,.0722]);a=z['owner'+str(i)];f=z['feature'+str(i)]
 rows=[]
 for name,kind,k,box,noise in specs[i]:
  x,y,X,Y0=box;m=a if kind=='owner'else f;assert np.all(m[y:Y0,x:X]==k);l=Y[y:Y0,x:X];row={'name':name,'selector':kind,'id':k,'ownerName':names[k]if kind=='owner'else 'closedDoorLeaf'+str(k-1),'box':box,'pixels':int(l.size),'requireHP35':noise,'baselineHP':hp(l),'baselineMeanDN':float(l.mean()),'baselineMedianDN':float(np.median(l))};rows.append(row)
 sign=None
 if i==2:
  mm=np.zeros(a.shape,bool);mm[87:120,35:255]=np.isin(a[87:120,35:255],[222,223]);assert int(mm.sum())>1000
  sign={'name':'signGlyphAndReturn','box':[35,87,255,120],'ownerIds':[222,223],'pixels':int(mm.sum()),'baselineMeanDN':float(Y[mm].mean()),'baselineMedianDN':float(np.median(Y[mm])),'scope':'source first-hit glyph/return mask; actual visual legibility separately judged; no high-pass requirement for nonrectangular sparse region'}
 E=[]
 for name,A,B,box,n,axis,swap,rev in edge_specs(i,a,f):
  cc=coords(A,B,box,n,axis,swap);offs=list(range(-n-1,n+1));assert len(cc)>=20;pr=profile(Y,cc,offs,n,axis,rev)
  E.append({'name':name,'axis':axis,'reverse':rev,'swappedSourceSides':swap,'nSide':n,'offsets':offs,'bbox':list(box),'coords':cc,'baseline':pr})
 out['frames'][str(i)]={**pin,'decodedRGBSHA':rr['frames'][0]['decodedRgbSHA256'],'rois':rows,'glyphProtection':sign,'edges':E,'maskOwnerCount':len(names)}
print(json.dumps(out,ensure_ascii=False,indent=2,allow_nan=False))
