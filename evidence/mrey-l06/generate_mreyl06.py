import bpy,sys,math,json,hashlib,struct,bmesh
from pathlib import Path
base=Path(__file__).parent;out=base/'output';out.mkdir(exist_ok=False)
pid='maruzen-mreyl06-drawn-lift1215'
# Exact source dimensions are separate from estimated visual positions.
source={'approvalDrawing':'06787 2024.10','sourceDossierBlob':'468c3385d3fe5ec782be434e39901131040a512b',
'nominalBodyMm':[600,600,800],'catalogBackHeightMm':150,'backTopReferenceMm':950,'drawnLiftBaseMm':855,'drawnLiftRiseMm':360,
'drawnRaisedReferenceTopMm':1215,'sourceDoorSwingFrontMm':430,'sourceTankMm':[380,470,230],'liquidDepthMm':140,
'legPitchMm':[340,380],'legHeightMm':150,'supplyTubeDiameterMm':9.5,'ringTubeDiameterMm':6,
'photoPose':'3 high / 3 low with baskets; NOT model pose','sourcePriceJPYTaxExclusive':1160000,
'manufacturerProduct':'https://www.maruzen-kitchen.co.jp/product/warmer-all/boiled-noodle-machine/item-noodle_ddy_010/',
'approvalDrawingUrl':'https://www.maruzen-kitchen.co.jp/pdf/syouninzu/MREY-L06.pdf',
'productPhoto':'https://www.maruzen-kitchen.co.jp/maruzen-cms/wp-content/uploads/2025/10/MREY-L06.jpg'}
estimates={'shutterCoverTopMm':855,'shutterDiscTopMm':856.5,'shutterRadiusMm':66,'ringRadiusMm':72,
'shutterCentersXmm':[-100,100],'shutterCentersYmm':[-150,0,150],'liftCentersXmm':[-265,265],
'lowCapTopMm':1055,'lowRingTopMm':867,'highRingTopMm':936,'highPosition':'front-right',
'frontGuardTopMm':880,'sideGuardTopMm':880,'supplyTubeBendTopMm':1038,
'notes':'All unmarked sheet thickness, cap and arm profiles, color, control locations, foot taper, ring diameter and centers, pipe bend and shutter plane are pictorial estimates. No operation, utility, support/load, installation or true maximum assurance.'}
m={'assetId':pid,'revision':'0.1.0','source':source,'estimates':estimates,'status':'GEOMETRY_CANDIDATE_NOT_REGISTERED','drawnReferenceEnvelopeMm':[600,600,1215],'scope':'Dry empty, six closed shutter discs, one-high fixed reference, five low approximations, no baskets, door closed. Flexible accessories excluded. Source nominal and pictured raised reference separate; rigid accessory maxima unverified.'}

class B:
 def __init__(self,mat):self.mat=mat;self.v=[];self.f=[]
 def poly(self,q):
  i=len(self.v);self.v.extend(tuple(x/1000 for x in p)for p in q);self.f.append(tuple(range(i,i+len(q))))
 def box(self,x0,x1,y0,y1,z0,z1):
  v=[(x,y,z)for z in(z0,z1)for x,y in((x0,y0),(x1,y0),(x1,y1),(x0,y1))]
  for f in [(0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)]:self.poly([v[i]for i in f])
 def xext(self,x0,x1,yz):
  self.poly([(x0,y,z)for y,z in reversed(yz)]);self.poly([(x1,y,z)for y,z in yz])
  for i in range(len(yz)):
   j=(i+1)%len(yz);y,z=yz[i];yy,zz=yz[j];self.poly([(x0,y,z),(x0,yy,zz),(x1,yy,zz),(x1,y,z)])
 def cyl(self,x,y,z0,z1,r,n,flat=False):
  a=[(x+r*math.cos(2*math.pi*i/n),y+r*math.sin(2*math.pi*i/n),z0)for i in range(n)]
  b=[(u,v,z1)for u,v,_ in a]
  if not flat:self.poly(list(reversed(a)))
  self.poly(b)
  if not flat:
   for i in range(n):
    j=(i+1)%n;self.poly([a[i],a[j],b[j],b[i]])
 def ring(self,x,y,z,r,n,flat=False):
  r0=r-6
  for i in range(n):
   a,b=2*math.pi*i/n,2*math.pi*(i+1)/n
   o=(x+r*math.cos(a),y+r*math.sin(a),z);oo=(x+r*math.cos(b),y+r*math.sin(b),z);ii=(x+r0*math.cos(b),y+r0*math.sin(b),z);j=(x+r0*math.cos(a),y+r0*math.sin(a),z)
   self.poly([o,oo,ii,j])
   if not flat:
    lo=lambda p:(p[0],p[1],p[2]-4)
    self.poly([lo(o),lo(j),lo(ii),lo(oo)]);self.poly([lo(o),lo(oo),oo,o]);self.poly([lo(j),j,ii,lo(ii)])
 def front_quad(self,x0,x1,y,z0,z1):self.poly([(x0,y,z0),(x1,y,z0),(x1,y,z1),(x0,y,z1)])
 def emit(self,root):
  me=bpy.data.meshes.new(self.mat.name);me.from_pydata(self.v,[],self.f);me.update()
  # Nonwelded distinct closed shells and isolated quads keep authored front normals.
  b=bmesh.new();b.from_mesh(me);bmesh.ops.triangulate(b,faces=list(b.faces));b.to_mesh(me);b.free()
  o=bpy.data.objects.new('Batch '+self.mat.name,me);bpy.context.scene.collection.objects.link(o);o.parent=root;o.data.materials.append(self.mat)
