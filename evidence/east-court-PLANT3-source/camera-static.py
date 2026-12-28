"""Original fixed PLANT1 studio camera envelope eligibility, source only."""
import pathlib,json,hashlib,numpy as np
D=pathlib.Path(__file__).parent;H=lambda p:hashlib.sha256(pathlib.Path(p).read_bytes()).hexdigest()
source=D/'static.json';assert H(source)=='f9c81e0341cd35e6d99fd3a8b6b62dec4064b77ee98607dba61025c854499d2b';S=json.loads(source.read_text())
pose=pathlib.Path('/tmp/east-court-PLANT1-studio-render-actual/studio-preflight.json');assert H(pose)=='e7289704de20710bb2aa98bd5bf96b904b6b90b1163a72266a78bf0d183a2740';P=json.loads(pose.read_text())['poses'];V=[];C=[]
for q in S['roles']:
 p=np.array(q['verticesGltfMm'])[:,[0,2,1]]/1000;p[:,1]*=-1;V.extend(p)
 for a in q['parts']:
  if a['tag'].startswith('plant0-'):C.extend(p[a['start']:a['start']+a['vertices']])
res={}
for k,v in [('whole',V),('detail',C)]:
 p=P[k]['pose'];e=np.array(p['eye']);f=np.array(p['target'])-e;f/=np.linalg.norm(f);r=np.cross(f,[0,0,1]);r/=np.linalg.norm(r);u=np.cross(r,f);d=np.array(v)-e;z=d@f;xy=np.stack([.5+(d@r)/z*p['lens']/36,.5+(d@u)/z*p['lens']/36*16/9],1);box=[xy.min(0).tolist(),xy.max(0).tolist()];res[k]={'pose':p,'expectedBounds':box,'minDepthM':float(z.min()),'oldFixedMarginGate':all(.05<=x<=.95 for row in box for x in row),'nearDepthGate':float(z.min())>.35}
g={k:bool(v['oldFixedMarginGate']and v['nearDepthGate'])for k,v in res.items()}
r={'terminal':'PASS_PLANT3_ORIGINAL_STUDIO_CAMERA_SOURCE_ONLY'if all(g.values())else'HOLD_PLANT3_ORIGINAL_STUDIO_CAMERA_MARGIN','sourceSHA':H(source),'oldPoseReceiptSHA':H(pose),'gates':g,'poses':res,'scope':'original fixed actual camera, strict 5% margins unchanged; no rendering or geometry change'}
(D/'camera-static.json').write_text(json.dumps(r,indent=2)+'\n');print(r['terminal'],g)
