# Independent source-based STATIC closed chassis SC60L-3, not occupied maximum.
# Blender -b -t 1 --python-exit-code 1 -P generate_sc60l3.py -- NEW_OUT
import bpy,math,sys,json,hashlib
from pathlib import Path
from math import sin,cos,pi
OUT=Path(sys.argv[sys.argv.index('--')+1]);OUT.mkdir(parents=True,exist_ok=False)
ID='nipponheater-sc60l3-closed-chassis610456622-reference';REV='0.1.0'
SOURCE='b775aaef30c0ff86421d51ca3db944734b3bad43'
MATS={
 'SUS430_exterior_proxy':((.54,.56,.57,1),.72,.40),
 'Clear_wrap_glass_proxy':((.94,.98,1,.045),0,.16),
 'Dark_off_controls_proxy':((.035,.038,.040,1),.08,.52),
 'SUS_tray_shelf_proxy':((.65,.67,.68,1),.70,.36),
 'Rubber_feet_proxy':((.52,.51,.48,1),0,.68),
}
META={'assetId':ID,'revision':REV,'maker':'日本ヒーター機器株式会社','sku':'SC60L-3','sourceDossierGit':SOURCE,'sourceDrawingSha256':'0ecdc4fcc27592fa1951ecc496b9479839cd61d408d2460d360b8770669f6cbc','nominalChassisMm':[610,456,622],'modeledChassisEnvelopeMm':[610,456,622],'actualMaximumFixedEnvelopeMm':None,'closedPose':True,'sourcePriceExTaxJPY':398000,'priceObservedJst':'2026-12-26','sourceShelfEffectiveWidthMm':559,'sourceShelfEffectiveDepthMm':[380,286,286],'sourceEffectiveHeightMm':[156,156,143],'sourceLowerShelfTiltDeg':4,'sourceRubberFeetMaximumExtentMm':[608,400],'sourceRearSlidingDoors':2,'sourceOffLedCount':3,'sourceTrayCount':9,'sourceTrayWxDxH':[175,260,16],'sourceTrayMeshCount':9,'catalogDifferentValues':{'shelfWidth':560,'lowerDepth':378,'feetExtent':[604,395],'upperHeight':144},'modelInference':'absolute tier FL, inferred same 4degree upper/mid slope, panel/curved glass radius and thickness, rear tracks/overlap, feet geometry and center, tray rim and wire diameter, controls/vents; transparent optical proxy only','excluded':['fixed rear tong-holder projection unknown (not part of dimensioned chassis)','removable tongs','fixed cord root projection and flexible cord/plug','open door/working clearance','foods','load/support/physical installation/heat/electric/operation testing'],'actualLoadVerified':False,'actualHeatVerified':False,'actualInstallationVerified':False,'normalAssetRegistered':False,'fulfillsDemand':False}
def sub(a,b):return tuple(x-y for x,y in zip(a,b))
def cross(a,b):return (a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])
def dot(a,b):return sum(x*y for x,y in zip(a,b))
def quad(a,b,c,d):return [(a,b,c),(a,c,d)]
def shell(ts):
 a=ts[0][0];vol=sum(dot(sub(p,a),cross(sub(q,a),sub(r,a)))/6 for p,q,r in ts)
 assert abs(vol)>1e-8
 return ts if vol>0 else [tuple(reversed(t))for t in ts]
