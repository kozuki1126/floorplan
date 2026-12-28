"""Read-only native 720p source footprint, raw signal/noise and existing authored board-level support. No renderer."""
import numpy as np,json,hashlib,pathlib,sys,math,struct,io
from PIL import Image
P=pathlib.Path;H=lambda p:hashlib.sha256(P(p).read_bytes()).hexdigest();root=P('/tmp/cafe-whole-room-HDR-Q2-actual');tex=P('/tmp/cafe-whole-room-HDR-Q2-source/texture-admission')
assert H(root/'Q2-receipt.json')=='5daa0e8eb98f497b44565a0e95c1d1d4410e511956727c483821f1a32e9c7890' and H(root/'seed-17/optical.json')=='4b3f8a728ad076511d6fb8591d7ae3d83e9985cc247a90df86bedd29ff90f2e9';assert H(root/'source-base-masks.npz')=='7e6b375d9f3fa642cc44a47b21822a847eb19f98f42084cc64d1125b82f51e05' and H(tex/'source-texture-pairs.npy')=='21376de5100a5cea8da560e0a7c77488a1e7e65694109f4693907587afe29134'
q=json.loads((root/'Q2-receipt.json').read_text());o=json.loads((root/'seed-17/optical.json').read_text());assert o['terminal']=='HOLD_Q2_SEED_STRICT_OPTICAL_GATES'and len(q['arms'])==1 and q['arms'][0]['seed']==17
for f in ('A0.png','B.png','raw.pfm','filtered.pfm'):assert H(root/'seed-17'/f)==q['arms'][0]['files'][f]
z=np.load(root/'source-base-masks.npz',allow_pickle=False);xy=z['floorXY'].astype(float);m=(z['role-floor']>0)&(xy[:,:,1]<8.25)&(xy[:,:,0]>0)&(xy[:,:,1]>0);assert int(m.sum())==132778
dx=np.linalg.norm(np.diff(xy,axis=1),axis=2);dy=np.linalg.norm(np.diff(xy,axis=0),axis=2);hs=m[:,:-1]&m[:,1:];vs=m[:-1,:]&m[1:,:];pp=[0,5,25,50,75,95,100]
pitch={'horizontal':np.percentile(dx[hs]*1000,pp).tolist(),'crossGrainVertical':np.percentile(dy[vs]*1000,pp).tolist()};resolv=[{'featureWidthMM':w,'horizontalTwoSampleFraction':float((dx[hs]<=w/2000).mean()),'crossGrainTwoSampleFraction':float((dy[vs]<=w/2000).mean())}for w in (3.5,4.4,7,21,30,42,65,150)]
pairs=np.load(tex/'source-texture-pairs.npy',allow_pickle=False);L=np.array([.2126,.7152,.0722])
def png(p):return np.array(Image.open(p).convert('RGB'))@L
def pfm(p):
 with p.open('rb')as f:assert f.readline().strip()==b'PF' and f.readline().split()==[b'1280',b'720']and float(f.readline())==-1;v=np.frombuffer(f.read(),dtype='<f4').reshape(720,1280,3)[::-1]
 assert np.isfinite(v).all()and v.min()>=0;return v@L
signal={}
for name,a in [('A32DN',png(root/'seed-17/A0.png')),('FilteredDN',png(root/'seed-17/B.png')),('A32HDR',pfm(root/'seed-17/raw.pfm')),('FilteredHDR',pfm(root/'seed-17/filtered.pfm'))]:
 d=a[pairs[:,0,0],pairs[:,0,1]]-a[pairs[:,1,0],pairs[:,1,1]];mu=float(a[m].mean());signal[name]={'pairMean':float(d.mean()),'pairMedian':float(np.median(d)),'pairStd':float(d.std()),'positiveFraction':float((d>0).mean()),'pairP5P95':np.percentile(d,[5,95]).tolist(),'fohRoleMean':mu,'normalizedPairMean':float(d.mean()/mu)}
