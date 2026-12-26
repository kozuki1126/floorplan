# Independent MRN-63RGBSPS, nominal chassis only, no cover and no connecting.
# Blender -b -t1 --python-exit-code 1 -P generate_mrn63.py -- NEW_OUT
import bpy,math,sys,json,hashlib
from pathlib import Path
from math import sin,cos,pi
OUT=Path(sys.argv[sys.argv.index('--')+1]);OUT.mkdir(parents=True,exist_ok=False)
ID='galilei-mrn63rgbsps-open-no-cover-chassis1790900890-reference'
SOURCE='7e906fb2e997cad2b367a27800a8423d468f8425'
MATS={
 'White_exterior_coated_steel_proxy':((.79,.81,.80,1),.06,.52),
 'Satin_edge_rail_proxy':((.51,.53,.54,1),.72,.35),
 'Front_double_glass_single_proxy':((.95,.98,1,.07),0,.16),
 'Dark_skirt_control_wheel_proxy':((.045,.075,.083,1),.05,.48),
 'White_display_liner_proxy':((.88,.89,.87,1),.04,.46),
}
META={'assetId':ID,'sku':'MRN-63RGBSPS','revision':'0.1.0','maker':'フクシマガリレイ株式会社','sourceDossierGit':SOURCE,'sourceDrawingSHA256':'e2d34441b25eae8e97d1bd49b5b5749030d3faebf01884c6b5670e0c57db495e','sourceNumber':'TS3-50312-0','sourceDate':'2022-07-04','nominalChassisMm':[1790,900,890],'modeledChassisMm':[1790,900,890],'actualMaximumFixedEnvelopeMm':None,'sourceFrontLipFLMm':820,'sourceFrontFaceTopFLMm':715,'sourceGlassHeightMm':90,'sourceRearCapDepthMm':195,'sourceInteriorWDHMm':[1710,730,220],'sourceRearSectionHeightMm':230,'sourceDeckAbsoluteFLMm':None,'modelDeckTopFLMm':485,'modelFrontLoadLineFLMm':705,'modelRearLoadLineFLMm':715,'sourceSkirtWDHMm':[1406,678,270],'sourceSkirtBottomFLMm':50,'sourceSkirtTopFLMm':320,'sourceCasterDiameterMm':75,'sourceCasterCenterPitchMm':[1280,465],'sourceCasterFrontOffsetMm':269,'sourceCasterRearOffsetMm':166,'sourceRearExhaustSpaceMinimumMm':50,'sourceBodyConnectionPermitted':False,'sourceNightCover':'S none; N distinct optional, excluded','sourcePriceExTaxJPY':702000,'sourcePriceObservedJst':'2026-12-26','historicalReleasePriceExTaxJPY':638000,'sourceApplication':'refrigerated deli/bento/food display; not wall multilevel or freezer','shelfCount':0,'openTop':True,'inferred':'absolute deck FL, liner/front/back wall thicknesses and projection, double-glazing proxy thickness, skirt grille dimensions/location/bar pitch, deck ridges, caster widths/axle/fork, material finish','excluded':['night cover and vaporizer option','fixed cord root/flexible cord/drain tank/hidden appliance internals','food packing','rear exhaust clearance and physical load/connection/operation/installation/cooling validation'],'normalAssetRegistered':False,'actualInstallationVerified':False,'actualCoolingVerified':False,'physicalSupportVerified':False,'fulfillsDemand':False}
def sub(a,b):return tuple(x-y for x,y in zip(a,b))
def cross(a,b):return(a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])
def dot(a,b):return sum(x*y for x,y in zip(a,b))
def quad(a,b,c,d):return[(a,b,c),(a,c,d)]
def shell(ts):
 anchor=ts[0][0];v=sum(dot(sub(a,anchor),cross(sub(b,anchor),sub(c,anchor)))/6 for a,b,c in ts);assert abs(v)>1e-8
 return ts if v>0 else [tuple(reversed(t))for t in ts]