def mat(n,c,metal,rough):
 a=bpy.data.materials.new(n);a.use_nodes=True;a.diffuse_color=(*c,1);p=a.node_tree.nodes.get('Principled BSDF');p.inputs['Base Color'].default_value=(*c,1);p.inputs['Metallic'].default_value=metal;p.inputs['Roughness'].default_value=rough;return B(a)

def supply_tube(batch,n):
 # Swept tube in front/rear and height plane; diameter9.5 exact, bend path estimated.
 path=[(0,257,855.3),(0,257,1018),(0,252,1029),(0,240,1033.25),(0,225,1029),(0,222,1007)]
 rings=[]
 for i,(x,y,z) in enumerate(path):
  u=path[max(0,i-1)];v=path[min(len(path)-1,i+1)]
  dy,dz=v[1]-u[1],v[2]-u[2];L=math.hypot(dy,dz)
  rings.append([(x+4.75*math.cos(2*math.pi*k/n),y+4.75*math.sin(2*math.pi*k/n)*dz/L,z-4.75*math.sin(2*math.pi*k/n)*dy/L)for k in range(n)])
 # Ring orientation chosen for outward caps and sides.
 # Verify straight shaft normals independently from raw triangles.
 batch.poly(list(reversed(rings[0])));batch.poly(rings[-1])
 for a,b in zip(rings,rings[1:]):
  for i in range(n):
   j=(i+1)%n;batch.poly([a[i],a[j],b[j],b[i]])
