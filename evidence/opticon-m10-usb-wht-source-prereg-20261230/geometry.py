"""Opticon M-10-USB-WHT, upright OFF external reference, mm. Negative Y is reading face."""
import math
SKU='M-10-USB-WHT';FAMILY='M-10';ASSET='opticon-m10-usb-wht-upright-off-reference-UNADOPTED'
TARGET=(76,70,139.5)
SOURCES={'product':'https://www.opto.co.jp/products/on_in_counter_scanner/M-10.html','photo':'https://www.opto.co.jp/dcms_media/image/image_M-10_01a.png','drawingThumbnail':'https://www.opto.co.jp/dcms_media/image/Products_M-10_diag01_thumb.jpg','manufacturerJapaneseManualMirror':'https://www.j-itecs.co.jp/wp/wp-content/uploads/2020/11/3ba8783690ab3036cd9d875d6a1d06b8.pdf#page=122','manualExactSKU':'https://www.j-itecs.co.jp/wp/wp-content/uploads/2020/11/3ba8783690ab3036cd9d875d6a1d06b8.pdf#page=14','manufacturerUSAmanual':'https://files.opticonusa.com/Downloads/m10_specifications_manual.pdf#page=33','manufacturerItalyFamilyPhotos':'https://opticon.it/brandeggiabili/scanner-a-presentazione/m-10'}
MATS={'shell':((.74,.75,.74),.48,0),'stand':((.71,.72,.71),.52,0),'window':((.025,.032,.038),.23,0),'detail':((.065,.068,.066),.62,0),'trigger':((.61,.62,.61),.55,0)}
LODS={'near':4,'mid':2,'far':1}
BASE_GUARD={'sourceNominalWDH':TARGET,'sourceDrawingBodyHeightMm':120,'sourceDrawingBodyDepthMm':41.2,'sourceDrawingBaseWidthMm':72,'sourceTiltForwardDeg':60,'sourceTiltBackwardDeg':15,'sourceCableLengthMm':2100,'sourceCableNotModeled':True,'sourceApertureDimensions':None,'sourcePivotGeometry':None,'allUnspecifiedPartDimensionsEstimated':True,'actualOperatingEnvelope':None,'actualFit':None,'physicalSupport':False,'functionality':False,'nativeAdmission':False,'priceAdmission':False,'pose':'upright-off-detached-cable-static'}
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

def rounded_xy(mesh,name,x0,x1,y0,y1,z0,z1,r,segs,role):
 xy=[]
 for cx,cy,aa in [(x1-r,y1-r,0),(x0+r,y1-r,90),(x0+r,y0+r,180),(x1-r,y0+r,270)]:
  for i in range(segs+1):
   q=math.radians(aa+90*i/segs);xy.append((cx+r*math.cos(q),cy+r*math.sin(q)))
 mesh.prism(name,xy,z0,z1,role)
def rounded_xz(mesh,name,x0,x1,z0,z1,y0,y1,r,segs,role):
 st=len(mesh.vertices)
 rounded_xy(mesh,name,x0,x1,-z1,-z0,y0,y1,r,segs,role)
 mesh.vertices[st:]=[(x,z,-y)for x,y,z in mesh.vertices[st:]]
 mesh.parts[-1]['boundsMm']=bounds(mesh.vertices[st:])
def side_prism(mesh,name,yz,x0,x1,role):
 st=len(mesh.vertices);mesh.prism(name,yz,x0,x1,role)
 mesh.vertices[st:]=[(z,x,y)for x,y,z in mesh.vertices[st:]]
 mesh.parts[-1]['boundsMm']=bounds(mesh.vertices[st:])
def geometry(lod):
 q=LODS[lod];g={k:Mesh()for k in MATS}
 s,b,w,d,t=[g[k]for k in MATS]
 # Drawing base width72, depth70; thickness/corner geometry inferred.
 rounded_xy(b,'desk_base',-36,36,-35,35,0,8.49,4,q,'source base W72, nominal whole D70')
 for x in(-24,24):
  b.box('pivot_support_'+str(x),x-4,x+4,6,15,8.50,19.49,'visible paired support silhouettes; no true pivot mechanism')
 # Body rear side profile: actual max depth41.2 from front -18.6 to rear22.6; section shape inferred.
 side_prism(s,'rear_body',[(-12.6,19.5),(5,19.5),(16,27),(22.6,44),(22.6,112),(18,127),(8,138.49),(-12.6,138.49)],-38,38,'drawing nominal body H120/D41.2, profile inferred')
 rounded_xz(s,'lower_front',-38,38,19.5,89.99,-18.10,-12.61,4,q,'family lower fascia rounded silhouette')
 for side,xa,xb in [('left',-38,-31),('right',31,38)]:
  s.box('window_border_'+side,xa,xb,-18.6,-12.61,90,133.99,'photo upper aperture surround, width inferred')
 s.box('window_top_border',-38,38,-18.6,-12.61,134,139.5,'source nominal head top H139.5')
 # Dark opaque surrogate optical window (not real optics, no illumination).
 w.box('dark_reading_window',-30.99,30.99,-17.80,-17.30,90,133.99,'manual optical reading window position, aperture dimensions inferred')
 # Blank central raised face, no printed logo.
 rounded_xz(s,'blank_face_panel',-31,31,60,88,-18.6,-18.11,2,q,'photo front logo panel region; no logo')
 for i in range(4):
  z=42+2.5*i
  d.box('speaker_slot_symbol_'+str(i),-7,1,-18.6,-18.11,z,z+.9,'photo four grille lines; decorative, not actual drilled vents')
 # Top trigger/indicator separated as source visual symbols, all OFF and no actual switch mechanism.
 for name,xa,xb,ya,yb in [('left',-38,-10,-12.59,8),('right',10,38,-12.59,8),('front',-9.99,9.99,-12.59,-8.01),('rear',-9.99,9.99,4.01,8)]:
  s.box('top_cover_'+name,xa,xb,ya,yb,138.50,139.5,'photo top plate')
 t.box('top_trigger_symbol',-9.99,9.99,-8,4,138.50,139.5,'manual trigger role; dimensions inferred')
 # Side relief references are inboard from max x ±38 and therefore modeled only on outside front surface as subtle recess-like trim.
 # No logos, lenses, live LEDs, cables, screws or functional mount features.
 return g
