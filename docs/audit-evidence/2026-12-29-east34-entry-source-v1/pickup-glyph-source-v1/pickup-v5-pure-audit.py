"""Source-only original procedural glyph geometry and exact historical owner-mask projection."""
from pathlib import Path as P
import numpy as np,json,hashlib,collections,ast
S=P('/tmp/east34-entry-source-v1')
H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
r=S/'pickup-v5-glyph-recipe.json';rpy=S/'pickup-v5-glyph-recipe.py';raw=S/'pickup-wayfinding-raw-preflight-v1.json';m=S/'actual-static-v3/anchor-masks.npz';cam=S/'camera-math.json'
assert H(r)=='88f973142a465e8529bdb52625d7966e7f92b7ffaa5092a1efd0ebf9ddffeb8a' and H(rpy)=='a1892baf5e49b14847e822f0000a13c1f2727d407633471e197264c4a5f746f1' and H(raw)=='7b5e0e025d0f160782495d6ee9fb57728568ffa09416ebc90431c23d9022e9b1' and H(m)=='91c16797a7ad92c3cc91a14a8caa3b36031b25af47aeabc0eb1944a951b9d5bb' and H(cam)=='c763a710f40fba476b2feee60b41d74496810b218eab86523cbcb4a0aa20df5a'
q=json.loads(r.read_bytes());ns={'__name__':'audit'};exec(compile(ast.parse(rpy.read_text()),str(rpy),'exec'),ns);assert q==json.loads(json.dumps(ns['recipe']()))
p=json.loads(raw.read_bytes());assert all(p['gates'].values());v,gl=q['roles'];board=np.asarray(v['vertsGltf']);glyph=np.asarray(gl['vertsGltf']);bt=board[v['faces']];gt=glyph[gl['faces']]
def normal(t):return np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0])
def edgecounts(fs):return collections.Counter(tuple(sorted((a,b))) for f in fs for a,b in zip(f,f[1:]+f[:1]))
assert len(bt)==12 and len(gt)==174
bn=normal(bt);gn=normal(gt);signedvol=np.sum(np.einsum('ij,ij->i',bt[:,0],np.cross(bt[:,1],bt[:,2])))/6
camq=json.loads(cam.read_bytes())['frames'][14];e=np.array(camq['gltfEyeM']);a=np.array(camq['aim']['gltfTargetM']);unit=lambda t:t/np.linalg.norm(t);F=unit(a-e);R=unit(np.cross(F,[0,1,0]));U=np.cross(R,F)
mask=np.load(m,allow_pickle=False);names=mask['ownerNames'].tolist();host='wall-fictional-cafe-service-redesign-kitchen-front';owner=mask['owner14'];vis=set(tuple(x['xy']) for x in p['frame14']['visibleRecords']);inside=set(tuple(x)for x in q['inkCells']);hits=[];chars=[0]*6
for yy in range(128,141):
 for xx in range(400,444):
  d=unit(F+R*((xx+.5)/320-1)*18/22+U*(1-(yy+.5)/180)*10.125/22)
  t=(-2.4469-e[2])/d[2];pt=e+d*t;col=int(np.floor((pt[0]-(2.2-37*.016/2))/.016));row=int(np.floor((1.716-pt[1])/.016))
  if (col,row) in inside:
   ix=next(i for i,x in enumerate((0,6,12,18,26,32))if x<=col<x+5);chars[ix]+=1;hits.append([xx,yy,ix,names[int(owner[yy,xx])],(xx,yy)in vis])
gates={'boardFixedBounds':np.allclose(board.min(0),p['candidate']['boardBoundsGltf'][0],atol=1e-12)and np.allclose(board.max(0),p['candidate']['boardBoundsGltf'][1],atol=1e-12),'boardClosedOutward':set(edgecounts(v['faces']).values())=={2} and signedvol>0,'glyphAllPositiveAreaAndFrontNormal':bool(np.all(gn[:,2]>0)and np.all(gn[:,:2]==0)),'glyphWithinFixedBoxAndFrontPlane':bool(glyph[:,0].min()>=1.88 and glyph[:,0].max()<=2.52 and glyph[:,1].min()>=1.60 and glyph[:,1].max()<=1.72 and np.all(glyph[:,2]==-2.4469)),'originalGridNoExternalFont':len(inside)==87 and len(gt)==2*len(inside),'glyphSourceAtLeast20pxAnd2Each':len(hits)>=20 and min(chars)>=2,'glyphAllHostAndInsidePreviousBoardProjection':all(x[3]==host and x[4] for x in hits)}
out={'terminal':'PASS_PICKUP_GLYPH_PURE_GEOMETRY_ONLY'if all(gates.values())else'HOLD_PICKUP_GLYPH_PURE_GEOMETRY_ONLY','scope':'Source geometry and historical static first-hit mask only; no Blender/run/render/legibility claim. Original procedural text, no external font. Fixed anchor, panel and light/camera unchanged.','gates':{k:bool(v)for k,v in gates.items()},'inkPixels':len(hits),'perLetter':chars,'hits':hits,'boardVolumeM3':float(signedvol),'glyphAreaM2':float(np.linalg.norm(gn,axis=1).sum()/2),'pins':{str(x):H(x)for x in (r,rpy,raw,m,cam)}}
print(json.dumps(out,indent=2));assert all(gates.values())
