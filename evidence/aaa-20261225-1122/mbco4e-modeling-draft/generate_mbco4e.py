# Independent static planning representation of standard MBCO-4E (not 4EL).
import bpy,math,json,struct,sys,hashlib
from pathlib import Path
P=Path(sys.argv[sys.argv.index('--')+1]);P.mkdir(parents=True,exist_ok=True)
A='maruzen-mbco4e-fixed805740';REV='0.1.0';L=-402.5;R=367.5;F=-305.;B=340.
X=L+267.;XL=X-185;XR=X+185;Y0=F+18;Y1=Y0+517;Z0=160;Z1=540
m={'assetId':A,'revision':REV,'manufacturer':'マルゼン','model':'MBCO-4E','variant':'standard left hinge, fixed closed illustrative','catalogCaseMm':[770,645,610],'modeledScopeEnvelopeMm':[805,740,610],'modeledFixedReferenceProjectionMm':{'frontHandle':65,'rightUpper':35,'rightLower':25,'rearExhaust':30},'completeInstalledEnvelope':False,'referenceDrawerClearanceMm':{'frontSwing':505,'rearMaintenance':150,'leftMaintenance':200,'rightMaintenance':300},'sourceDrawing':'06916 2017.2 standard p0 (4EL excluded)','referenceWeightKg':88,'referencePriceExTaxJPY':874000,'priceObservedJST':'2026-12-25','sourceUrls':['https://www.maruzen-kitchen.co.jp/product/bakery-machine/bakery-oven/item-bakery_050/','https://www.epoch88.com/wp-content/item_spec/MBCO-4E%28L%29.pdf#page=1','https://www.maruzen-kitchen.co.jp/catalog/pdf/46001.pdf#page=21','https://www.maruzen-kitchen.co.jp/catalog/pdf/46001.pdf#page=26','https://www.maruzen-kitchen.co.jp/maruzen-cms/wp-content/uploads/2025/10/MBCO-4E.jpg'],'feetMm':{'H':50,'pitch':[606,475],'offsets':[82,82,120,50]},'interiorMm':[370,517,380],'rackCount':4,'rackPitchMm':88,'referenceCombination':{'with':'MBKH-4E','catalogMm':[770,645,1560],'sumStandaloneH':1610,'differenceMm':50,'mechanismUnverified':True},'supportSurface':False,'placementMode':'reference-only until own support/host verified','assumptions':['static body and referenced fixed projections only; rear lower 35mm fitting position, flexible shower/hose/cable/installation envelope not modeled','glass one transparent proxy pane; approximate frame size, cavity origin, rail first FL200, handle section, valves/duct diameter, screws omitted','trays not supplied in approval drawing; empty four levels represented by rails','no brand/logo, no active lights/screens; source photo nameplate may be representative. Source drawing dimensions prioritized','no heat/water/gas/electrical, exhaust, hygiene, load, fire, swing or combination certification; no app placement admission'],'budgets':{'near':12000,'mid':3000,'far':500,'draws':4,'bytes':1048576}}
(P/'manifest.json').write_text(json.dumps(m,indent=2,ensure_ascii=False)+'\n')

