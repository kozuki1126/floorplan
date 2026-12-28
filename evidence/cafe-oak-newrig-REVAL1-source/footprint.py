"""Read-only actual no-render mask diagnostic; no candidate pixels or new render."""
import numpy as np,json,hashlib,pathlib
P=pathlib.Path('/tmp/cafe-oak-newrig-REVAL1-probe-actual');H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
assert H(P/'source-mask-receipt.json')=='5f9693a7ff0c4369a804c640240f316860fb7fbeb41fcc31e1348ca938f562ea' and H(P/'frozen-newrig-source-masks.npz')=='190755756e7f3c2e8fa8402ae0c510ac36733b3dbd84580b89b5f24e79c68718'
q=json.loads((P/'source-mask-receipt.json').read_text());assert q['terminal']=='HOLD_REVAL1_NEW_CAMERA_SOURCE_SUPPORT' and q['counts']['eligible']==0
z=np.load(P/'frozen-newrig-source-masks.npz',allow_pickle=False);p=z['worldXY'];t=z['roles']==1
assert all(hashlib.sha256(z[k].tobytes()).hexdigest()==v for k,v in q['fieldSHA'].items())
dx=np.linalg.norm(np.diff(p,axis=1),axis=2);dy=np.linalg.norm(np.diff(p,axis=0),axis=2);local=t[1:-1,1:-1]&t[:-2,1:-1]&t[2:,1:-1]&t[1:-1,:-2]&t[1:-1,2:]
w=np.maximum.reduce([dx[1:-1,:-1],dx[1:-1,1:],dy[:-1,1:-1],dy[1:,1:-1]])
stats={name:np.percentile(a[sel]*1000,[0,5,25,50,75,95,100]).tolist()for name,a,sel in [('dx',dx,t[:,:-1]&t[:,1:]),('dy',dy,t[:-1,:]&t[1:,:]),('max4',w,local)]}
est=[]
for n in (1,2,3,4,5,6):
 k=int((local&(w<=.0105*n)).sum());est.append({'scale':n,'virtualRaster':[640*n,360*n],'oldSourceCenterSupportEstimate':k,'fraction':k/int(local.sum())})
assert est[0]['oldSourceCenterSupportEstimate']==0 and est[1]['oldSourceCenterSupportEstimate']==0
print(json.dumps({'terminal':'PASS_REVAL1_ACTUAL_FOOTPRINT_DIAGNOSIS_SOURCE_ONLY','originalTerminal':q['terminal'],'sourceMaskSHA':H(P/'frozen-newrig-source-masks.npz'),'actualRoleCounts':q['roleCounts'],'allFourSourceNeighborCount':int(local.sum()),'percentiles':[0,5,25,50,75,95,100],'footprintMM':stats,'linearRasterEstimatesNotActual':est,'recommendation':'1280×720 not supported at old centers; separately prereg 1920 virtual resolution candidate actual native border crop or new downward/closer composition and actual source ray recast. No new source or render, unchanged threshold and original HOLD.'},indent=2))
