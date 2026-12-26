# SPDX-License-Identifier: MIT
# Independent 61-830-21-2 W1800 3-shelf candidate (NOT resized BL005).
# Static closed drawers, empty; source-constrained outer dimensions; detail estimates.
# Run in isolated new output only: blender -b -t 1 -P generate_61830212.py -- OUT
import bpy,math,sys,json,hashlib
from pathlib import Path
from math import sin,cos,pi
OUT=Path(sys.argv[sys.argv.index('--')+1]);OUT.mkdir(parents=True,exist_ok=False)
ID='storeexpress-61-830-21-2-white-smalltop-three-shelf-h1100-reference'
SOURCE='255f97f113a0edb949bc837c608742f2e8830e93'
MAT={
 'White_coated_wood':((.81,.82,.80,1),.02,.60),
 'White_melamine':((.88,.88,.85,1),.02,.38),
 'Dark_static_markers':((.018,.020,.019,1),.05,.65),
 'Satin_hardware':((.50,.52,.53,1),.75,.32),
 'White_adjuster':((.65,.67,.63,1),.03,.58),
}
class Batch:
 def __init__(self):self.v=[];self.f=[]
 def add(self,v,f):
  k=len(self.v);self.v.extend(tuple(float(x)*.001 for x in p)for p in v)
  self.f.extend(tuple(k+i for i in face)for face in f)