def box(x0,x1,y0,y1,z0,z1):
 assert x1>x0 and y1>y0 and z1>z0
 p=[(x0,y0,z0),(x1,y0,z0),(x1,y1,z0),(x0,y1,z0),(x0,y0,z1),(x1,y0,z1),(x1,y1,z1),(x0,y1,z1)]
 return [t for f in [(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]for t in quad(*(p[i]for i in f))]
def path_u(xhalf,front,back,r,seg):
 # Open rear; two quarter-corners along ONE front/side wrap.
 c=xhalf-r;yc=front+r
 p=[(-xhalf,back)]
 p.extend((-c+r*cos(pi+pi/2*i/seg),yc+r*sin(pi+pi/2*i/seg))for i in range(seg+1))
 p.extend((c+r*cos(3*pi/2+pi/2*i/seg),yc+r*sin(3*pi/2+pi/2*i/seg))for i in range(seg+1))
 p.append((xhalf,back));return p
def prism(path,z0,z1):
 a=[(x,y,z0)for x,y in path];b=[(x,y,z1)for x,y in path];n=len(path)
 ts=[(a[0],a[i+1],a[i])for i in range(1,n-1)]+[(b[0],b[i],b[i+1])for i in range(1,n-1)]
 ts += [q for i in range(n)for q in quad(a[i],a[(i+1)%n],b[(i+1)%n],b[i])]
 return shell(ts)
def curved_glass(seg):
 # Separate closed thin shell; lower and upper front different Y, constant rear
 # side termination. Radius/thickness are source-photo inferences, not optical proof.
 def path(z,inner):
  f=-223+(z-60.2)*(75/(593.8-60.2))
  return [(x,y,z)for x,y in path_u(300.5-(5 if inner else 0),f+(5 if inner else 0),118,34-(5 if inner else 0),seg)]
 a=path(60.2,False);b=path(593.8,False);c=path(593.8,True);d=path(60.2,True)
 n=len(a);ts=[q for u,v in zip([a,b,c,d],[b,c,d,a])for i in range(n-1)for q in quad(u[i],u[i+1],v[i+1],v[i])]
 ts+=quad(a[0],b[0],c[0],d[0])+quad(a[-1],d[-1],c[-1],b[-1])
 return shell(ts)
def frame(x0,x1,y0,y1,z0,z1,t):
 def loop(y,a,b,c,d):return [(a,y,c),(b,y,c),(b,y,d),(a,y,d)]
 a=loop(y0,x0,x1,z0,z1);b=loop(y1,x0,x1,z0,z1)
 c=loop(y1,x0+t,x1-t,z0+t,z1-t);d=loop(y0,x0+t,x1-t,z0+t,z1-t)
 return shell([q for u,v in zip([a,b,c,d],[b,c,d,a])for i in range(4)for q in quad(u[i],u[(i+1)%4],v[(i+1)%4],v[i])])
def cyl(xc,yc,r,z0,z1,n):
 a=[(xc+r*cos(2*pi*i/n),yc+r*sin(2*pi*i/n),z0)for i in range(n)]
 b=[(x,y,z1)for x,y,_ in a];ts=[(a[0],a[i+1],a[i])for i in range(1,n-1)]+[(b[0],b[i],b[i+1])for i in range(1,n-1)]
 ts += [q for i in range(n)for q in quad(a[i],a[(i+1)%n],b[(i+1)%n],b[i])]
 return shell(ts)
def tray(x0,x1,y0,y1,z0,far):
 if far:return box(x0,x1,y0,y1,z0,z0+16)
 # Closed rectangular solid thin tray with true open cavity, outside 175×260×16.
 def loop(z,a,b,c,d):return [(a,c,z),(b,c,z),(b,d,z),(a,d,z)]
 a=loop(z0,x0,x1,y0,y1);b=loop(z0+16,x0,x1,y0,y1)
 c=loop(z0+16,x0+1.4,x1-1.4,y0+1.4,y1-1.4);d=loop(z0+1.4,x0+1.4,x1-1.4,y0+1.4,y1-1.4)
 ts=[q for u,v in zip([a,b,c],[b,c,d])for i in range(4)for q in quad(u[i],u[(i+1)%4],v[(i+1)%4],v[i])]
 return shell(ts+quad(*a[::-1])+quad(*d))
def build(lod):
 bpy.ops.wm.read_factory_settings(use_empty=True)
 far=lod=='far';near=lod=='near';seg=8 if near else 4 if not far else 2
 g={k:[]for k in MATS};parts=[]
 S,G,D,T,F=MATS
 def add(name,mat,ts,tilt=None):
  if tilt:
   y,z=tilt;c=cos(pi/45);s=sin(pi/45)
   ts=[tuple((x,y+v*c-h*s,z+v*s+h*c)for x,v,h in t)for t in ts]
  ts=shell(ts);g[mat]+=ts;v=[p for t in ts for p in t]
  parts.append({'role':name,'material':mat,'triangles':len(ts),'boundsMm':[[min(p[i]for p in v),max(p[i]for p in v)]for i in range(3)]})
 # Front/customer -Y; rear staff +Y. Body nominal chassis only.
 add('lower-chassis',S,prism(path_u(305,-228,225.8,36,seg),18.2,60))
 add('upper-canopy',S,prism(path_u(305,-153,228,36,seg),594,622))
 for x0,x1,side in [(-305,-298.6,'left'),(298.6,305,'right')]:
  add('rear-side-panel-'+side,S,box(x0,x1,118.2,228,60.2,593.8))
 add('single-front-side-wrap',G,curved_glass(seg))
 # Closed rear sliding panels on separate inferred glass tracks (no open animation).
 for name,x0,x1,y0,y1 in [('left',-292,8,210,215),('right',-8,292,220,225)]:
  add('rear-frame-'+name,S,frame(x0,x1,y0,y1,64,589,7))
  add('rear-glass-'+name,G,box(x0+7.2,x1-7.2,y0+.4,y1-.4,71.2,581.8))
 # Source four feet outer extents 608 ×400; inferred diameter30/centres.
 for xi,x in enumerate((-289,289)):
  for yi,y in enumerate((-185,185)):
   add(f'foot-{xi}-{yi}',F,box(x-15,x+15,y-15,y+15,0,18)if far else cyl(x,y,15,0,18,12 if near else 8))
 # Rear control OFF proxies remain inside dimensioned chassis; vent details omit Far.
 for name,x0,x1,z0,z1 in [('off-temperature-window',-265,-221,31,48),('off-light-switch',201,219,29,44),('off-heat-switch',223,241,29,44)]:
  add(name,D,box(x0,x1,226,228,z0,z1))
 if not far:
  for i in range(6):
   x=-90+i*27;add('vent-marker-'+str(i),D,box(x,x+17,226,227.7,27,31))
   add('vent-upper-marker-'+str(i),D,box(x,x+17,226,227.7,38,42))
 # Shelves source local effective width559, depths380/286/286. Lower slope4°
 # source, upper/middle same modeled slope inferred; absolute FL inferred.
 # Rear edges aligned at +193 local reference. Plates/LED/trays have .2mm modeling seams.
 angle=pi/45;rear=193;rear_bottom=60.2+380*sin(angle)
 for k,depth in enumerate((380,286,286)):
  y=rear-depth*cos(angle);z=rear_bottom+k*168-depth*sin(angle);pose=(y,z)
  add(f'tier-{k}-plate',T,box(-279.5,279.5,0,depth,0,12),pose)
  if not far:add(f'tier-{k}-stop',S,box(-279,279,.2,3.5,12.2,20),pose)
  # Off LED strips: one below each upper/mid tier and one below canopy.
  if k>0:add(f'off-led-tier-{k}',S,box(-269,269,15,26,-12,-.2),pose)
  tray_y=8
  for j,x in enumerate((-178,0,178)):
   x0=x-87.5;x1=x+87.5;y0=tray_y;y1=y0+260;z0=12.2
   add(f'tier-{k}-tray-{j}',T,tray(x0,x1,y0,y1,z0,far),pose)
   if not far:
    # Separate OFF wire insert: noncrossing rods, upper/lower crossing planes
    # intentionally separated; rect-section representatives, not real load evidence.
    nr=10 if near else 4
    for n in range(nr):
     yy=y0+8+n*(244/(nr-1));add(f'tier-{k}-mesh-{j}-lower-{n}',T,box(x0+4,x1-4,yy-.8,yy+.8,z0+2,z0+3.6),pose)
    nc=5 if near else 2
    for n in range(nc):
     xx=x0+12+n*(151/(nc-1));add(f'tier-{k}-mesh-{j}-upper-{n}',T,box(xx-.8,xx+.8,y0+4,y1-4,z0+3.8,z0+5.4),pose)
 add('off-led-canopy',S,box(-269,269,-107,-96,582,593.8))
 # Every role exported independently, one material batch/draw. No holder, tongs,
 # cord, foods or invented clearance. Source maximum occupied envelope unknown.
 for role,ts in g.items():
  assert ts
  verts=[];idx={};faces=[]
  for tr in ts:
   f=[]
   for p in tr:
    k=tuple(round(x,7)for x in p)
    if k not in idx:idx[k]=len(verts);verts.append(tuple(x*.001 for x in p))
    f.append(idx[k])
   assert len(set(f))==3;faces.append(f)
  m=bpy.data.materials.new(role);m.use_nodes=True;rgba,metal,rough=MATS[role];m.diffuse_color=rgba
  bs=m.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=rgba;bs.inputs['Metallic'].default_value=metal;bs.inputs['Roughness'].default_value=rough;bs.inputs['Alpha'].default_value=rgba[3]
  if role==G:
   m.use_backface_culling=False
   if hasattr(m,'surface_render_method'):m.surface_render_method='BLENDED'
   elif hasattr(m,'blend_method'):m.blend_method='BLEND'
  mesh=bpy.data.meshes.new(role);mesh.from_pydata(verts,[],faces);mesh.update();assert not mesh.validate(verbose=False,clean_customdata=False)
  ob=bpy.data.objects.new(role,mesh);bpy.context.collection.objects.link(ob);ob.data.materials.append(m)
  ob['assetId']=ID;ob['scope']='nominal closed chassis only; actual fixed/accessory/installed envelope unknown'
 bpy.context.scene.unit_settings.system='METRIC';bpy.context.scene['source']=SOURCE
 tc=sum(len(v)for v in g.values());assert tc<={'near':12000,'mid':3000,'far':500}[lod],(lod,tc)
 p=OUT/f'{ID}-{lod}.glb';bpy.ops.wm.save_as_mainfile(filepath=str(OUT/f'{ID}-{lod}.blend'))
 bpy.ops.export_scene.gltf(filepath=str(p),export_format='GLB',export_yup=True,export_apply=True,export_extras=True,export_animations=False)
 r={**META,'lod':lod,'triangles':tc,'draws':len(g),'sha256':hashlib.sha256(p.read_bytes()).hexdigest(),'bytes':p.stat().st_size,'meshInsertRepresentation':'omitted Far; nine true tray cavities Near/Mid with source-photo grid approximation' if far else '9 tray cavities, nine distinct wire proxies; OFF static','parts':parts}
 (OUT/f'{lod}-parts.json').write_text(json.dumps(r,indent=2)+'\n')
 print(json.dumps({k:v for k,v in r.items()if k!='parts'},ensure_ascii=False))
for lod in ('near','mid','far'):build(lod)
