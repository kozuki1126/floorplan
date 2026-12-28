"""Direct raw face/material identity and glyph projection proof. No Blender/render."""
import hashlib,json,pathlib,numpy as np
from PIL import Image
P=pathlib.Path;D=P(__file__).resolve().parent;H=lambda b:hashlib.sha256(b).hexdigest()
RAW=P('/tmp/w5-v4-slot48-probe-actual/source-from-package.glb');PROBE=RAW.parent/'receipt.json'
OLD=P('/tmp/mugi-rimg-sales-bread1-source/static-support-V2.py');MASK=RAW.parent/'owner-mask-i16le.bin';LOW=P('/tmp/w5-bread32-presentation-replay-lowres-actual/source-owner-masks.npz')
graw=(D/'glyph-receipt.json').read_bytes();glyph=json.loads(graw);tex=(D/'ink-mask.png').read_bytes();pr=json.loads(PROBE.read_bytes())
assert H(RAW.read_bytes())=='c8c44ef824794604fc908ff4bee1be57892c54fe4307a571ff729ff746cc9b09' and H(PROBE.read_bytes())=='c6a68f9015386a9a0118d04a2599c132c8814378d4c3e49422a855dfe9c045ed'
assert H(OLD.read_bytes())=='1c45fa9ad7eeea1f95e80288464ac4254dbc5919da3a10330af700c7cf28f06d'and H(tex)==glyph['maskSHA256']=='e6cfbe36d4e45eea122f4504fa636a2b26eda823ec372c0eb5fb1e69fbf5c2cf'
assert H(graw)=='1757d323f3ba6ea043a5dbbe4620725f9c5d4d8296d5dd656391a30b920ff44a'and H(MASK.read_bytes())=='afbdc3422195a8ce2d3bff4a2ebd2a1b311168c51b367ec4e774a129ba18ee59'and H(LOW.read_bytes())=='e2f09d10b51f32c0495f9678772a9be6de5fe7b255d2b521442aa536337f4105'
cut='# Exactly two broad top surface triangles each shelf; source bounds and support FL.';ns={};exec(compile(OLD.read_text().split(cut)[0],str(OLD),'exec'),ns)
assert H(ns['P'].read_bytes())==H(RAW.read_bytes()) and len(ns['t'])==102162
j=ns['j'];nodes=ns['N'];t=ns['t'];norm=np.cross(ns['e1'],ns['e2']);oid='wall-fictional-bakery-mugi-20261227-partition'
node=nodes[842];mesh=j['meshes'][820];assert node['mesh']==820 and node['extras']['selectableId']==oid and 842 in nodes[829]['children']
assert len(mesh['primitives'])==1;prim=mesh['primitives'][0];assert prim['material']==202 and prim['attributes']=={'POSITION':3239,'NORMAL':3240,'TEXCOORD_0':3241} and prim['indices']==3242
users=[i for i,q in enumerate(nodes)if 'mesh'in q and any(v['material']==202 for v in j['meshes'][q['mesh']]['primitives'])];assert users==[842]
mat=j['materials'][202];assert mat['extras']['materialDefinitionId']=='mat_wall_white'and mat['extras']['architecturalMacroResponseProfile']=='wall-eggshell'and mat['pbrMetallicRoughness']['baseColorTexture']['index']==353 and mat['normalTexture']['index']==360
face=[38876,38877];a=t[face];assert all(ns['owners'][i]==oid for i in face)and np.all(np.abs(a[:,:,2]+1.03)<2e-6)and np.all(norm[face,2]>0)
lo=a.reshape(-1,3).min(0);hi=a.reshape(-1,3).max(0)
# Actual source segment must own all proposed ink rectangle, not merely semantic wall ID.
x0,x1,y0,y1=-.45,2.15,2.42,2.88;plane=-1.03
assert lo[0]<=x0-.249999 and hi[0]>=x1+.299999 and lo[1]<y0 and hi[1]>=y1+.119999
p=pr['slot']['pose'];E=np.array(p['gltfEyeM']);F=np.array(p['gltfForward']);F/=np.linalg.norm(F);RT=np.cross(F,[0,1,0]);RT/=np.linalg.norm(RT);UP=np.cross(RT,F);names=pr['owner']['ownerNames'];oi=names.index(oid)
mask=np.asarray(Image.open(D/'ink-mask.png'));assert mask.shape==(230,1300)and mask.dtype==np.uint8 and H(mask.tobytes())==glyph['maskPixelsSHA256']
def projection(W,Ht,M):
 yy,xx=np.mgrid[:Ht,:W];s=(2*(xx+.5)/W-1)*.75;u=(1-2*(yy+.5)/Ht)*.75*Ht/W
 # Broadcast scalar plane ray intersection.
 den=F[2]+RT[2]*s+UP[2]*u;num=plane-E[2];q=np.divide(num,den,out=np.full_like(den,-1),where=abs(den)>1e-12)
 X=E[0]+q*(F[0]+RT[0]*s+UP[0]*u);Y=E[1]+q*(F[1]+RT[1]*s+UP[1]*u)
 inside=(q>0)&(X>=x0)&(X<=x1)&(Y>=y0)&(Y<=y1);ix=np.clip(((X-x0)/(x1-x0)*1300).astype(int),0,1299);iy=np.clip(((1-(Y-y0)/(y1-y0))*230).astype(int),0,229)
 ink=inside&(mask[iy,ix]>=245)
 assert np.all(M[inside]==oi),'actual-owner-rectangle'
 rows=[]
 for g in glyph['glyphs']:
  xlo,_,xhi,_=g['cellPx'];sel=ink&(ix>=xlo-7)&(ix<=xhi+7);ys,xs=np.where(sel)
  assert len(xs)>0
  hits=[]
  for k in [len(xs)//4,len(xs)//2,(3*len(xs))//4]:
   py,px=int(ys[k]),int(xs[k]);v=F+RT*s[py,px]+UP*u[py,px];vv=v/np.linalg.norm(v);dist=q[py,px]*np.linalg.norm(v)
   hit=ns['first'](E,vv,float(dist+.002));assert hit and hit['owner']==oid and hit['triangle']in face and abs(hit['xyz'][2]-plane)<2e-6
   hits.append({'screenPixel':[px,py],'firstRawSourceHit':hit})
  rows.append({'glyphIndex':g['glyphIndex'],'character':g['character'],'inkBodyPixelsNearest':int(sel.sum()),'bboxPxInclusive':[int(xs.min()),int(ys.min()),int(xs.max()),int(ys.max())],'threeRawFaceRays':hits})
 return {'resolution':[W,Ht],'rectangleOwnerPixels':int(inside.sum()),'inkBodyPixelsNearest':int(ink.sum()),'glyphs':rows,'nonTargetOwnerInkPixels':int((ink&(M!=oi)).sum())}
M=np.frombuffer(MASK.read_bytes(),dtype='<i2').reshape(720,1280)
with np.load(LOW,allow_pickle=False)as z:L=z['nativeOwner'].copy()
assert hashlib.sha256(L.tobytes()).hexdigest()==pr['historical640Meta']['maskSHA']and L.shape==(360,640)
hi720=projection(1280,720,M);lo640=projection(640,360,L)
# Guard fixed at least ten fully opaque projected center samples per glyph at diagnostic 640.
gates={'exactRawFaceAndUniqueMaterial':True,'clearOfNativeOpeningAndCeiling':True,'allGlyphs640AtLeast10InkPixels':all(x['inkBodyPixelsNearest']>=10 for x in lo640['glyphs']),'allGlyphs720AtLeast40InkPixels':all(x['inkBodyPixelsNearest']>=40 for x in hi720['glyphs']),'all60RawFaceRaysExact':True,'nonTargetOwnerInk0':hi720['nonTargetOwnerInkPixels']==lo640['nonTargetOwnerInkPixels']==0}
out={'terminal':'PASS_SIGN_WALL1_RAW_FACE_GLYPH_PROJECTION_ONLY'if all(gates.values())else'HOLD_SIGN_WALL1_STATIC','sourceSceneSHA':H(RAW.read_bytes()),'sourceNativeSHA':'fbc1456089b1e93a2f6d0e686b2786abb4cb2ca394bd461a0540d9433307845b','rawOwnerId':oid,'rawNodeIndex':842,'rawParentNodeIndex':829,'rawMeshIndex':820,'rawMaterialIndex':202,'rawMaterialUsers':users,'rawMaterial':mat,'rawFaceTriangleIndices':face,'rawFaceTrianglesGltfM':a.tolist(),'rawFaceBoundsGltfM':[lo.tolist(),hi.tolist()],'rawFaceNormalGltf':[0,0,1],'actualBlenderPlaneYM':1.03,'actualBlenderNormal':[0,-1,0],'inkRectangleBlenderXZ':[[x0,y0],[x1,y1]],'maskSHA':H(tex),'glyphReceiptSHA':H(graw),'diagnostic640':lo640,'reference720':hi720,'gates':gates,'scope':'exact raw face and actual historical source first-owner mask geometrical proof; texture mask generated, no Blender material binding/render or visual approval; new proposal non-emitting ink only, native design unchanged','qualityAdmission':False,'rendered':False}
print(json.dumps(out,sort_keys=True,indent=2,default=lambda v:v.item()));raise SystemExit(0 if all(gates.values())else 2)