def build(lod):
 bpy.ops.wm.read_factory_settings(use_empty=True)
 near=lod=='near';far=lod=='far'
 g={k:Batch()for k in MAT};parts=[]
 W='White_coated_wood';T='White_melamine';D='Dark_static_markers';S='Satin_hardware';A='White_adjuster'
 def note(role,m,v):
  parts.append({'role':role,'material':m,'boundsMm':[[min(p[i]for p in v),max(p[i]for p in v)]for i in range(3)]})
 def box(role,m,x0,x1,y0,y1,z0,z1):
  assert x1>x0 and y1>y0 and z1>z0
  v=[(x0,y0,z0),(x1,y0,z0),(x1,y1,z0),(x0,y1,z0),(x0,y0,z1),(x1,y0,z1),(x1,y1,z1),(x0,y1,z1)]
  g[m].add(v,[(0,3,2,1),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7),(4,5,6,7)]);note(role,m,v)
 def profile_x(role,m,x0,x1,p):
  n=len(p);v=[(x,y,z)for x in (x0,x1)for y,z in p]
  f=[tuple(reversed(range(n))),tuple(range(n,2*n))]
  f.extend((i,(i+1)%n,(i+1)%n+n,i+n)for i in range(n));g[m].add(v,f);note(role,m,v)
 def cylinder(role,m,axis,lo,hi,u0,v0,r,n):
  assert hi>lo and r>0
  def point(z,u,v):
   if axis=='z':return u,v,z
   if axis=='x':return z,u,v
   if axis=='y':return v,z,u
   raise ValueError(axis)
  v=[point(z,u0+r*cos(2*pi*i/n),v0+r*sin(2*pi*i/n))for z in (lo,hi)for i in range(n)]
  v.extend([point(lo,u0,v0),point(hi,u0,v0)])
  f=[(i,(i+1)%n,(i+1)%n+n,i+n)for i in range(n)]
  f.extend((2*n,(i+1)%n,i)for i in range(n));f.extend((2*n+1,i+n,(i+1)%n+n)for i in range(n))
  g[m].add(v,f);note(role,m,v)
 # W1800 (source), D600 (source), H1100 (source).
 # Staff -Y; customer +Y; x+ = right from staff. Source plinth W1782 D559 H70.
 # Skirt clearance4, dimensions of legs and six-leg count are estimates.
 box('plinth-front',W,-891,891,-279.5,-261.5,4,70)
 box('plinth-rear',W,-891,891,261.5,279.5,4,70)
 for name,x0,x1 in [('left',-891,-873),('right',873,891)]:
  box('plinth-'+name,W,x0,x1,-261.3,261.3,4,70)
 n=12 if near else 8 if not far else 4
 for ix,x in enumerate((-840,0,840)):
  for iy,y in enumerate((-237,237)):
   cylinder(f'foot-{ix}-{iy}',A,'z',0,11.8,x,y,14,n)
   cylinder(f'stem-{ix}-{iy}',S,'z',12,45,x,y,5,8 if near else 6 if not far else 4)
 # Cavity: clear left+centre width1156; right568; depth579; storage H648.
 # Side panels22 and divider32 are inferred allocations of source total76.
 # Base top FL90 / upper cavity underside738 are inferred source-consistent heights.
 box('bottom',W,-877.8,877.8,-300,278.8,70.2,90)
 for name,x0,x1 in [('left',-900,-878),('right',878,900)]:
  if far:box('side-'+name,W,x0,x1,-300,278.8,70.2,1069.8)
  else:profile_x('side-'+name,W,x0,x1,[(-300,70.2),(278.8,70.2),(278.8,1069.8),(-294,1069.8),(-298.24,1068.04),(-300,1063.8)])
 box('customer-back',W,-900,900,279,300,70.2,1069.8)
 box('lower-divider',W,278,310,-300,278.8,90.2,737.8)
 # Three actual shelf boards, source T20; installed pose and clear assembly seam inferred.
 box('wide-shelf-lower',W,-877.8,277.8,-297.8,278.8,310,330)
 box('wide-shelf-upper',W,-877.8,277.8,-297.8,278.8,550,570)
 box('narrow-shelf',W,310.2,877.8,-297.8,278.8,430,450)
 # Main top FL900 family inference, top thickness30/source; upper H1100/D200 source.
 box('staff-top',T,-877.8,877.8,-300,278.8,870,900)
 box('customer-small-top',T,-900,900,100,300,1070,1100)
 # Fixed header underside FL738: source cavity H648 preserved exactly (738-90).
 box('fixed-drawer-header',W,-877.8,877.8,-300,278.8,738,758)
 box('drawer-divider-left',W,-309.5,-290.5,-279.8,160,758.2,869.8)
 box('drawer-divider-right',W,278.2,309.8,-279.8,160,758.2,869.8)
 # Source drawer interior 518×388×77 not modeled; only closed front proxies.
 for name,x0,x1 in [('left',-876.5,-301.5),('centre',-298.5,276.5),('right',311.5,876.5)]:
  box('closed-drawer-'+name,W,x0,x1,-298,-280,760,868.5)
 # Right lock only. Geometry/positions inferred, no functioning lock or key.
 cylinder('right-static-lock-rim',S,'y',-299.35,-298.2,814,594,6,12 if near else 8 if not far else 4)
 cylinder('right-static-lock-core',D,'y',-299.6,-299.45,814,594,2.2,8 if near else 6 if not far else 4)
 # Only one visible right photograph-backed bottom grommet marker. Location/diameter inferred.
 cylinder('right-static-grommet',D,'z',90.2,91,700,224,12,12 if near else 8 if not far else 4)
 # Source 60 pitch ×9 optional positions; offsets/diameters inferred. 4 inner faces×2
 # depth columns×9; tiny separate dark marks, no structural drilling or fasteners.
 if not far:
  for fi,(x0,x1) in enumerate([(-877.97,-877.88),(277.88,277.97),(310.03,310.12),(877.88,877.97)]):
   for yi,y in enumerate((-245,225)):
    for j in range(9):
     cylinder(f'pitch-marker-{fi}-{yi}-{j}',D,'x',x0,x1,y,130+j*60,1.6,8 if near else 4)
 for key,b in g.items():
  if not b.f:continue
  mat=bpy.data.materials.new(key);mat.diffuse_color=MAT[key][0];mat.use_nodes=True
  bs=mat.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=MAT[key][0];bs.inputs['Metallic'].default_value=MAT[key][1];bs.inputs['Roughness'].default_value=MAT[key][2]
  mesh=bpy.data.meshes.new(key);mesh.from_pydata(b.v,[],b.f);mesh.update()
  assert not mesh.validate(verbose=False,clean_customdata=False)
  ob=bpy.data.objects.new(key,mesh);bpy.context.collection.objects.link(ob);ob.data.materials.append(mat)
  ob['assetId']=ID;ob['lod']=lod;ob['scope']='static empty closed drawers; not physical support/installation; independently inferred detail'
 bpy.context.scene.unit_settings.system='METRIC';bpy.context.scene['source']='Exact SKU 61-830-21-2 source product and photographs; dossier '+SOURCE
 caps={'near':12000,'mid':3000,'far':500}
 tri=sum(sum(len(p.vertices)-2 for p in o.data.polygons)for o in bpy.context.scene.objects if o.type=='MESH')
 assert tri<=caps[lod],(lod,tri);assert len([b for b in g.values()if b.f])==5
 glb=OUT/(ID+'-'+lod+'.glb')
 bpy.ops.wm.save_as_mainfile(filepath=str(OUT/(ID+'-'+lod+'.blend')))
 bpy.ops.export_scene.gltf(filepath=str(glb),export_format='GLB',export_yup=True,export_apply=True,export_animations=False,export_extras=True)
 record={'assetId':ID,'lod':lod,'triangles':tri,'draws':5,'sha256':hashlib.sha256(glb.read_bytes()).hexdigest(),'bytes':glb.stat().st_size,'parts':parts,'sourceDossierGitBlob':SOURCE,'officialNominalMm':[1800,600,1100],'staticEnvelopeIsReferenceOnly':True,'sourceConfirmed':{'leftBayMm':[1156,579,648],'rightBayMm':[568,579,648],'shelfBoardT':20,'topT':30,'smallTopD':200,'shelfCountLeftRight':[2,1],'drawerClosedFrontCount':3,'rightLockCount':1,'plinthMm':[1782,559,70]},'inferred':{'staffTopFlMm':900,'lowerBayBottomFlMm':90,'lowerBayUpperFlMm':738,'sidePanelThicknessMm':22,'dividerThicknessMm':32,'shelfBottomFlMm':[310,550,430],'footCount':6,'grommetModelCount':1,'mountMarkerAbsolutePositionsEstimated':True},'operationVerified':False,'physicalSupportVerified':False,'installationVerified':False,'actualMaximumEnvelopeVerified':False}
 (OUT/(lod+'-parts.json')).write_text(json.dumps(record,indent=2))
 print(json.dumps({k:v for k,v in record.items()if k!='parts'}))
for lod in ('near','mid','far'):build(lod)
