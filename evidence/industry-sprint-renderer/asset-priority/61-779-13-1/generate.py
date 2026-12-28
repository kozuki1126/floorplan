#!/usr/bin/env python3
"""Store Express 61-779-13-1, source nominal independent empty fixed reference.
Blender 4.3.2; no installation or physical support claim."""
import bpy, argparse, hashlib, json, math, sys
from pathlib import Path
from mathutils import Vector
P=Path;SHA=lambda b:hashlib.sha256(b).hexdigest()
ID='storeexpress-61-779-13-1-pine-four-shelf-reference'
SRC={'sku':'61-779-13-1','product':'https://www.store-express.com/shop/g/g61-779-13-1/','photo':'https://www.store-express.com/img/goods/L/61-779-13-1_0.jpg','topDrawing':'https://www.store-express.com/img/goods/D8/61-779-13-1_web_cad1.jpg','sideDrawing':'https://www.store-express.com/img/goods/8/61-779-13-1_web_cad3.jpg','manual':'https://www.store-express.com/pdf/KS_068_WoodRack_A4_150511.pdf','envelopeMm':[900,420,1200],'shelfInnerMm':[840,350,16],'sourceTierCount':4,'sourceAdjustmentPitchMm':150,'sourceSideFrames':2,'sourceXBraceAssembly':1,'sourceTappingScrews':4,'sourceNoCasters':True,'sourceFinish':'clear-finished finger-jointed pine; color not calibrated'}
EST={'postSectionMm':[30,35],'postBottomFlMm':8,'shelfTopFlMm':[285,585,885,1185],'rungCentersFlMm':[103+150*i for i in range(8)],'rungDiameterMm':12,'slatCountPerShelf':8,'slatGapMm':4,'slatDepthMm':40.25,'underRailDepthMm':350,'underRailHeightMm':10,'staticSupportOnly':'rung first FL revised 113 to103 before generation to separate 10mm modeled underrail and shelf board thickness; first FL unmeasured','braceRodDiameterMm':4,'braceYmm':[188,194],'braceEndXMm':417,'braceFlMm':[330,1030],'mountPadApproxMm':[1,6,6],'feetDiameterMm':22,'feetHeightMm':8,'unknown':'actual joinery, precise bars and slat count/gaps, installed position/load/stability, material/color/finish calibration'}
MATS={'frame':('Pine frame, clear reference',(.53,.34,.17),.0,.50),'shelf':('Pine shelf, clear reference',(.58,.39,.21),.0,.48),'steel':('Metal X brace reference',(.28,.30,.32),.65,.38),'foot':('Black adjuster proxy',(.018,.019,.020),.02,.63)}
def material(k):
 name,c,metal,rough=MATS[k];m=bpy.data.materials.new(name);m.use_nodes=True;p=m.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*c,1);p.inputs['Metallic'].default_value=metal;p.inputs['Roughness'].default_value=rough;m.diffuse_color=(*c,1);return m