def box(x0,x1,y0,y1,z0,z1):
 assert x0<x1 and y0<y1 and z0<z1
 p=[(x0,y0,z0),(x1,y0,z0),(x1,y1,z0),(x0,y1,z0),(x0,y0,z1),(x1,y0,z1),(x1,y1,z1),(x0,y1,z1)]
 return [q for f in [(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]for q in quad(*(p[i]for i in f))]
def profile_x(x0,x1,p):
 # Convex Y/Z side profile; source silhouette 820front to890rear.
 a=[(x0,y,z)for y,z in p];b=[(x1,y,z)for y,z in p];n=len(p)
 ts=[(a[0],a[i+1],a[i])for i in range(1,n-1)]+[(b[0],b[i],b[i+1])for i in range(1,n-1)]
 ts +=[q for i in range(n)for q in quad(a[i],a[(i+1)%n],b[(i+1)%n],b[i])]
 return shell(ts)
def wheel_x(x0,x1,y0,z0,r,n):
 a=[(x0,y0+r*cos(2*pi*i/n),z0+r*sin(2*pi*i/n))for i in range(n)]
 b=[(x1,y,z)for _,y,z in a];ts=[(a[0],a[i+1],a[i])for i in range(1,n-1)]+[(b[0],b[i],b[i+1])for i in range(1,n-1)]
 ts +=[q for i in range(n)for q in quad(a[i],a[(i+1)%n],b[(i+1)%n],b[i])]
 return shell(ts)
def build(lod):
 bpy.ops.wm.read_factory_settings(use_empty=True);near=lod=='near';far=lod=='far';
 W,M,G,D,I=MATS;g={k:[]for k in MATS};parts=[]
 def add(name,mat,ts):
  ts=shell(ts);g[mat]+=ts;v=[p for t in ts for p in t]
  parts.append({'role':name,'mat':mat,'triangles':len(ts),'boundsMm':[[min(p[i]for p in v),max(p[i]for p in v)]for i in range(3)]})
 def b(name,mat,*v):add(name,mat,box(*v))
 # Body front/customer -Y and rear +Y. Source chassis width1790, depth900, total890.
 # Side ends40 each; source optical material white coated opaque sides.
 h=lambda y:820+70*(y+450)/900
 for side,x0,x1 in [('left',-895,-855.2),('right',855.2,895)]:
  add('side-'+side,W,profile_x(x0,x1,[(-437.8,320.2),(450,320.2),(450,h(450)-8),(-437.8,h(-437.8)-8)]))
  add('side-front-trim-'+side,M,profile_x(x0,x1,[(-450,320.2),(-438,320.2),(-438,h(-438)-8),(-450,h(-450)-8)]))
  add('side-sloped-cap-'+side,M,profile_x(x0,x1,[(-450,h(-450)-7.8),(450,h(450)-7.8),(450,h(450)),(-450,h(-450))]))
 # Front face top FL715; source glass90 and source highest front lip820.
 b('front-solid-skin',W,-855,855,-450,-418,320.2,715)
 b('front-glass',G,-855,855,-448,-439,715.2,805.2)
 b('front-upper-lip',M,-855,855,-450,-438,805.4,820)
 # Floor/body base and hollow liner, source interior width1710 and depth730.
 b('case-base',W,-855,855,-417.8,434.8,320.2,355)
 b('rear-exterior',W,-855,855,435,450,320.2,875.8)
 b('front-liner',I,-855,855,-405,-400.2,355.2,714.8)
 b('rear-liner',I,-855,855,330.2,339,355.2,858)
 b('bottom-cavity-pan',I,-855,855,-400,330,372,385)
 # Source drawing deck width1710 depth730 exact; absolute FL485 chosen inference.
 b('display-deck',I,-855,855,-400,330,480,485)
 if not far:
  n=40 if near else 16
  for j in range(n):
   x=-830+1660*j/(n-1);b('deck-ridge-'+str(j),I,x-.9,x+.9,-398,328,485.2,486.7)
 # Upper rear cap depth195 and height890 exact; OFF LED and left display proxy.
 b('rear-cap',W,-855,855,255,450,876,890)
 b('rear-cap-front-edge',M,-855,855,255,264,858.2,875.8)
 b('off-led-strip',M,-820,820,264.2,278,866,875.8)
 b('off-control-window',D,-820,-680,251.5,254.8,862,871)
 for j,z in enumerate((775,794,813,832)if not far else (794,832)):
  b('rear-louver-'+str(j),M,-835,835,326.2,330,z,z+5)
 if not far:
  for j,x in enumerate((-450,450)):b('load-line-small-marker-'+str(j),D,x-45,x+45,328.5,330,714,716)
 # Source recessed skirt outer 1406x678, FL50..320, no hidden machinery or splice.
 # Side panels separate with .2mm model seam; back panel full independent.
 b('skirt-left',D,-703,-697,-333,345,50,320);b('skirt-right',D,697,703,-333,345,50,320)
 b('skirt-rear',D,-696.8,696.8,339,345,50,320)
 if far:
  b('skirt-front-solid-proxy',D,-696.8,696.8,-333,-327,50,320)
 else:
  # Source photographic front-right central grille; size/location/count inferred.
  v0,v1,z0,z1=-20,400,86,273
  b('skirt-front-left',D,-696.8,v0-.2,-333,-327,50,320)
  b('skirt-front-right',D,v1+.2,696.8,-333,-327,50,320)
  b('skirt-front-low',D,v0,v1,-333,-327,50,z0-1.5)
  b('skirt-front-high',D,v0,v1,-333,-327,z1+1.5,320)
  cols,rows=(18,11)if near else(9,6);dx=(v1-v0)/cols;dz=(z1-z0)/rows
  # Open holes between distinct strips, backing plate is dark nonfunctional screen.
  for k in range(rows+1):
   z=z0+k*dz;b(f'grille-h-{k}',D,v0,v1,-333,-327,z-1.3,z+1.3)
  for k in range(rows):
   zlo=z0+k*dz+1.5;zhi=z0+(k+1)*dz-1.5
   for j in range(cols+1):
    x=v0+j*dx
    lo=max(v0,x-1.3);hi=min(v1,x+1.3);b(f'grille-v-{k}-{j}',D,lo,hi,-333,-327,zlo,zhi)
  b('grille-inner-dark-screen',D,v0,v1,-324,-322,z0,z1)
 # Source four phi75 caster positions x pitch1280 y pitch465; caster orientation
 # width/fork style inferred. Skirt hollow so wheel top75 partly inside, no hidden contact solids.
 for i,x in enumerate((-640,640)):
  for j,y in enumerate((-181,284)):
   add(f'wheel-{i}-{j}',D,wheel_x(x-11,x+11,y,37.5,37.5,16 if near else 8 if not far else 4))
   b(f'fork-{i}-{j}',M,x-13,x+13,y-10,y+10,75.2,103)
 # No night cover, no actual link/holder or cord. Raw chassis geometry only.
 for role,ts in g.items():
  assert ts
  v=[];index={};faces=[]
  for tr in ts:
   f=[]
   for p in tr:
    k=tuple(round(x,7)for x in p)
    if k not in index:index[k]=len(v);v.append(tuple(x*.001 for x in p))
    f.append(index[k])
   assert len(set(f))==3;faces.append(f)
  mat=bpy.data.materials.new(role);mat.use_nodes=True;rgba,metal,rough=MATS[role];mat.diffuse_color=rgba
  bs=mat.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=rgba;bs.inputs['Metallic'].default_value=metal;bs.inputs['Roughness'].default_value=rough;bs.inputs['Alpha'].default_value=rgba[3]
  if role==G:
   mat.use_backface_culling=False
   if hasattr(mat,'surface_render_method'):mat.surface_render_method='BLENDED'
   elif hasattr(mat,'blend_method'):mat.blend_method='BLEND'
  mesh=bpy.data.meshes.new(role);mesh.from_pydata(v,[],faces);mesh.update();assert not mesh.validate(verbose=False,clean_customdata=False)
  ob=bpy.data.objects.new(role,mesh);bpy.context.collection.objects.link(ob);ob.data.materials.append(mat)
  ob['assetId']=ID;ob['scope']='open-top S chassis only; body connection prohibited; actual installed envelope/physical approval unknown'
 bpy.context.scene.unit_settings.system='METRIC';bpy.context.scene['source']=SOURCE
 count=sum(len(v)for v in g.values());assert count<={'near':12000,'mid':3000,'far':500}[lod],(lod,count)
 p=OUT/f'{ID}-{lod}.glb';bpy.ops.wm.save_as_mainfile(filepath=str(OUT/f'{ID}-{lod}.blend'))
 bpy.ops.export_scene.gltf(filepath=str(p),export_format='GLB',export_yup=True,export_apply=True,export_extras=True,export_animations=False)
 r={**META,'lod':lod,'triangles':count,'draws':len(g),'sha256':hashlib.sha256(p.read_bytes()).hexdigest(),'bytes':p.stat().st_size,'parts':parts,'ventRepresentation':'flat dark face Far proxy' if far else 'hole grid with screen; no airflow verification'}
 (OUT/f'{lod}-parts.json').write_text(json.dumps(r,indent=2)+'\n');print(json.dumps({k:v for k,v in r.items()if k!='parts'},ensure_ascii=False))
for lod in ('near','mid','far'):build(lod)
