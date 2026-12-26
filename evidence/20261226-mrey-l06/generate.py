"""Independent MREY-L06 static OFF source reference. Geometry from domestic 06787/2024.10 and exact current photo, not copied/scaled CL04/CL06. Blender only on root approval."""
import bpy,math,sys,json
from pathlib import Path
ID='maruzen-mreyl06-fixed-lift1215-reference';REV='0.1.1-budgeted-reference'
MATS={
 'body_sus430_no4_source_proxy':([.47,.49,.51,1],.36,.58),
 'guard_lift_sus304_source_proxy':([.54,.56,.58,1],.30,.65),
 'basket_wire_finish_unknown_proxy':([.45,.47,.49,1],.34,.60),
 'slate_control_panel_proxy':([.28,.34,.38,1],.46,.06),
 'dark_off_controls_proxy':([.055,.064,.073,1],.42,.02),
}
BUDGET={'near':12000,'mid':3000,'far':500}
META={
 'assetId':ID,'revision':REV,'maker':'株式会社マルゼン','model':'MREY-L06','sourceProduct':'https://www.maruzen-kitchen.co.jp/product/warmer-all/boiled-noodle-machine/item-noodle_ddy_010/',
 'sourceDrawing':'https://www.maruzen-kitchen.co.jp/pdf/syouninzu/MREY-L06.pdf','drawingNo':'06787','drawingDate':'2024.10','sourcePhoto':'https://maruzen-kitchen.co.jp/maruzen-cms/wp-content/uploads/2025/10/MREY-L06.jpg','priorityAuditGitBlob':'bcf0533993b2b413dc3e3e662033a5b053cb9dba',
 'nominalBodyWDH':[600,600,800],'modeledFixedReferenceWDH':[600,600,1215],'completeCurrentOccupiedWDH':None,'installedEnvelopeWDH':None,
 'sourceBgUpperMm':950,'sourceLiftBaseFLMm':855,'sourceRaisedLiftAboveBaseMm':360,'sourceDrawnRaisedTopMm':1215,'fixedLiftPose':'drawing: one right-front raised; five low approximate; photo left three high/right three low distinct', 
 'sourceTankWDH':[380,470,230],'sourceUsefulDepthMm':140,'sourceTankLitres':40,'sourceBasketCount':6,'sourceReceiverRodDiameterMm':6,
 'sourceTankOffsetsMm':{'left':110,'right':110,'front':70,'rear':60},'sourceFootHeightMm':150,'sourceFootPitchMm':[340,380],'sourceFootOffsetsMm':{'left':130,'right':130,'front':105,'rear':115},
 'sourceAdjustmentMm':[-5,30],'sourceDoorOpenProjectionMm':430,'sourceSupply':'three-phase AC200V 9.1kW source; 30A hand switch spec (not connection design)','sourceWaterSupply':'15A source only','sourceDrain':'25A source only','sourceWeightKg':85,'sourcePriceExTaxYen':1160000,
 'sourceMaterials':'body SUS430 No.4; drawing lists SUS304 tank/receivers/rings/lift pipes/front and side guards/adjust; guard No.4 printed; PBR uniform proxy only. Basket alloy and wire finish not specified in drawing; do not apply blanket source-grade. OFF no emissive.',
 'modeledInferences':'basket center x±100,y−145,+5,+155; receiver/ring diameters from drawing proportions, low cap FL1055, basket high rim FL1005 and low rim FL855, 170mm empty basket height and taper/ribs, fork/handle/control panels/guard gauges and tube arch inferred; front protrusions included only in nominal proxy. Lower/upper lift position modeling reference only. No cable/plumbing/actual operation. Source supply basket count6, not certified basket wire dimensions/lift loading. Mid fewer wire ribs, simplified cap and single taper feet; Far six simplified basket cues, no actual wire mesh.',
 'notCertified':['actual maximum occupied/maintenance/door swept volumes','gas/electric equipment interchange or capacity','heat/energy/fire/utility/install/structure','actual connection/adjusted envelope/clearances','load, safety, hygiene, operation or texture finish','ordinary placement/asset/quantity/price admission'],
 'scope':'empty baskets, closed cabinet, source static one-high OFF. No gas exhaust stack. No animated or operating state, no actual equipment functionality.',
}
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
def prism_x(x0,x1,yz):
 a=[(x0,y,z)for y,z in yz];b=[(x1,y,z)for y,z in yz]
 ts=[q for i in range(1,len(a)-1)for q in [(a[0],a[i+1],a[i]),(b[0],b[i],b[i+1])]]
 ts += [q for j in range(len(a))for q in quad(a[j],a[(j+1)%len(a)],b[(j+1)%len(a)],b[j])]
 return shell(ts)
