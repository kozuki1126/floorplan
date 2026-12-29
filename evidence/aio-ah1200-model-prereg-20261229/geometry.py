"""AH-1200 source nominal exterior with inferred proxy details. mm, -Y operator front."""
import math
SKU='AH-1200';FAMILY='AH';ASSET='aio-ah1200-serving-table-reference-UNADOPTED'
TARGET=(1200,600,800)
SOURCES={'product':'https://www.aio.co.jp/products/prokitchen/','drawing':'https://www.aio.co.jp/wp/images/drawing/pdf/prokitchen/AH.pdf#page=1','familyPhoto':'https://www.aio.co.jp/wp/images/products/prokitchen/pro_kt09.jpg','catalog':'https://www.aio.co.jp/wp/wp-content/uploads/2025/11/AIO-60_vol01.pdf#page=17','priorPreregGit':'2995b84e681da879c01e3117f4f2c61c87b84e7b'}
MATS={'top':((.55,.56,.56),.34,.88),'legs':((.49,.50,.50),.40,.88),'shelf':((.53,.54,.54),.43,.88),'rails':((.46,.47,.47),.48,.88),'adjusters':((.25,.26,.26),.53,.75)}
LODS={'near':24,'mid':12,'far':8}
BASE_GUARD={'sourceExactWDH':TARGET,'sourceTopSheetMm':1,'sourceTopFoldHeightMm':40,'sourcePipeDiameterMm':38,'sourceShelfTopFLMm':200,'sourceShelfDepthMm':540,'sourceShelfSheetMm':1,'sourceShelfFoldHeightMm':32,'sourcePlateWidthCalloutMm':180,'sourceAdjustTravelSpanMm':30,'sourceAdjustEndpoints':None,'proxyLegCentersMm':[-574,574,-270,270],'proxyPlateCount':6,'proxyPlateGapsMm':[1,1,26,1,1],'inferredFootGeometry':True,'inferredSupportRailGeometry':True,'inferredSurfaceFinish':True,'physicalSupport':False,'actualFit':None,'functionality':False,'nativeAdmission':False,'priceAdmission':False,'pose':'nominal-static-empty'}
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
 t,l,s,r,a=[g[k]for k in MATS]
 # Nominal outer and folded sheet dimensions exact; disconnected 0.01mm rendering seams inferred.
 t.box('top_sheet',-600,600,-300,300,799,800,'source 1mm sheet')
 for side,y0,y1 in [('front',-300,-299),('rear',299,300)]:
  t.box('lip_'+side,-600,600,y0,y1,760,798.99,'source folded top height40mm')
 for side,x0,x1 in [('left',-600,-599),('right',599,600)]:
  t.box('lip_'+side,x0,x1,-298.99,298.99,760,798.99,'source folded top height40mm')
 for x in (-574,574):
  for y in(-270,270):
   # Foot overall size and position inferred; not an adjustment range or mechanism.
   a.cyl('foot_'+str(x)+'_'+str(y),x,y,15,0,31.99,4 if lod=='far' else max(8,n//2),'proxy adjustment-foot envelope; source travel30mm separate')
   l.cyl('pipe_'+str(x)+'_'+str(y),x,y,19,32,759.99,n,'source OD38; solid rendering proxy, wall gauge unknown')
 x=-555
 for i in range(6):
  s.box('plate_'+str(i),x,x+180,-270,270,199,200,'source W180 callout and 1mm sheet; six count inferred')
  for side,y0,y1 in [('front',-270,-269),('rear',269,270)]:
   s.box('plate_'+str(i)+'_fold_'+side,x,x+180,y0,y1,168,198.99,'source folded height32; exact count inferred')
  x+=180+([1,1,26,1,1,0][i])
 assert x==555
 for side,y in [('front',-260),('rear',260)]:
  r.box('rail_'+side,-554.99,554.99,y-6,y+6,150,167.99,'inferred support proxy only')
 return g
