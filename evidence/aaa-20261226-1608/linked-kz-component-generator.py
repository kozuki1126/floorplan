"""KZ 61-651-4-1 link-only right anchored incremental component visual proxy. Never standalone."""
import bpy,math,sys,json
from pathlib import Path
ID='storeexpress-61-651-4-1-kz-net-linked-component-only';REV='0.1.0-right-host-reference'
MATS={
 'Black powder-coated frame and stages':([.055,.060,.065,1],.56,.05),
 'Black open net actual gaps':([.045,.049,.053,1],.65,.10),
 'Dark adjustable foot reference':([.023,.025,.029,1],.62,0)
}
META={'assetId':ID,'revision':REV,'maker':'ストア・エキスプレス（店研創意）','model':'61-651-4-1','backlogId':'BL-047','parentBacklogId':'BL-027','sourceProduct':'https://www.store-express.com/shop/g/g61-651-4-1/','sourceDimTable':'https://www.store-express.com/img/goods/D2/61-651-4_d2.jpg','sourcePost':'https://www.store-express.com/img/goods/D1/61-651-4_d1.jpg','sourceFamilyPhoto':'https://www.store-express.com/img/goods/9/61-651-4_main.jpg (W1200 illustration, not exact W900)','sourceLinkWarning':'https://www.store-express.com/img/goods/D10/renketu.jpg','sourceManual':'https://www.store-express.com/pdf/KZKS_assembly-instructions.pdf','sourceDossierBlob':'b678b9f6d0b4599b39ba05db6e62df7d00a8fd57','sourceNominalIncrementWDH':[900,876,1200],'modeledFixedComponentExtentMm':[899.99,876,1200],'modelAnchor':'x0=reference host right nominal outer edge; positive x outward only; local0.01mm visual seam, no actual joint tolerance','requiredHostModel':'61-651-3-1','referenceHostAssetId':'storeexpress-61-651-3-1-black-net-double','referenceHostTranslationMm':[463,0,0],'sourceHostNominalWDH':[926,876,1200],'modelPairArithmeticEnvelopeMm':[1826,876,1200],'actualConnectedEnvelopeMm':None,'actualEngagementDepthMm':None,'actualInstalledEnvelopeMm':None,'sourcePostSectionMm':[26,80],'sourceNetPitchMm':50,'sourceInnerWidthMm':874,'sourceSlitCenterPitchMm':888,'sourceInternalDepthEachMm':423,'sourceStageDepthEachMm':400,'sourcePriceExTaxJPY':20380,'priceObservedJst':'2026-12-26','sourceRequiresHost':True,'standaloneAllowed':False,'normalAssetRegistered':False,'actualJointVerified':False,'actualLoadVerified':False,'actualInstallationVerified':False,'physicalCompatibilityVerified':False,'sourceHeight1650SeparateSku':'61-651-4-4','sourceLinkCountGuideline':5,'scope':'component reference only; no standalone floor placement, no left/mirror/mixed-height compatibility, no actual attachment geometry/claws/slots/loads/structural approval. Host exact source raw separate; no actual physical combination certification. Eight original no-frame gaps (four endcap distinct) not fulfilled.'}
def dot(a,b):return sum(x*y for x,y in zip(a,b))
def cross(a,b):return(a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])
def shell(ts):
 vol=sum(dot(a,cross(b,c))/6 for a,b,c in ts);assert abs(vol)>1e-8
 return ts if vol>0 else [q[::-1]for q in ts]