def annulus_z(x,y,z0,z1,outer,inner,n):
 def loop(z,r):return [(x+r*math.cos(math.tau*i/n),y+r*math.sin(math.tau*i/n),z)for i in range(n)]
 a,b,c,d=loop(z0,outer),loop(z1,outer),loop(z1,inner),loop(z0,inner)
 return shell([q for u,v in zip([a,b,c,d],[b,c,d,a]) for j in range(n) for q in quad(u[j],u[(j+1)%n],v[(j+1)%n],v[j])])
def perforated_tile(x0,x1,y0,y1,cx,cy,z0,z1,hole,n):
 # Continuous quadrilateral plate panel with one circular opening, generated from radial mesh.
 # Outer loop includes the exact 4 corner directions to avoid diagonal clipping.
 angles=[math.tau*i/n for i in range(n)]
 angles+=[math.atan2(y-cy,x-cx)%math.tau for x in (x0,x1)for y in(y0,y1)]
 angles=sorted(set(round(t,12)for t in angles))
 def ray_outer(t):
  dx,dy=math.cos(t),math.sin(t);hits=[]
  if abs(dx)>1e-10:hits.append(((x1 if dx>0 else x0)-cx)/dx)
  if abs(dy)>1e-10:hits.append(((y1 if dy>0 else y0)-cy)/dy)
  scale=min(hits);assert scale>hole
  x=max(x0,min(x1,cx+scale*dx));y=max(y0,min(y1,cy+scale*dy))
  # Snap exact corner/edge coordinates to document frame (not a manufacturing tolerance).
  for v in (x0,x1):
   if abs(x-v)<1e-8:x=v
  for v in(y0,y1):
   if abs(y-v)<1e-8:y=v
  return x,y
 outer=[ray_outer(t)for t in angles]
 inn=[(cx+hole*math.cos(t),cy+hole*math.sin(t))for t in angles]
 def lift(loop,z):return [(x,y,z)for x,y in loop]
 a,b0,c,d=lift(outer,z0),lift(outer,z1),lift(inn,z1),lift(inn,z0)
 return shell([q for u,v in zip([a,b0,c,d],[b0,c,d,a])for i in range(len(a))for q in quad(u[i],u[(i+1)%len(a)],v[(i+1)%len(a)],v[i])])
def prism_y(y0,y1,xz):
 a=[(x,y0,z)for x,z in xz];b=[(x,y1,z)for x,z in xz]
 ts=[q for i in range(1,len(a)-1)for q in [(a[0],a[i+1],a[i]),(b[0],b[i],b[i+1])]]
 ts += [q for j in range(len(a))for q in quad(a[j],a[(j+1)%len(a)],b[(j+1)%len(a)],b[j])]
 return shell(ts)
def rounded_xz(l,r,b,t,rad,n):
 out=[]
 for cx,cz,start in[(r-rad,b+rad,-90),(r-rad,t-rad,0),(l+rad,t-rad,90),(l+rad,b+rad,180)]:
  for j in range(n+1):
   a=math.radians(start+90*j/n);pt=(cx+rad*math.cos(a),cz+rad*math.sin(a))
   # For width=2r the adjacent arc endpoints coincide; drop exact repeated corner.
   if not out or math.dist(out[-1],pt)>1e-8:out.append(pt)
 if math.dist(out[0],out[-1])<1e-8:out.pop()
 return out