assert abs(signal['A32DN']['pairMean']-o['metrics']['sourceFloorTexture']['A0SignedContrast'])<1e-9
# Exact existing FIGURE1 atlas (not a newly invented broadening). Current full native source ray positions only.
atlasP=P('/tmp/cafe-oak-FOH-FIGURE1-prereg');assert H(atlasP/'atlas.py')=='13981710cae0f7a4f11a04c4c1b53bc6aa7c438917e93bd8ea0974c23cb69c36';sys.path.insert(0,str(atlasP));import atlas
assert atlas.digest()=='a8ed93b612761e067a9c6992f3b216b359baa636dced41069ef132db9b971854'
sy,sx=np.where(m);xw,yw=xy[sy,sx].T;at=np.concatenate(list(atlas.chunks()))[:,:,:3];fx=xw/.005-.5;fy=yw/.005-.5;ix=np.floor(fx).astype(int);iy=np.floor(fy).astype(int);tx=fx-ix;ty=fy-iy
def sample(dx,dy):return at[np.clip(iy+dy,0,1649),np.clip(ix+dx,0,1799)]
bil=(1-ty[:,None])*((1-tx[:,None])*sample(0,0)+tx[:,None]*sample(1,0))+ty[:,None]*((1-tx[:,None])*sample(0,1)+tx[:,None]*sample(1,1));v=bil@L;r=np.floor(yw/.15).astype(int);groups=[]
for row in np.unique(r):
 ix=np.flatnonzero(r==row);seam=atlas.rows[int(row)]['targetSeamPx']/512*1.8;n=np.floor((xw[ix]-seam)/1.8).astype(int);u=xw[ix]-seam-n*1.8;vv=yw[ix]-row*.15
 for board in np.unique(n):
  k=(n==board)&(u>=.05)&(u<=1.75)&(vv>=.03)&(vv<=.12)
  if k.sum()<100:continue
  ids=ix[k];mask=np.zeros((720,1280),'u1');mask[sy[ids],sx[ids]]=1;mean=float(v[ids].mean());groups.append({'row':int(row),'board':int(board),'pixels':int(k.sum()),'sourceMeanMultiplierY':mean,'sourceMultiplierStd':float(v[ids].std()),'sourceMaskSHA':hashlib.sha256(mask.tobytes()).hexdigest(),'class':'bright'if mean>=1.06 else'dark'if mean<=.94 else'neutral'})
assert len(groups)==103 and sum(x['class']=='bright'for x in groups)==19 and sum(x['class']=='dark'for x in groups)==19
# Actual raw material source independently pinned; current implementation source only documents intended scales.
gl=P('/tmp/offline-cg-result-xfx3-off-passive-v1/worker/offline-diagnostic.glb');assert H(gl)=='88ba7c09f2f5820cac7f1ffb84ff758eb904099a9132c6bcd7a6124c9d8defc0'
with gl.open('rb')as f:f.read(12);n,_=struct.unpack('<II',f.read(8));j=json.loads(f.read(n));n,_=struct.unpack('<II',f.read(8));raw=f.read(n)
mat=j['materials'][0];mp=mat['pbrMetallicRoughness'];maps={}
for name,k in [('albedo',mp['baseColorTexture']),('MR',mp['metallicRoughnessTexture']),('normal',mat['normalTexture'])]:
 im=j['images'][j['textures'][k['index']]['source']];b=j['bufferViews'][im['bufferView']];data=raw[b.get('byteOffset',0):b.get('byteOffset',0)+b['byteLength']];a=np.array(Image.open(io.BytesIO(data)).convert('RGB'));maps[name]={'sha256':hashlib.sha256(data).hexdigest(),'dimensions':list(a.shape[:2][::-1])}
 if name=='MR':maps[name]['roughnessPercentiles']=np.percentile(a[:,:,1]/255.,[0,5,50,95,100]).tolist();maps[name]['metalRange']=[int(a[:,:,2].min()),int(a[:,:,2].max())]
src=P('/workspace/scratch/ccdb7c42ce26/floorplan-recovered-repo/src/lib/threeMaterials.ts');sourceText=src.read_text();fn=sourceText[sourceText.index('function paintOak('):sourceText.index('function paintTerrazzo(')]
assert all(x in fn for x in ('const plankCount = 12','grain < 20','color.lineWidth = 0.45 + random() * 0.7','color.lineWidth = 1.25'))
out={'terminal':'PASS_BOARDREAD1_SOURCE_FREQUENCY_DIAGNOSIS_ONLY','priorQ2OpticalHOLD':True,'priorQ1FlatHOLD':True,'physicalRawMaterial':{'material':mat,'maps':maps,'sourceImplementationFileSHA':H(src),'paintOakFunctionSHA':hashlib.sha256(fn.encode()).hexdigest(),'tileWorldM':1.8,'texelMM':1800/512,'boardWidthMM':150,'strokesPerBoard':20,'authoredAverageStrokeSpacingMM':150/20,'authoredStrokeWidthMM':[.45*1800/512,1.15*1800/512],'shortJointColorWidthMM':1.25*1800/512,'scope':'current implementation documents intended source scales; actual GLB and map bytes are authority'},'actual720Source':{'fohPureTopPixels':int(m.sum()),'pitchPercentiles':pp,'neighborPitchMM':pitch,'twoSampleSupportEstimate':resolv},'priorQ2ActualSourcePairSignal':signal,'existingFIGURE1BoardGroupSupport':{'groupCount':len(groups),'bright':19,'dark':19,'allGroupPixels':sum(x['pixels']for x in groups),'minMaxGroupMeanMultiplier':[min(x['sourceMeanMultiplierY']for x in groups),max(x['sourceMeanMultiplierY']for x in groups)],'groups':groups,'physicalMarginsM':{'shortJoint':.05,'rowEdge':.03},'sourceOnlyNoCandidatePixels':True},'scope':'actual Q2 existing source/raw image diagnostic only, no new render, no arbitrary brightness or copied photos'}
print(json.dumps(out,indent=2))