def build(lod):
 bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene;sc.unit_settings.system='METRIC'
 root=bpy.data.objects.new(pid,None);sc.collection.objects.link(root)
 for k,v in {'assetId':pid,'revision':'0.1.0','lod':lod,'nominalBodyMm':[600,600,800],'drawnRaisedReferenceEnvelopeMm':[600,600,1215],'sourceBackTopMm':950,'sourceLiftBaseMm':855,'sourceLiftRiseMm':360,'sourceDoorSwingMm':430,'shutterCount':6,'liftCount':6,'highLiftCount':1,'basketCount':0,'closedDry':True,'registered':False,'supportVerified':False,'operationVerified':False,'installationVerified':False}.items():root[k]=v
 steel=mat('Satin stainless cabinet guards',(.43,.46,.48),.68,.39)
 trim=mat('Bright stainless shutters lifts feet',(.57,.60,.62),.71,.32)
 dark=mat('Dark inactive trim and lift caps',(.035,.043,.050),.08,.56)
 panel=mat('Muted grey blue inactive panels',(.12,.18,.22),.08,.54)
 # Front shoulder exact800; upper lift base855. Central shutter plate height estimated855.
 steel.box(-224.7,224.7,-293,299.8,150,797.8)
 profile=[(-299.6,150),(300,150),(300,855),(-245,855),(-299.6,800)]
 for x0,x1 in [(-300,-225.2),(225.2,300)]:steel.xext(x0,x1,profile)
 for x0,x1 in [(-300,-298),(298,300)]:steel.box(x0,x1,-300,-299.8,150.1,799.9)
 if lod=='far':
  steel.front_quad(-224.5,224.5,-298.9,150.2,592)
  steel.front_quad(-224.5,224.5,-298.8,592.3,797.6)
 else:
  steel.box(-224.5,224.5,-298.9,-293.2,150.2,592)
  steel.box(-224.5,224.5,-298.8,-293.2,592.3,797.6)
 # Lipped upper central collar; tank effective W380 D470 source, cover closed.
 steel.box(-224.7,224.7,-298.7,299.6,798,854.8)
 trim.poly([(-190,-230,855),(190,-230,855),(190,240,855),(-190,240,855)])
 # Guards as drawn, side/front elevations estimated; rear top950 sourced.
 if lod=='far':
  steel.front_quad(-224.6,224.6,-299,855.2,880)
  steel.poly([(-224.6,299.9,950),(224.6,299.9,950),(224.6,299.9,855.2),(-224.6,299.9,855.2)])
  steel.poly([(-224.6,295,950),(224.6,295,950),(224.6,299.9,950),(-224.6,299.9,950)])
  for x in [-223.8,223.8]:
   q=[(x,-289,855.3),(x,289,855.3),(x,289,880),(x,-289,880)]
   steel.poly(q if x>0 else q[::-1])
 else:
  steel.box(-224.6,224.6,-299,-295,855.2,880)
  steel.box(-224.6,224.6,295,299.9,855.2,950)
  for x in [-223.8,223.8]:steel.box(x-1.8,x+1.8,-289,289,855.3,880)
 # Static shutters and lift rings/shaft mechanisms, not animation.
 n={'near':24,'mid':12,'far':8}[lod]
 for x in [-100,100]:
  for y in [-150,0,150]:
   trim.cyl(x,y,855.2,856.5,66,n,flat=lod=='far')
   dark.poly([(x-65,y-.6,856.7),(x+65,y-.6,856.7),(x+65,y+.6,856.7),(x-65,y+.6,856.7)])
   high=(x>0 and y==-150);cx=265 if x>0 else -265
   cap=1215 if high else 1055;ringZ=936 if high else 867
   trim.ring(x,y,ringZ,72,n,flat=lod=='far')
   rx=x+(72 if x>0 else -72);postZ=1090 if high else 910
   if lod=='far':
    trim.box(cx-9,cx+9,y-9,y+9,855.2,cap-50.2)
    dark.box(cx-13,cx+13,y-13,y+13,cap-50,cap)
   else:
    trim.cyl(cx,y,855.2,cap-50.2,10,n)
    dark.cyl(cx,y,cap-50,cap,13,n)
   q=[(cx,y-9,postZ),(rx,y-9,ringZ-4.3),(rx,y+9,ringZ-4.3),(cx,y+9,postZ)]
   if cx>rx:q.reverse()
   trim.poly(q)
   if lod!='far':
    qb=[(a,b,c-4)for a,b,c in q];trim.poly(list(reversed(qb)))
    for i in range(4):
     j=(i+1)%4;trim.poly([qb[i],qb[j],q[j],q[i]])
 # Inactive side controls and central four markers; no copy/operation of actual labels.
 for x in [-263,263]:
  panel.front_quad(x-22,x+22,-299.75,365,783)
  if lod!='far':
   for z in [752,724,696,620,550,480,410]:dark.front_quad(x-9,x+9,-299.83,z-6,z+6)
 dark.front_quad(-78,78,-299.05,350,405)
 if lod!='far':
  for x in [-56,-20,20,56]:trim.front_quad(x-7,x+7,-299.12,371,383)
  trim.front_quad(-160,160,-299.19,575,584)
  dark.front_quad(154,170,-299.03,660,676)
 # Supply pipe exact tube diameter; path is approximate, no connection geometry.
 supply_tube(trim,{'near':12,'mid':8,'far':4}[lod])
 # Four foot centers from dimensioned pitches, front offset105/rear115.
 for x in [-170,170]:
  for y in [-195,185]:
   if lod=='far':trim.box(x-15,x+15,y-15,y+15,0,149.8)
   else:
    trim.cyl(x,y,25.2,149.8,15,n)
    dark.cyl(x,y,0,25,10,n)
 for b in [steel,trim,dark,panel]:b.emit(root)
res=[]
for lod in ['near','mid','far']:
 build(lod);f=out/f'{pid}-{lod}.glb'
 if lod=='near':bpy.ops.wm.save_as_mainfile(filepath=str(out/f'{pid}.blend'))
 bpy.ops.export_scene.gltf(filepath=str(f),export_format='GLB',export_apply=True,export_extras=True)
 b=f.read_bytes();n=struct.unpack_from('<I',b,12)[0];j=json.loads(b[20:20+n]);tri=sum(j['accessors'][p['indices']]['count']//3 for mesh in j['meshes']for p in mesh['primitives']);draw=sum(len(mesh['primitives'])for mesh in j['meshes'])
 r={'lod':lod,'sha256':hashlib.sha256(b).hexdigest(),'bytes':len(b),'triangles':tri,'draws':draw,'materials':len(j['materials'])};print(json.dumps(r));assert tri<={'near':12000,'mid':3000,'far':500}[lod]and draw<=5 and len(b)<=1048576;res.append(r)
m['actualGeneration']=res;m['blenderVersion']=bpy.app.version_string
(out/'actual-source-manifest.json').write_text(json.dumps(m,ensure_ascii=False,indent=2))