def box(lo,hi):
 x,y,z=lo;X,Y,Z=hi
 v=[(x,y,z),(X,y,z),(X,Y,z),(x,Y,z),(x,y,Z),(X,y,Z),(X,Y,Z),(x,Y,Z)]
 f=[]
 for a,b,c,d in [(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]:f.extend([(a,b,c),(a,c,d)])
 return v,f
def cylinder(a,b,r,n):
 a=Vector(a);b=Vector(b);axis=(b-a).normalized()
 ref=Vector((0,0,1)) if abs(axis.z)<.9 else Vector((1,0,0))
 u=axis.cross(ref).normalized();v=axis.cross(u).normalized()
 vs=[tuple(p+r*(math.cos(2*math.pi*i/n)*u+math.sin(2*math.pi*i/n)*v)) for p in (a,b) for i in range(n)]
 fs=[]
 for i in range(n):
  j=(i+1)%n;fs.extend([(i,j,n+j),(i,n+j,n+i)])
 for i in range(1,n-1):fs.extend([(0,i+1,i),(n,n+i,n+i+1)])
 return vs,fs
def build(lod):
 bpy.ops.wm.read_factory_settings(use_empty=True);s=bpy.context.scene;s.unit_settings.system='METRIC'
 root=bpy.data.objects.new(ID,None);s.collection.objects.link(root)
 for k,v in {'assetId':ID,'sku':'61-779-13-1','revision':'0.1.0','lod':lod,'scope':'independent-empty-fixed-visual-reference-not-installation','supportSurface':False,'mountVerified':False,'loadVerified':False,'installationVerified':False,'standalone':True,'shelfCount':4,'slatGapsActualInLod':lod!='far','sourceModelAuthority':'catalog nominal and independent approximate details'}.items():root[k]=v
 bins={k:([],[])for k in MATS};roles=[]
 def add(id,k,g):
  vs,fs=g;v,f=bins[k];offset=len(v);v.extend(vs);f.extend(tuple(offset+i for i in t)for t in fs);roles.append({'id':id,'material':k,'triangles':len(fs),'boundsMm':[[min(p[i]for p in vs)for i in range(3)],[max(p[i]for p in vs)for i in range(3)]]})
 def B(id,k,x0,x1,y0,y1,z0,z1):add(id,k,box((x0,y0,z0),(x1,y1,z1)))
 n={'near':12,'mid':8,'far':4}[lod]
 for side,x in [('L',-435),('R',435)]:
  for end,y in [('F',-192.5),('B',192.5)]:
   B('post:'+side+end,'frame',x-15,x+15,y-17.5,y+17.5,8,1200)
   if lod=='far':B('foot:'+side+end,'foot',x-11,x+11,y-11,y+11,0,8)
   else:add('foot:'+side+end,'foot',cylinder((x,y,0),(x,y,8),11,n))
  for i,z in enumerate(EST['rungCentersFlMm']):
   if lod=='far':B('rung:'+side+':'+str(i),'frame',x-6,x+6,-175,175,z-6,z+6)
   else:add('rung:'+side+':'+str(i),'frame',cylinder((x,-175,z),(x,175,z),6,n))
 for j,z in enumerate(EST['shelfTopFlMm']):
  if lod=='far':B('shelf:'+str(j)+':slab','shelf',-420,420,-175,175,z-16,z)
  else:
   for i in range(8):
    y=-175+i*44.25;B('shelf:'+str(j)+':slat:'+str(i),'shelf',-420,420,y,y+40.25,z-16,z)
  for k,x in [('L',-426),('R',426)]+([]if lod=='far'else [('C',0)]):
   # End rails span from shelf edge onto source side bar; upper source board
   # thickness16 kept separate. Only model tangent contact, not actual join.
   width=30 if k!='C' else 20
   B('shelf:'+str(j)+':under:'+k,'shelf',x-width/2,x+width/2,-175,175,z-26,z-16)
 for i,(y,z0,z1) in enumerate([(188,330,1030),(194,1030,330)]):
  add('brace:rod:'+str(i),'steel',cylinder((-417,y,z0),(417,y,z1),2,{'near':10,'mid':6,'far':4}[lod]))
  if lod!='far':
   B('brace:mount:'+str(i)+':L','steel',-420,-419,y-3,y+3,z0-3,z0+3)
   B('brace:mount:'+str(i)+':R','steel',419,420,y-3,y+3,z1-3,z1+3)
 for k,(vs,fs) in bins.items():
  m=bpy.data.meshes.new(k+'__mesh');m.from_pydata([tuple(x/1000 for x in p)for p in vs],[],fs);m.update();o=bpy.data.objects.new('Batch '+k,m);s.collection.objects.link(o);o.parent=root;o.data.materials.append(material(k));o['materialBatch']=k;root['roleManifestExternal']=True
 return roles
def main():
 ap=argparse.ArgumentParser();ap.add_argument('--out',required=True,type=P);a=ap.parse_args(sys.argv[sys.argv.index('--')+1:]);assert a.out.parent==P('/tmp')and a.out.resolve()==a.out and not a.out.exists();a.out.mkdir()
 manifest={'terminal':'HOLD','source':SRC,'modelEstimates':EST,'physicalAdmission':False,'registryAdmission':False,'generatorSHA256':SHA(P(__file__).read_bytes()),'blender':bpy.app.version_string,'lods':[]}
 try:
  assert bpy.app.version_string=='4.3.2'
  for lod,budget in [('near',12000),('mid',3000),('far',500)]:
   roles=build(lod);p=a.out/(ID+'-'+lod+'.glb')
   if lod=='near':bpy.ops.wm.save_as_mainfile(filepath=str(a.out/(ID+'.blend')))
   bpy.ops.export_scene.gltf(filepath=str(p),export_format='GLB',export_apply=True,export_extras=True)
   b=p.read_bytes()
   import struct
   j=json.loads(b[20:20+struct.unpack_from('<I',b,12)[0]])
   tri=sum(j['accessors'][q['indices']]['count']//3 for m in j['meshes']for q in m['primitives']);draw=sum(len(m['primitives'])for m in j['meshes'])
   assert tri==sum(x['triangles']for x in roles) and tri<=budget and draw==4 and len(j['materials'])==4 and len(b)<=1048576
   manifest['lods'].append({'lod':lod,'file':p.name,'sha256':SHA(b),'bytes':len(b),'triangles':tri,'draws':draw,'roles':roles})
  manifest['terminal']='WOODRACK_GENERATED_PENDING_INDEPENDENT_RAW'
 except Exception as e:manifest['error']=repr(e)
 (a.out/'generation.json').write_text(json.dumps(manifest,indent=2,ensure_ascii=False)+'\n')
 print(manifest['terminal']);return 0 if manifest['terminal']=='WOODRACK_GENERATED_PENDING_INDEPENDENT_RAW'else 2
if __name__=='__main__':raise SystemExit(main())
