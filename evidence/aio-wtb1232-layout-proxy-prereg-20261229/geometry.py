"""WTB-1232 nominal layout-only proxy, exact official envelope, all detail dimensions inferred. mm."""
import math
SKU='WTB-1232';FAMILY='WTB';ASSET='aichi-wtb1232-layout-only-closed-empty-UNADOPTED'
TARGET=(1200,600,650)
SOURCES={'product':'https://www.aichi-display.co.jp/item/wtb-nacyuraruyasaihanbaidai','familyPhoto':'https://www.aichi-display.co.jp/wp-content/uploads/2020/05/WTB-0.jpg','installationFamily':'https://www.aichi-display.co.jp/tomesibussancyokubaizyo','catalogSearched':'https://www.aichi-display.co.jp/digital_book/2024/catalog.pdf','priorScreenGit':'58822acdd461badbfe02d3f7fb5cbbccc19b42a9'}
MATS={'body':((.55,.44,.31),.72,0),'tray':((.63,.53,.40),.72,0),'doors':((.56,.47,.35),.74,0),'metal':((.40,.41,.40),.58,.72),'wheel':((.055,.055,.05),.82,0)}
LODS={'near':24,'mid':12,'far':8}
BASE_GUARD={'sourceNominalWDH':TARGET,'sourceDoorLeafCount':2,'sourceDoorKind':'hinged-pair','sourceCastersPresent':True,'sourceFinish':'uncoated wood','sourceExactDrawing':None,'sourceCasterCountExact':None,'sourceDoorSwing':None,'sourceFullOccupiedOperationalEnvelope':None,'allPartDimensionsEstimated':True,'actualFit':None,'physicalSupport':False,'functionality':False,'nativeAdmission':False,'priceAdmission':False,'pose':'closed-empty-layout-only'}
def bounds(points):return [[min(v[i]for v in points),max(v[i]for v in points)]for i in range(3)]
class Mesh:
 def __init__(self):self.vertices=[];self.tris=[];self.parts=[]
 def prism(self,name,xy,z0,z1,sourceRole=None):
  assert len(xy)>=4 and z0<z1
  st=len(self.vertices);n=len(xy);vs=[(x,y,z)for z in (z0,z1)for x,y in xy]
  fs=[]
  for i in range(1,n-1):fs.extend([(0,i+1,i),(n,n+i,n+i+1)])
  for i in range(n):
   j=(i+1)%n;fs.extend([(i,j,n+j),(i,n+j,n+i)])
  self.vertices.extend(vs);self.tris.extend(tuple(st+k for k in f)for f in fs)
  self.parts.append({'name':name,'boundsMm':bounds(vs),'vertexStart':st,'vertexCount':len(vs),'triangles':len(fs),'sourceRole':sourceRole,'contactNotCertified':True})
 def box(self,name,x0,x1,y0,y1,z0,z1,sourceRole=None):
  self.prism(name,[(x0,y0),(x1,y0),(x1,y1),(x0,y1)],z0,z1,sourceRole)
 def cyl(self,name,x,y,r,z0,z1,n,sourceRole=None):
  self.prism(name,[(x+r*math.cos(2*math.pi*i/n),y+r*math.sin(2*math.pi*i/n))for i in range(n)],z0,z1,sourceRole)
def geometry(lod):
 n=LODS[lod];g={k:Mesh()for k in MATS}
 b,t,d,m,w=[g[k]for k in MATS]
 # Body: simple closed empty cabinet proxy, no interior storage shelves/hinge mechanics.
 b.box('cabinet_base',-573,573,-275,275,65,83,'family cabinet; all part dimensions estimated')
 b.box('cabinet_cap',-573,573,-275,275,550,569.99,'family tray/cabinet')
 b.box('left_side',-573,-555,-275,275,83.01,549.99,'family side')
 b.box('right_side',555,573,-275,275,83.01,549.99,'family side')
 b.box('rear',-554.99,554.99,257,275,83.01,549.99,'rear geometry inferred')
 b.box('front_bottom_rail',-554.99,554.99,-275,-255,83.01,100.99,'family cabinet frame')
 b.box('front_top_rail',-554.99,554.99,-275,-255,530,549.99,'family cabinet frame')
 # Exact nominal outer W/D/H anchors solely upper perimeter. Tray cavity and floor height inferred.
 t.box('front_rim',-600,600,-300,-280,570,650,'family four-sided rim')
 t.box('rear_rim',-600,600,280,300,570,650,'family four-sided rim')
 t.box('left_rim',-600,-580,-279.99,279.99,570,650,'family four-sided rim')
 t.box('right_rim',580,600,-279.99,279.99,570,650,'family four-sided rim')
 count=8 if lod!='far'else 4;gap=1;start=-579.5
 width=(1159-(count-1)*gap)/count
 for i in range(count):
  x=start+i*(width+gap)
  t.box('floor_plank_'+str(i),x,x+width,-279.99,279.99,570,590,'family horizontal board floor; count and gap inferred')
 for name,x0,x1 in [('left',-552,-2),('right',2,552)]:
  z0,z1=101,529.99;side='door_'+name
  if lod=='far':
   d.box(side+'_leaf',x0,x1,-275,-243,z0,z1,'source two hinged leaves; closed only')
  else:
   # Flat backing and separate decorative face parts; no real joinery reconstructed.
   d.box(side+'_backing',x0,x1,-255,-243,z0,z1,'source two hinged leaves; closed only')
   for k,xa,xb in [('left',x0,x0+35),('right',x1-35,x1)]:
    d.box(side+'_stile_'+k,xa,xb,-275,-255.01,z0,z1,'family framed door face')
   for k,za,zb in [('bottom',z0,z0+35),('top',z1-35,z1)]:
    d.box(side+'_rail_'+k,x0+35.01,x1-35.01,-275,-255.01,za,zb,'family framed door face')
   # Family photo vertical board inset. Five inferred boards per leaf, not certified count.
   xa=x0+35.02;xb=x1-35.02;ww=(xb-xa-4*1)/5
   for i in range(5):
    left=xa+i*(ww+1)
    d.box(side+'_inset_'+str(i),left,left+ww,-267,-255.01,z0+35.01,z1-35.01,'family vertical board appearance; proxy')
  x=-20 if name=='left'else 20
  d.box(side+'_handle',x-6,x+6,-290,-275.01,265,358,'family visible handles; geometry inferred')
  if lod!='far':
   x=-545 if name=='left'else 545
   for z in (148,458):m.box(side+'_hinge_symbol_'+str(z),x-4,x+4,-279,-275.01,z,z+25,'family hinge silhouette only')
 # Four representative caster contacts inferred from family photos; no actual number/diameter or swivel certification.
 for x in (-520,520):
  for y in (-230,230):
   name='caster_'+str(x)+'_'+str(y)
   m.box(name+'_fork',x-16,x+16,y-10,y+10,50.01,64.99,'inferred caster fork silhouette')
   st=len(w.vertices)
   w.prism(name+'_wheel',[(y+25*math.cos(2*math.pi*i/n),25+25*math.sin(2*math.pi*i/n))for i in range(n)],x-9,x+9,'source casters; count, diameter, pitch inferred')
   # Circular cross-section in world YZ, cyclic permutation preserves winding.
   w.vertices[st:]=[(p[2],p[0],p[1])for p in w.vertices[st:]]
   w.parts[-1]['boundsMm']=bounds(w.vertices[st:])
 return g