def build(lod):
 bpy.ops.wm.read_factory_settings(use_empty=True);sc=bpy.context.scene;sc.unit_settings.system='METRIC';root=bpy.data.objects.new(A,None);sc.collection.objects.link(root)
 for k,v in {'assetId':A,'revision':REV,'lod':lod,'supportSurface':False,'ownSupportVerified':False,'completeInstalledEnvelope':False,'closedStatic':True,'standardLeftHinge':True,'manufacturerEndorsement':False,'nominalWidthMm':770,'nominalDepthMm':645,'nominalHeightMm':610,'appearance':'illustrative-unverified','installation':'unverified'}.items():root[k]=v
 def mat(n,c,metal,rough,alpha=1):
  a=bpy.data.materials.new(n);a.use_nodes=True;a.diffuse_color=(*c,alpha);s=a.node_tree.nodes.get('Principled BSDF');s.inputs['Base Color'].default_value=(*c,1);s.inputs['Metallic'].default_value=metal;s.inputs['Roughness'].default_value=rough;s.inputs['Alpha'].default_value=alpha
  if alpha<1:
   a.use_backface_culling=False
   if hasattr(a,'surface_render_method'):a.surface_render_method='BLENDED'
   elif hasattr(a,'blend_method'):a.blend_method='BLEND'
  return a
 mts={'steel':mat('Satin steel exterior and cavity',(.46,.49,.52),.72,.38),'red':mat('Ruby baked finish',(.48,.038,.040),.12,.43),'dark':mat('Charcoal glass mask and controls',(.032,.037,.043),.05,.48),'glass':mat('Illustrative translucent window',(.61,.70,.73),0,.22,.19)};g={k:([],[])for k in mts}
 def poly(k,q):
  v,f=g[k];i=len(v);v.extend(q);f.append(tuple(range(i,i+len(q))))
 def box(k,x0,x1,y0,y1,z0,z1):
  assert x0<x1 and y0<y1 and z0<z1;v=[(x,y,z)for z in(z0,z1)for x,y in((x0,y0),(x1,y0),(x1,y1),(x0,y1))]
  for f in((0,3,2,1),(4,5,6,7),(0,1,5,4),(1,2,6,5),(2,3,7,6),(3,0,4,7)):poly(k,[v[i]for i in f])
 def point(axis,t,u,v):
  return (t,u,v)if axis=='X'else(v,t,u)if axis=='Y'else(u,v,t)
 def prism(k,axis,t0,t1,q0,q1=None):
  q1=q0 if q1 is None else q1;a=[point(axis,t0,*q)for q in q0];b=[point(axis,t1,*q)for q in q1];poly(k,list(reversed(a)));poly(k,b)
  for i in range(len(a)):j=(i+1)%len(a);poly(k,[a[i],a[j],b[j],b[i]])
 def ring(u,v,r,n):return[(u+r*math.cos(2*math.pi*i/n),v+r*math.sin(2*math.pi*i/n))for i in range(n)]
 N={'near':20,'mid':12,'far':6}[lod]
 def cyl(k,axis,t0,t1,u,v,r,r1=None,n=None):
  n=N if n is None else n;prism(k,axis,t0,t1,ring(u,v,r,n),ring(u,v,r if r1 is None else r1,n))
 # Exact casing nominal dimensions, actual empty static cavity. Floor-level reference feet independent of installation.
 box('steel',L,XL,Y0,B,50,610);box('steel',XR,R,Y0,B,50,610)
 box('steel',XL+.05,XR-.05,Y0,B,50,Z0);box('steel',XL+.05,XR-.05,Y0,B,Z1,610)
 box('steel',XL+.10,XR-.10,Y1,B,Z0+.05,Z1-.05)
 for x in(L+82,R-82):
  for y in(F+120,B-50):
   if lod=='far':cyl('steel','Z',0,49.95,x,y,13,21)
   else:
    cyl('steel','Z',0,24,x,y,13,15);cyl('steel','Z',23.95,49.95,x,y,19,21)
 # 4 rack positions with 88mm source pitch, starting FL200 approximate. No loaded trays.
 for z in(200,288,376,464):
  for x0,x1 in[(XL+.2,XL+19),(XR-19,XR-.2)]:
   if lod=='far':poly('steel',[(x0,Y0+32,z),(x1,Y0+32,z),(x1,Y1-10,z),(x0,Y1-10,z)])
   else:box('steel',x0,x1,Y0+32,Y1-10,z-3,z)
 # Rear interior rib pattern rather than invented functioning fan or heating element.
 if lod!='far':
  for i in range(6 if lod=='near'else 4):
   x=XL+28+i*(314/(5 if lod=='near'else 3));box('steel',x-2,x+2,Y1-3,Y1-.2,Z0+24,Z1-24)
 # Closed left hinged door: true centered glass window, mask frame, ruby side strips, metal handle stile.
 u0,u1=L+145,L+391;v0,v1=192,517;dl,dh=58,602
 for x0,x1 in[(L,L+103),(L+415,L+480)]:box('red',x0,x1,F,F+16,dl,dh)
 for x0,x1 in[(L+103.05,u0-.05),(u1+.05,L+414.95)]:box('dark',x0,x1,F,F+16,dl,dh)
 for z0,z1 in[(dl,v0-.05),(v1+.05,dh)]:box('dark',u0,u1,F,F+16,z0,z1)
 poly('glass',[(u0,F+8,v0),(u1,F+8,v0),(u1,F+8,v1),(u0,F+8,v1)])
 box('steel',L+480.05,L+539.95,F,F+16,dl,dh);box('steel',L+540.05,L+601.95,F,F+16,50,610)
 # Narrow contrast stripes are separate thin inset color cards; no coincident planes.
 if lod!='far':
  for x in(L+91,L+95,L+99,L+419,L+423,L+427):poly('dark',[(x,F-.20,dl+2),(x+1.3,F-.20,dl+2),(x+1.3,F-.20,dh-2),(x,F-.20,dh-2)])
 # Black lever, fixed closed. Real rotation/open position not implemented. Max front y=F-65.
 hx=L+516;hz=353
 cyl('dark','Y',F-49,F-.10,hz,hx,21,n=N)
 # Profile in (Z,X), CCW for +Y. Tapered lever shape and small rounded lower cap.
 q=[(225,hx-7),(219,hx),(225,hx+7),(332,hx+15),(350,hx+13),(359,hx),(350,hx-13),(332,hx-15)]
 # q above is clockwise in Z/X; normalize before extrusion.
 if sum(q[i][0]*q[(i+1)%len(q)][1]-q[(i+1)%len(q)][0]*q[i][1]for i in range(len(q)))<0:q=q[::-1]
 prism('dark','Y',F-65,F-47.5,q)
 # Control tower, dark OFF display; simplified white button references, no logos/emission.
 box('red',L+602,L+770,F,F+16,50,610);cx=L+686
 box('dark',cx-43,cx+43,F-1.2,F-.10,356,558)
 for z in(520,480,440,400):
  poly('steel',[(cx-32,F-1.4,z),(cx+10,F-1.4,z),(cx+10,F-1.4,z+9),(cx-32,F-1.4,z+9)])
  if lod!='far':
   for xx in(cx+26,cx-20):cyl('steel','Y',F-2.2,F-1.5,z-7,xx,5,n=8 if lod=='near'else 6)
 # Top/front corner reveals and low drip tray are approximate. No flexible shower/cord/hoses.
 if lod!='far':
  # static hinge pair, left exterior within x bound; black/steel silhouette only
  for z in(85,560):box('steel',L+.2,L+7,F-1,F-.3,z,z+24)
 # Side shower mounting/valve proxy: attested max right 35 upper, 25 lower. Separate protrusions.
 cyl('steel','X',R+.05,R+35,F+59,515,11,n=N);cyl('steel','X',R+.05,R+25,F+48,81,10,n=N)
 # Rear exhaust short annular nonfunctional proxy, exact max 30. Diameter intentionally approximate.
 ux=L+670;vz=566;ro=15;ri=10
 ao=ring(vz,ux,ro,N);ai=ring(vz,ux,ri,N);a=[point('Y',B+.05,*q)for q in ao];b=[point('Y',B+30,*q)for q in ao];c=[point('Y',B+.05,*q)for q in ai];d=[point('Y',B+30,*q)for q in ai]
 for i in range(N):
  j=(i+1)%N;poly('steel',[a[i],a[j],b[j],b[i]]);poly('steel',[c[j],c[i],d[i],d[j]]);poly('steel',[b[i],b[j],d[j],d[i]]);poly('steel',[a[j],a[i],c[i],c[j]])
 for k,(vs,fs)in g.items():
  me=bpy.data.meshes.new(k);me.from_pydata([(x/1000,y/1000,z/1000)for x,y,z in vs],[],fs);me.update();o=bpy.data.objects.new('Batch '+k,me);sc.collection.objects.link(o);o.parent=root;o.data.materials.append(mts[k]);o['assetRole']=k