def quad(a,b,c,d):return[(a,b,c),(a,c,d)]
def box(x0,x1,y0,y1,z0,z1):
 assert x0<x1 and y0<y1 and z0<z1
 p=[(x0,y0,z0),(x1,y0,z0),(x1,y1,z0),(x0,y1,z0),(x0,y0,z1),(x1,y0,z1),(x1,y1,z1),(x0,y1,z1)]
 return [q for ix in [(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]for q in quad(*(p[i]for i in ix))]
def cylinder(axis,lo,hi,c1,c2,r,n):
 assert n>=4 and n%4==0
 other=[i for i in range(3)if i!=axis]
 def point(v,t):p=[0.,0.,0.];p[axis]=v;p[other[0]]=c1+r*math.cos(t);p[other[1]]=c2+r*math.sin(t);return tuple(p)
 a=[point(lo,math.tau*i/n)for i in range(n)];b=[point(hi,math.tau*i/n)for i in range(n)]
 # caps fan to centers, no degenerate triangles, paired edges.
 c=[0.,0.,0.];c[axis]=lo;c[other[0]]=c1;c[other[1]]=c2;d=list(c);d[axis]=hi
 ts=[q for i in range(n)for q in quad(a[i],a[(i+1)%n],b[(i+1)%n],b[i])]
 ts += [(tuple(c),a[(i+1)%n],a[i])for i in range(n)]+[(tuple(d),b[i],b[(i+1)%n])for i in range(n)]
 return shell(ts)
def build(lod):
 g={k:[]for k in MATS};frame,wire,feet=(g[k]for k in MATS);far=lod=='far'
 H=1200
 # Exactly one additional outer upright, source26×80. Shared host upright deliberately absent.
 frame+=box(874,900,-40,40,110,H)
 frame+=box(874,900,-438,438,10.01,109.99)
 for y in(-414,414):
  if far:feet+=box(887-11,887+11,y-11,y+11,0,10)
  else:feet+=cylinder(2,0,10,887,y,11,12 if lod=='near'else 8)
 # Two standard stage plates each D400, stage absolute FL110 and exact section are estimates inherited as consistent visual family, not engineering.
 frame+=box(.20,873.8,-438,-38,92,110)
 frame+=box(.20,873.8,38,438,92,110)
 frame+=box(.50,873.5,-437.5,-432,10.01,91.99)
 frame+=box(.50,873.5,432,437.5,10.01,91.99)
 # Flat rail ends at 0.01 seam; no hidden claw or actual physical contact geometry fabricated.
 frame+=box(.01,873.8,-7,7,110.5,122)
 frame+=box(.01,873.8,-7,7,H-19,H-4)
 # Actual apertures. Near/Mid source pitches50mm, Far deliberately sparse100mm approximate net still clear.
 # Distinct y separation prevents co-planar welded ambiguities, physical wire welding not simulated.
 zs=list(range(125,H-24,50));xs=list(range(12,863,50))
 if far:
  for x in xs[::2]:wire+=box(x-1.8,x+1.8,-3.6,-.01,125,H-25)
  for z in zs[::2]:wire+=box(.5,873.5,.01,3.6,z-1.8,z+1.8)
 else:
  n=8 if lod=='near'else 4
  for x in xs:wire+=cylinder(2,125,H-25,x,-1.82,1.8,n)
  for z in zs:wire+=cylinder(0,.5,873.5,1.82,z,1.8,n)
 return g
def clear():
 bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
 for x in list(bpy.data.meshes):
  if x.users==0:bpy.data.meshes.remove(x)
 for x in list(bpy.data.materials):
  if x.users==0:bpy.data.materials.remove(x)
def export(lod,O):
 clear();g=build(lod);cnt={k:len(v)for k,v in g.items()};assert sum(cnt.values())<={'near':12000,'mid':3000,'far':500}[lod]
 root=bpy.data.objects.new(ID,None);bpy.context.collection.objects.link(root);root['assetId']=ID;root['revision']=REV;root['lod']=lod
 # Mandatory closed admission boundary on the actual binary, not only the sidecar.
 root['placementMode']='host-relative-reference-only';root['standaloneAllowed']=False;root['supportSurface']=False
 root['requiredHostModel']='61-651-3-1';root['requiredHostAssetId']='storeexpress-61-651-3-1-black-net-double';root['anchorX0']='host right nominal outer edge';root['side']='right-reference-only';root['sourceNominalIncrementWmm']=900;root['modeledSeamMm']=.01;root['actualJointVerified']=False;root['physicalCompatibilityVerified']=False;root['normalAssetRegistered']=False
 for role,ts in g.items():
  vv=[];ff=[]
  for q in ts:
   i=len(vv);vv.extend(tuple(x/1000 for x in p)for p in q);ff.append((i,i+1,i+2))
  me=bpy.data.meshes.new(role);me.from_pydata(vv,[],ff);me.update();assert not me.validate(verbose=False)
  ob=bpy.data.objects.new(role,me);bpy.context.collection.objects.link(ob);ob.parent=root
  rgba,rough,metal=MATS[role];ma=bpy.data.materials.new(role);ma.use_nodes=True;ma.diffuse_color=rgba;pr=ma.node_tree.nodes.get('Principled BSDF');pr.inputs['Base Color'].default_value=rgba;pr.inputs['Alpha'].default_value=rgba[3];pr.inputs['Roughness'].default_value=rough;pr.inputs['Metallic'].default_value=metal;ma.use_backface_culling=False
  ob.data.materials.append(ma)
 bpy.context.scene.unit_settings.system='METRIC';bpy.context.scene.unit_settings.scale_length=1
 bpy.ops.object.select_all(action='DESELECT');root.select_set(True);bpy.context.view_layer.objects.active=root
 for ob in root.children:ob.select_set(True)
 if lod=='near':bpy.ops.wm.save_as_mainfile(filepath=str(O/(ID+'.blend')))
 bpy.ops.export_scene.gltf(filepath=str(O/f'{ID}-{lod}.glb'),export_format='GLB',use_selection=True,export_yup=True,export_apply=True,export_extras=True,export_animations=False,export_materials='EXPORT',export_normals=True)
 (O/f'{ID}-{lod}.json').write_text(json.dumps({**META,'lod':lod,'trianglesPlanned':cnt,'visualStatus':'HOLD pending actual independent review'},ensure_ascii=False,indent=2)+'\n');print(lod,cnt,sum(cnt.values()))
if __name__=='__main__':
 O=Path(sys.argv[sys.argv.index('--')+1]).resolve();O.mkdir(parents=True,exist_ok=False)
 for l in ('near','mid','far'):export(l,O)