def taper_z(x,y,z0,z1,r0,r1,n):
 def loop(z,r):return [(x+r*math.cos(math.tau*i/n),y+r*math.sin(math.tau*i/n),z)for i in range(n)]
 a,b=loop(z0,r0),loop(z1,r1);c=(x,y,z0);d=(x,y,z1)
 return shell([q for i in range(n)for q in quad(a[i],a[(i+1)%n],b[(i+1)%n],b[i])]+[(c,a[(i+1)%n],a[i])for i in range(n)]+[(d,b[i],b[(i+1)%n])for i in range(n)])
def rod_between(a,b,r,n=4,gap=.015):
 # Solid short centered segment. Inferred non-operating visual wire/pipe;
 # gap eliminates cap coincidence at joints rather than claiming real assembly.
 d=tuple(y-x for x,y in zip(a,b));ln=math.sqrt(dot(d,d));assert ln>2*gap
 axis=tuple(x/ln for x in d);seed=(0,0,1)if abs(axis[2])<.9 else (1,0,0)
 u=cross(axis,seed);u=tuple(x/math.sqrt(dot(u,u))for x in u);v=cross(axis,u)
 a=tuple(x+gap*y for x,y in zip(a,axis));b=tuple(x-gap*y for x,y in zip(b,axis))
 def ring(p):return [tuple(p[k]+r*(u[k]*math.cos(math.tau*i/n)+v[k]*math.sin(math.tau*i/n))for k in range(3))for i in range(n)]
 aa,bb=ring(a),ring(b)
 ts=[q for i in range(n)for q in quad(aa[i],aa[(i+1)%n],bb[(i+1)%n],bb[i])]
 ts += [(a,aa[(i+1)%n],aa[i])for i in range(n)]+[(b,bb[i],bb[(i+1)%n])for i in range(n)]
 return shell(ts)
def basket(x,y,top,lod):
 # Empty basket wire model inferred qualitatively from exact product photo.
 # Six basket geometries not six measured CAD basket assemblies.
 n=16 if lod=='near'else 8
 height=170;bot=top-height
 ts=annulus_z(x,y,top-3,top,66,63,n)+annulus_z(x,y,bot,bot+3,49,46,n)
 if lod=='near':ts+=annulus_z(x,y,bot+height*.45,bot+height*.45+2,57.5,55.5,n)
 spokes=12 if lod=='near'else 2
 for k in range(spokes):
  t=math.tau*k/spokes;dx,dy=math.cos(t),math.sin(t)
  # Thin tapered longitudinal wire cues terminate outside ring cap planes.
  ts+=rod_between((x+48*dx,y+48*dy,bot+3.05),(x+64*dx,y+64*dy,top-3.05),1.2,4)
 # Two offset bottom-cross cues; no mesh capacity/seal/strength inference.
 if lod=='near':
  ts+=rod_between((x-43,y,bot+4),(x+43,y,bot+4),1.2,4)
  ts+=rod_between((x,y-43,bot+7),(x,y+43,bot+7),1.2,4)
 return ts
