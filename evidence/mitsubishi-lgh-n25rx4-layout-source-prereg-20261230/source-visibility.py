"""Analytic orthographic source face ownership checks, not actual render."""
from geometry import geometry
from verify import sub,cross,dot
import math,json
C=(1500,2200,1250);T=(0,0,144.5)
F=sub(T,C);z=math.sqrt(dot(F,F));F=tuple(x/z for x in F)
g=geometry('near')
tri=[(role,tuple(m.vertices[i]for i in f))for role,m in g.items()for f in m.tris]
def first(p):
 o=tuple(a-1000*b for a,b in zip(p,F));hits=[]
 for name,(a,b,c)in tri:
  e1=sub(b,a);e2=sub(c,a);v=cross(F,e2);det=dot(e1,v)
  if abs(det)<1e-9:continue
  u=dot(sub(o,a),v)/det;q=cross(sub(o,a),e1);w=dot(F,q)/det;t=dot(e2,q)/det
  if min(u,w)>=-1e-7 and u+w<=1+1e-7 and t>=0:hits.append((t,name))
 assert hits
 return min(hits)
checks=[]
for name,p,role in [('RA_tip_ring',(454,-300.75+75,174),'port'),('SA_tip_ring',(454,229.25+75,174),'port'),('service_cover',(-120,343,120),'cover'),('control_box',(250,446.75,100),'case'),('body_top',(0,0,289),'case'),('south_hanger',(375,362,289),'bracket')]:
 t,r=first(p);assert r==role and abs(t-1000)<.001,(name,p,role,t,r)
 checks.append({'name':name,'sourceLocalMm':p,'firstRole':r,'distanceToAnchorMm':t-1000})
print(json.dumps({'status':'PASS_SOURCE_ANALYTIC_VISIBILITY_ONLY','checks':checks,'actualBlender':False,'functionalAirflow':False,'actualDatumVerified':False},indent=2))
