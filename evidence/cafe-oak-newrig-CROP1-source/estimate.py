"""Source geometry-only native crop selection estimate; no actual new raster or candidate pixels."""
import numpy as np,hashlib,json,sys
from pathlib import Path
f=Path('/tmp/cafe-oak-newrig-REVAL1-probe-actual/frozen-newrig-source-masks.npz');assert hashlib.sha256(f.read_bytes()).hexdigest()=='190755756e7f3c2e8fa8402ae0c510ac36733b3dbd84580b89b5f24e79c68718'
sys.path.insert(0,'/tmp/cafe-oak-FOH-FIGURE1-prereg');import atlas
z=np.load(f,allow_pickle=False);p=z['worldXY'];t=z['roles']==1;dx=np.linalg.norm(np.diff(p,axis=1),axis=2);dy=np.linalg.norm(np.diff(p,axis=0),axis=2);local=t[1:-1,1:-1]&t[:-2,1:-1]&t[2:,1:-1]&t[1:-1,:-2]&t[1:-1,2:];w=np.maximum.reduce([dx[1:-1,:-1],dx[1:-1,1:],dy[:-1,1:-1],dy[1:,1:-1]]);o=np.zeros_like(t);o[1:-1,1:-1]=local&(w<=.042);sel=np.zeros_like(o);sel[310:360,160:480]=True;v=p[o&sel]
r=np.floor(v[:,1]/.15).astype(int);groups=[]
for row in np.unique(r):
 k=r==row;seam=atlas.rows[int(row)]['targetSeamPx']/512*1.8;b=np.floor((v[k,0]-seam)/1.8).astype(int)
 for board in np.unique(b):groups.append({'row':int(row),'board':int(board),'oldSourceCenters':int((b==board).sum())})
assert len(v)==13269 and len(groups)==29 and sum(x['oldSourceCenters']>=20 for x in groups)==28
print(json.dumps({'terminal':'PASS_REVAL_CROP1_PRIOR_SOURCE_ESTIMATE_ONLY','oldCropXYXY':[160,310,480,360],'virtualRaster':[2560,1440],'fixedNativeCropXYXY':[640,1240,1920,1440],'nativePixels':256000,'oldCenterSupportEstimate':len(v),'oldCenterBoardGroups':groups,'physicalXYRangeFromWestFrontM':[v.min(0).tolist(),v.max(0).tolist()],'scope':'prior actual source first-hit estimate, new virtual rays not yet cast, no visual proof'},indent=2))