def build(lod):
 g={k:[]for k in MATS};body,ss,bsk,blue,dark=(g[k]for k in MATS)
 far=lod=='far';near=lod=='near';n=16 if near else 8 if not far else 4
 # Drawing body W/D600, base H800. Source static side lift shoulder FL855;
 # slope profile approximate from exact side drawing, not a second body H.
 yz=[(-295,150),(300,150),(300,855),(-240,855),(-295,800)]
 if far:
  # Simplified full body with sloped front shoulder, retains nominal plan.
  body+=box(-300,300,-295,300,150,800)
  body+=box(-229,229,-297,-295.01,151,775)
  body+=box(-300,-230,-240,300,800.01,855)
  body+=box(230,300,-240,300,800.01,855)
 else:
  body+=prism_x(-300,-230,yz);body+=prism_x(230,300,yz)
  body+=box(-229.99,229.99,-294.99,-281,150,799.99)
  body+=box(-229.99,229.99,285,300,150,799.99)
  body+=box(-229.99,229.99,-280.99,284.99,150,165)
  # Closed cabinet front, no hinges animated and no gas chimney.
  body+=box(-224,224,-296.99,-295.01,151,591)
  body+=box(-224,224,-297,-295.01,605,780)
  ss+=box(-205,205,-299.99,-297.01,588,594)
  dark+=box(-12,12,-299.99,-297.01,734,754)
  # Exact nominal tank offset chain x±190, front70/rear60 (front is -Y).
  # Inferred shell wall and floor; source tank H230 from top FL800.
  ss+=box(-190,-187,-229.98,239.98,570,794.99)
  ss+=box(187,190,-229.98,239.98,570,794.99)
  ss+=box(-186.99,186.99,-230,-227,570,794.99)
  ss+=box(-186.99,186.99,237,240,570,794.99)
  ss+=box(-186.99,186.99,-226.99,236.99,570,573)
  ss+=box(-229.98,229.98,-280.98,-230.01,795,800)
  ss+=box(-229.98,229.98,240.01,284.98,795,800)
  ss+=box(-229.98,-190.01,-230,240,795,800)
  ss+=box(190.01,229.98,-230,240,795,800)
  # Six independently perforated source-referenced tiles. Hole radius and
  # center positions estimated from plan drawing; gaps not manufacturing tolerances.
  for x0,x1,cx in [(-187,-.005,-100),(.005,187,100)]:
   for y0,y1,cy in [(-227,-70.005,-145),(-69.995,79.995,5),(80.005,237,155)]:
    ss+=perforated_tile(x0,x1,y0,y1,cx,cy,795,800,71.01,n)
 # Rear BG H950 source; front/sides stainless guard sheet approx, no load.
 ss+=box(-229,229,290,299.99,855.01,950)
 ss+=box(-229,229,-250,-245.01,800.01,886)
 ss+=box(-229,-225,-244.99,289.99,800.01,890)
 ss+=box(225,229,-244.99,289.99,800.01,890)
 # Four feet, source center pitch/offsets and FL150; section tapered approximate.
 for x in(-170,170):
  for y in(-195,185):
   if far:ss+=box(x-24,x+24,y-24,y+24,0,149.99)
   elif near:ss+=taper_z(x,y,20.01,149.99,16,27,n);ss+=cylinder(2,0,20,x,y,12,n)
   else:ss+=taper_z(x,y,0,149.99,12,27,n)
 # Exact six lift station count and drawing one high right-front; other five low inferred.
 for x in(-260,260):
  for y in(-145,5,155):
   cx=-100 if x<0 else 100;high=x>0 and y==-145;top=1215 if high else 1055;rim=1005 if high else 855;capz=top-36
   if far:
    ss+=box(x-8,x+8,y-8,y+8,855.01,capz-.01);dark+=box(x-11,x+11,y-11,y+11,capz,top)
    # Far: six distinct top basket cues, high basket has sparse lower silhouette.
    if high:
     bsk+=annulus_z(cx,y,rim-3,rim,66,63,4)
     bsk+=cylinder(2,rim-170,rim-167,cx,y,49,4)
     bsk+=rod_between((cx-43,y,rim-166.9),(cx-60,y,rim-3.1),1.6,4)
     ss+=box(cx+66.05,x-8.01,y-4,y+4,rim+4,rim+11)
    else:bsk+=cylinder(2,800.02,rim,cx,y,66,4)
   else:
    ss+=cylinder(2,855.01,capz-.01,x,y,8,n)
    if near:dark+=cylinder(2,capz,top,x,y,11,n)
    else:dark+=box(x-11,x+11,y-11,y+11,capz,top)
    # Approximate ring and bracket. Ring tube diameter6 from approval drawing.
    ss+=annulus_z(cx,y,rim-6.05,rim-.05,72,66.01,n)
    l,h=(x+8.01,cx-72.01)if x<0 else(cx+72.01,x-8.01)
    ss+=box(l,h,y-4,y+4,rim+4,rim+11)
    bsk+=basket(cx,y,rim,lod)
 # Exact source φ9.5 faucet, inferred curve/height. No functional water/pipe system.
 faucet=[(0,260,800.01),(0,260,985),(0,250,1012),(0,232,1025),(0,212,1013),(0,205,990)]
 if far:ss+=rod_between(faucet[0],faucet[1],4.75,4)
 else:
  for a,b in zip(faucet,faucet[1:]):ss+=rod_between(a,b,4.75,8 if near else 4)
  # Visible overflow plug only, no valve movement; position approximately central.
  ss+=cylinder(2,800.02,831,0,-71,9,n)
 # Two source front vertical control strips, six positions total, blank/off.
 for x in(-260,260):
  if far:blue+=box(x-24,x+24,-300,-295.01,380,780)
  else:
   blue+=prism_y(-298,-295.01,rounded_xz(x-24,x+24,380,780,12,3 if near else 1))
   for z in(415,525,635):
    dark+=box(x-15,x+15,-299.99,-298.01,z,z+18)
    if near:
     for dx in(-9,9):ss+=cylinder(1,-299.98,-298.02,x+dx,z+27,5,8)
 # Drawing central panel four indicators, OFF only (source color distinctions
 # described, no invented legends, no emissive or operational status).
 if far:dark+=box(-62,62,-300,-297.01,380,425)
 else:
  dark+=prism_y(-298,-297.01,rounded_xz(-62,62,380,425,12,3 if near else 1))
  for x in(-38,-12,15,39):ss+=cylinder(1,-300,-298.01,x,402,6,8 if near else 4)
 return {k:v for k,v in g.items()if v}
