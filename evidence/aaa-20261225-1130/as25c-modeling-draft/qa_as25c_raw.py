#!/usr/bin/env python3
# Independent GLB accessor-based QA, no Blender imports; mm after glTF axis conversion.
import json,struct,sys,math,os
root=sys.argv[1] if len(sys.argv)>1 else '/tmp/as25c-next'
def sub(a,b):return tuple(x-y for x,y in zip(a,b))
def dot(a,b):return sum(x*y for x,y in zip(a,b))
def cross(a,b):return (a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])
def hit(a,b,tri):
 d=sub(b,a);p,q,r=tri;e1=sub(q,p);e2=sub(r,p);h=cross(d,e2);det=dot(e1,h)
 if abs(det)<1e-8:return False
 u=dot(sub(a,p),h)/det
 if u < -1e-7 or u > 1.0000001:return False
 tvec=cross(sub(a,p),e1);v=dot(d,tvec)/det
 if v < -1e-7 or u+v > 1.0000001:return False
 t=dot(e2,tvec)/det
 return -1e-7<=t<=1.0000001
def get_file(path):
 data=open(path,'rb').read();magic,ver,total=struct.unpack_from('<4sII',data);assert (magic,ver,total)==(b'glTF',2,len(data))
 pos=12;chunks={}
 while pos<len(data):
  L,typ=struct.unpack_from('<II',data,pos);pos+=8;assert typ not in chunks;chunks[typ]=data[pos:pos+L];pos+=L
 j=json.loads(chunks[0x4E4F534A]);bin=chunks[0x004E4942];assert pos==len(data)
 assert not j.get('images') and not j.get('textures') and not j.get('animations') and all('uri' not in b for b in j['buffers'])
 assert len(j['buffers'])==1 and j['buffers'][0]['byteLength']<=len(bin)
 # All meshes direct identity nodes; verify no duplicate/aliased geometry.
 ids=[]
 for nd in j['nodes']:
  assert 'matrix' not in nd and 'children' not in nd
  assert nd.get('translation',[0,0,0])==[0,0,0]
  assert nd.get('rotation',[0,0,0,1])==[0,0,0,1]
  assert nd.get('scale',[1,1,1])==[1,1,1]
  ids.append(nd['mesh'])
 assert sorted(ids)==list(range(len(j['meshes'])))
 assert sorted(j['scenes'][j.get('scene',0)]['nodes'])==list(range(len(ids)))
 def accessor(i):
  a=j['accessors'][i];v=j['bufferViews'][a['bufferView']]
  assert 'sparse' not in a and v['buffer']==0
  fmt={5121:'B',5123:'H',5125:'I',5126:'f'}[a['componentType']]
  num={'SCALAR':1,'VEC3':3}[a['type']]
  size=struct.calcsize('<'+fmt*num);stride=v.get('byteStride',size);start=v.get('byteOffset',0)+a.get('byteOffset',0)
  assert start+(a['count']-1)*stride+size<=v.get('byteOffset',0)+v['byteLength']<=len(bin)
  return [struct.unpack_from('<'+fmt*num,bin,start+k*stride) for k in range(a['count'])]
 allpts=[];tris=[];mt={};draw=0
 for mesh in j['meshes']:
  for p in mesh['primitives']:
   assert p.get('mode',4)==4;draw+=1
   name=j['materials'][p['material']]['name'];assert name in ('ivory','steel','dark','red','yellow')
   pts=[(x*1000,-z*1000,y*1000) for x,y,z in accessor(p['attributes']['POSITION'])]
   assert all(math.isfinite(x) for point in pts for x in point);allpts.extend(pts);mt.setdefault(name,[]).extend(pts)
   inds=[x[0] for x in accessor(p['indices'])];assert len(inds)%3==0
   for k in range(0,len(inds),3):
    a,b,c=(pts[x] for x in inds[k:k+3]);n=cross(sub(b,a),sub(c,a));assert dot(n,n)>1e-8,('degenerate',name,a,b,c)
    tris.append((a,b,c))
 return len(data),j,allpts,tris,mt,draw
def near(x,y,t=.04):return abs(x-y)<=t
results=[]
for lod,cap,spokes in [('near',12000,40),('mid',3000,22),('far',500,6)]:
 path=os.path.join(root,'AS25C-'+lod+'.glb')
 size,j,pts,tris,mt,draw=get_file(path)
 assert size<=1048576 and len(tris)<=cap and draw<=5 and len(j['materials'])<=5
 mn=[min(p[i] for p in pts) for i in range(3)];mx=[max(p[i] for p in pts) for i in range(3)]
 assert all(near(x,y) for x,y in zip(mn,[-283,-423.5,0])),(lod,mn)
 assert all(near(x,y) for x,y in zip(mx,[283,423.5,1055])),(lod,mx)
 # Exact bowl rim reach and body radius, lower ring and floor of bowl.
 steel=mt['steel'];CY=-183.5
 for x,y in [(240,CY),(-240,CY),(0,CY-240),(0,CY+240)]:
  assert any(near(a,x) and near(b,y) and near(c,720) for a,b,c in steel),(lod,'rim',x,y)
 assert any(near(math.hypot(x,y-CY),223) and 450<z<715 for x,y,z in steel),(lod,'body446')
 assert any(near(z,420) and math.hypot(x,y-CY)>100 for x,y,z in steel),(lod,'bowl-bottom')
 # Open interior static cavity: three radial front vertical segments excluding central hook.
 for x in [-70,0,70]:
  a=(x,CY-120,590);b=(x,CY-120,705)
  assert not any(hit(a,b,t) for t in tris),(lod,'bowl cavity',x)
 # Open gaps and bar presence in front guard, around midway of slanted mesh.
 angle=math.floor(.75*spokes)*2*math.pi/spokes
 def ray(A,r):
  return (r*math.cos(A),CY+r*math.sin(A),751)
 assert any(hit(ray(angle,190),ray(angle,230),t) for t in tris),(lod,'guard spoke')
 gap=angle+math.pi/spokes
 assert not any(hit(ray(gap,190),ray(gap,230),t) for t in tris),(lod,'guard gap')
 for x in [-238,238]:
  for y in [-214,337]:
   assert any(near(z,0) and math.hypot(a-x,b-y)>40 and math.hypot(a-x,b-y)<46 for a,b,z in mt['dark']),(lod,'foot',x,y)
 results.append({'lod':lod,'triangles':len(tris),'bytes':size,'draws':draw,'boundsMM':[mn,mx],'bowlRimDiameterMM':480,'bowlBodyDiameterMM':446,'bowlHeightMM':300,'cavityChecks':3,'spokeAndGapChecks':2,'feetChecks':4})
 print(json.dumps(results[-1],ensure_ascii=False))
open(os.path.join(root,'as25c-raw-qa.json'),'w').write(json.dumps({'status':'pass','results':results,'limitations':'Static geometry only; no guard compliance, mechanism, load, electrical, hygiene, installation or operation certification.'},indent=2))