def measure():
 pts=[];tri=0
 for o in bpy.context.scene.objects:
  if o.type=='MESH':o.data.calc_loop_triangles();tri+=len(o.data.loop_triangles);pts.extend(o.matrix_world@v.co for v in o.data.vertices)
 lo=[min(v[i]for v in pts)*1000 for i in range(3)];hi=[max(v[i]for v in pts)*1000 for i in range(3)];return {'minMm':lo,'maxMm':hi,'envelopeMm':[hi[i]-lo[i]for i in range(3)],'triangles':tri}
results=[]
for lod in('near','mid','far'):
 build(lod);pre=measure();assert max(abs(a-b)for a,b in zip(pre['envelopeMm'],[805,740,610]))<.06,pre;assert pre['triangles']<=m['budgets'][lod],pre
 if lod=='near':bpy.ops.wm.save_as_mainfile(filepath=str((P/(A+'.blend')).resolve()))
 f=P/f'{A}-{lod}.glb';bpy.ops.export_scene.gltf(filepath=str(f.resolve()),export_format='GLB',export_apply=True,export_extras=True);b=f.read_bytes();assert struct.unpack_from('<4sII',b)==(b'glTF',2,len(b));n=struct.unpack_from('<I',b,12)[0];j=json.loads(b[20:20+n]);draw=sum(len(j['meshes'][o['mesh']]['primitives'])for o in j['nodes']if'mesh'in o);assert draw==4 and len(b)<=1048576
 results.append({'lod':lod,'source':pre,'draws':draw,'bytes':len(b),'sha256':hashlib.sha256(b).hexdigest()})
(P/'generation.json').write_text(json.dumps(results,indent=2)+'\n');print(json.dumps(results,indent=2))