def clear():
 bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
 for x in list(bpy.data.meshes):
  if x.users==0:bpy.data.meshes.remove(x)
 for x in list(bpy.data.materials):
  if x.users==0:bpy.data.materials.remove(x)
def export(lod,O):
 clear();groups=build(lod);cnt={k:len(v)for k,v in groups.items()};assert set(groups)==set(MATS)and sum(cnt.values())<=BUDGET[lod],(lod,cnt,sum(cnt.values()))
 root=bpy.data.objects.new(ID,None);bpy.context.collection.objects.link(root);root['assetId']=ID;root['revision']=REV;root['lod']=lod;root['supportSurface']=False;root['installationVerified']=False;root['staticOff']=True;root['equipmentRegistration']=False
 for role,ts in groups.items():
  v=[];f=[]
  for q in ts:
   k=len(v);v.extend(tuple(a/1000 for a in p)for p in q);f.append((k,k+1,k+2))
  me=bpy.data.meshes.new(role);me.from_pydata(v,[],f);me.update();assert not me.validate(verbose=False)
  ob=bpy.data.objects.new(role,me);bpy.context.collection.objects.link(ob);ob.parent=root
  rgba,rough,metal=MATS[role];ma=bpy.data.materials.new(role);ma.use_nodes=True;ma.diffuse_color=rgba;pr=ma.node_tree.nodes.get('Principled BSDF');pr.inputs['Base Color'].default_value=rgba;pr.inputs['Alpha'].default_value=rgba[3];pr.inputs['Roughness'].default_value=rough;pr.inputs['Metallic'].default_value=metal;ma.use_backface_culling=False
  ob.data.materials.append(ma)
 bpy.context.scene.unit_settings.system='METRIC';bpy.context.scene.unit_settings.scale_length=1
 bpy.ops.object.select_all(action='DESELECT');root.select_set(True);bpy.context.view_layer.objects.active=root
 for ob in root.children:ob.select_set(True)
 if lod=='near':bpy.ops.wm.save_as_mainfile(filepath=str(O/(ID+'.blend')))
 bpy.ops.export_scene.gltf(filepath=str(O/f'{ID}-{lod}.glb'),export_format='GLB',use_selection=True,export_yup=True,export_apply=True,export_extras=True,export_animations=False,export_materials='EXPORT',export_normals=True)
 (O/f'{ID}-{lod}.json').write_text(json.dumps({**META,'lod':lod,'trianglesPlanned':cnt,'visualStatus':'HOLD pending actual review'},ensure_ascii=False,indent=2)+'\n');print(lod,cnt,sum(cnt.values()))
if __name__=='__main__':
 O=Path(sys.argv[sys.argv.index('--')+1]);O.mkdir(parents=True,exist_ok=False)
 for lod in ('near','mid','far'):export(lod,O)
 (O/'manifest.json').write_text(json.dumps(META,ensure_ascii=False,indent=2)+'\n')
