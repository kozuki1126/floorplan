"""LGH-N25RX4 nominal layout-only detached closed reference. Not duct system/installation."""
import math
FAMILY='LGH-N25RX4'; ASSET='mitsubishi-lgh-n25rx4-closed-layout-reference-UNADOPTED'; SKU='LGH-N25RX4'
TARGET=(908,893.5,289)
SOURCES={'product':'https://www.mitsubishielectric.co.jp/ldg/wink/ssl/displayProduct.do?pid=324472','table':'https://www.mitsubishielectric.co.jp/ldg/wink/sp/displayProductSpec.do?ccd=2020171025&pid=324472','drawing':'https://dl.mitsubishielectric.co.jp/dl/ldg/wink/ssl/wink_doc/m_contents/wink/FAN_SN/lgh-n25rx4_1_sn.pdf#page=2','photo':'https://dl.mitsubishielectric.co.jp/dl/ldg/wink/ssl/wink_doc/m_contents/wink/N_PHOTO/lgh-n25rx4_pho.jpg','manual':'https://dl.mitsubishielectric.co.jp/dl/ldg/wink/ssl/wink_doc/m_contents/wink/FAN_IM/2412875h28602_im.pdf'}
MATS={'case':((.49,.54,.55),.42,.72),'cover':((.13,.14,.15),.65,.30),'port':((.53,.56,.57),.36,.76),'bracket':((.38,.42,.43),.45,.72),'detail':((.19,.21,.21),.58,.45)}
LODS={'near':24,'mid':16,'far':8}
BASE_GUARD={'sourceNominalWDH':TARGET,'sourceBodyPlanMm':[780,735],'sourcePortAxialLengthMm':64,'sourcePortOuterDiaMm':160,'sourcePortInnerDiaMm':142,'sourcePortPlanPitchMm':530,'sourceHangerCount':4,'sourceHangerSlotMm':[13,20],'sourceMaintenanceSpaceMm':600,'sourceMaintenanceHatchAlternativeMm':[450,600],'nominalEnvelopeDatumUnresolved':True,'proxyDAllocationMm':{'body':735,'controlSide':115,'oppositeEdge':43.5},'portVerticalDatumInferredMm':174,'portPlanCenterOffsetInferredMm':102.5,'bodyHeightProxyMm':289,'sourceAxisLabels':{'negativeX_negativeY':'EA','negativeX_positiveY':'OA','positiveX_negativeY':'RA','positiveX_positiveY':'SA'},'portsNotConnected':True,'functionalAirflow':False,'actualPlacement':None,'actualFit':None,'physicalSupport':False,'nativeAdmission':False,'priceAdmission':False,'pose':'closed-detached-horizontally-oriented-layout-reference'}
def bounds(v):return [[min(p[i]for p in v),max(p[i]for p in v)]for i in range(3)]
class Mesh:
 def __init__(self):self.vertices=[];self.tris=[];self.parts=[]
 def add(self,name,v,f,scope):
  st=len(self.vertices);self.vertices+=v;self.tris += [tuple(st+i for i in q)for q in f]
  self.parts.append({'name':name,'boundsMm':bounds(v),'vertexStart':st,'vertexCount':len(v),'triangles':len(f),'sourceScope':scope})
 def box(self,name,x0,x1,y0,y1,z0,z1,scope):
  v=[(x,y,z)for z in(z0,z1)for y in(y0,y1)for x in(x0,x1)]
  f=[(0,2,3),(0,3,1),(4,5,7),(4,7,6),(0,1,5),(0,5,4),(2,6,7),(2,7,3),(0,4,6),(0,6,2),(1,3,7),(1,7,5)]
  self.add(name,v,f,scope)
 def tube(self,name,x0,x1,y,z,n):
  # right-handed axis X, yz winding ccw. Four layers: outer-left/outer-right, inner-left/inner-right.
  v=[(x,y+r*math.cos(2*math.pi*i/n),z+r*math.sin(2*math.pi*i/n))for x,r in[(x0,80),(x1,80),(x0,71),(x1,71)]for i in range(n)]
  f=[]
  for i in range(n):
   j=(i+1)%n
   f += [(i,j,n+j),(i,n+j,n+i),(2*n+i,3*n+j,2*n+j),(2*n+i,3*n+i,3*n+j),(i,2*n+j,j),(i,2*n+i,2*n+j),(n+i,n+j,3*n+j),(n+i,3*n+j,3*n+i)]
  self.add(name,v,f,'drawing diameters 142/160 and axial protrusion 64; cylindrical annulus/reference only, actual transition and bore geometry unknown')
def geometry(lod):
 n=LODS[lod];g={k:Mesh()for k in MATS};c,v,p,b,d=[g[k]for k in MATS]
 # Plan drawing body W780/D735. Proxy D datum intentionally allocates table total around body.
 c.box('main_shell',-390,390,-403.25,331.75,0,289,'source plan W780 D735; height proxy and nominal datum unresolved')
 # Cover and control attached outside body with .01 nominal mesh gap; physical contact not certified.
 v.box('service_cover',-375,80,331.76,343,4,285,'visual service cover surface, size/finish inferred')
 c.box('control_box',180,355,331.76,446.75,15,259,'drawing control box on maintenance side; 115 projection interpreted, exact extent/datum not independently confirmed')
 # Four tube annuli, source drawing labels and pitch; tip-to-shell geometry nonfunctional.
 for side,x0,x1,pairs in [('left',-454,-390.01,[('EA',-300.75),('OA',229.25)]),('right',390.01,454,[('RA',-300.75),('SA',229.25)])]:
  for tag,y in pairs:p.tube('port_'+tag,x0,x1,y,174,n)
 # Four simple hanger proxies; source slot size recorded separately; actual bracket profile/holes unresolved.
 for sx,x in [('left',-385),('right',365)]:
  b.box('hanger_'+sx+'_north',x,x+20,-446.75,-403.26,240,289,'drawing 4 hanger locations, width/thickness/height and proxy total D datum inferred; no mounting holes')
  b.box('hanger_'+sx+'_south',x,x+20,343.01,365,240,289,'drawing hanger pair, physical slot size not geometrically reproduced')
 # Abstract dark panel/screws/label-free control surface, not actual markings/electrical.
 for i in range(3):d.box('control_blank_detail_'+str(i),195+i*43,218+i*43,431,446.74,259.01,261,'blank detail proxy, no actual electrical connection')
 return g
