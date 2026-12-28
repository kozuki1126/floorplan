"""Strict RAW source candidate validator, unexecuted. Independent GLB binary geometry only."""
import json, struct, sys, math, collections, hashlib
from pathlib import Path
ROOT=Path(sys.argv[1]);lim={'near':12000,'mid':3000,'far':500}
def parse(p):
    b=p.read_bytes(); assert b[:4]==b'glTF' and struct.unpack_from('<I',b,4)[0]==2
    assert struct.unpack_from('<I',b,8)[0]==len(b);offset=12;chunks={}
    while offset<len(b):
        n,t=struct.unpack_from('<II',b,offset);chunks[t]=b[offset+8:offset+8+n];offset+=8+n
    d=json.loads(chunks[0x4e4f534a]); raw=chunks[0x004e4942]
    def acc(i):
        a=d['accessors'][i];v=d['bufferViews'][a['bufferView']]; assert not a.get('sparse')
        fmt={5126:'f',5125:'I',5123:'H',5121:'B'}[a['componentType']];arity={'SCALAR':1,'VEC3':3}[a['type']];size=struct.calcsize(fmt)*arity;stride=v.get('byteStride',size);off=v.get('byteOffset',0)+a.get('byteOffset',0)
        return [struct.unpack_from('<'+fmt*arity,raw,off+k*stride) for k in range(a['count'])]
    groups=collections.defaultdict(list); draws=0
    for n in d['nodes']:
        if 'mesh' not in n:continue
        e=n.get('extras',{});assert e.get('assetId')=='santa-spf140-d700-h850-unmachined-reference' and e.get('sku')=='SPF-140' and e.get('source_dimensions_mm')==[1400,700,850] and e.get('sheetThicknessMm')==1 and e.get('frontApronMm')==300
        # Export objects authored at origin with no node transform; fail rather than ignore transforms.
        assert not n.get('matrix') and all(abs(x)<1e-8 for x in n.get('translation',[0,0,0])) and n.get('rotation',[0,0,0,1])==[0,0,0,1] and n.get('scale',[1,1,1])==[1,1,1], n
        for q in d['meshes'][n['mesh']]['primitives']:
            assert q.get('mode',4)==4 and 'indices' in q;draws+=1
            vs=acc(q['attributes']['POSITION']);ix=[a[0] for a in acc(q['indices'])];assert len(ix)%3==0
            # glTF Y-up -> authored x,y,z in mm, rigid rotation preserves orientation.
            v=[(a*1000,-c*1000,b*1000) for a,b,c in vs]
            mat=d['materials'][q['material']]['name'];groups[mat].extend(tuple(v[ix[i+j]] for j in range(3)) for i in range(0,len(ix),3))
    return b,groups,draws

def bounds(v):return tuple(min(x[a] for x in v) for a in range(3))+tuple(max(x[a] for x in v) for a in range(3))
def near(a,b,tol=.02):return abs(a-b)<=tol
def components(tris):
    # Weld by 1um; preserve topology and reject degenerate triangles.
    vv={};edges=collections.defaultdict(list);adj=collections.defaultdict(set);keys=[]
    for t,tri in enumerate(tris):
        k=tuple(tuple(round(x*1000) for x in v) for v in tri);assert len(set(k))==3,('degenerate',tri);keys.append(k)
        for p,v in zip(k,tri): vv[p]=v
        for a,b in zip(k,k[1:]+k[:1]):edges[tuple(sorted((a,b)))].append((t,a,b))
    for edge,occ in edges.items():
        assert len(occ)==2,('nonmanifold',edge,len(occ));u,v=occ;assert u[1:]==v[1:][::-1],('orientation',edge);adj[u[0]].add(v[0]);adj[v[0]].add(u[0])
    rest=set(range(len(tris)));out=[]
    while rest:
        seed=min(rest);q=[seed];rest.remove(seed);idx=[]
        while q:
            t=q.pop();idx.append(t)
            for n in adj[t]:
                if n in rest:rest.remove(n);q.append(n)
        a=[v for i in idx for v in tris[i]];B=bounds(a)
        volume=sum((x[0]*(y[1]*z[2]-y[2]*z[1])+x[1]*(y[2]*z[0]-y[0]*z[2])+x[2]*(y[0]*z[1]-y[1]*z[0]))/6 for i in idx for x,y,z in [tris[i]])
        assert volume>0,('nonpositive signed volume',B,volume);out.append({'triangles':len(idx),'bounds_mm':B,'signed_volume_mm3':volume})
    return out

# Independent 3D axis ray, deduplicated along ray so shared triangulation diagonals do not count twice.
def cross(a,b):return(a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])
def dot(a,b):return sum(x*y for x,y in zip(a,b))
def sub(a,b):return tuple(x-y for x,y in zip(a,b))
def rays(tris,o,d):
    hits=[]
    for t in tris:
        a,b,c=t;e1=sub(b,a);e2=sub(c,a);p=cross(d,e2);det=dot(e1,p)
        if abs(det)<1e-9:continue
        tv=sub(o,a);u=dot(tv,p)/det
        if u<-1e-7 or u>1+1e-7:continue
        q=cross(tv,e1);v=dot(d,q)/det
        if v<-1e-7 or u+v>1+1e-7:continue
        h=dot(e2,q)/det
        if h>=0:hits.append(h)
    out=[]
    for h in sorted(hits):
        if not out or abs(h-out[-1])>.0001:out.append(h)
    return out

def poly_area(p):return abs(sum(a[0]*b[1]-a[1]*b[0] for a,b in zip(p,p[1:]+p[:1])))/2 if len(p)>=3 else 0.
def orient(a,b,p):return (b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0])
def intersect_area(a,b):
    # Convex clipping of triangular coplanar faces; boundary contact alone has area0.
    p=list(a);sign=1 if orient(b[0],b[1],b[2])>=0 else -1
    for c,d in zip(b,b[1:]+b[:1]):
        if not p:return 0.
        q=[]
        for u,v in zip(p,p[1:]+p[:1]):
            fu=orient(c,d,u)*sign;fv=orient(c,d,v)*sign;iu=fu>=-1e-8;iv=fv>=-1e-8
            if iu:q.append(u)
            if iu!=iv:
                t=fu/(fu-fv);q.append((u[0]+t*(v[0]-u[0]),u[1]+t*(v[1]-u[1])))
        p=q
    return poly_area(p)
def plane_audit(tris):
    groups=collections.defaultdict(list)
    for ix,t in enumerate(tris):
        for ax in range(3):
            if max(v[ax] for v in t)-min(v[ax] for v in t)>.001:continue
            axes=[j for j in range(3) if j!=ax]; projected=[(v[axes[0]],v[axes[1]]) for v in t]
            if poly_area(projected)<1e-8:continue
            groups[(ax,round(sum(v[ax] for v in t)/3,3))].append((ix,projected))
    max_area=0.;n=0
    for key,L in groups.items():
        for i,(ia,a) in enumerate(L):
            for ib,b in L[i+1:]:
                if any(max(x[ax] for x in a)<=min(x[ax] for x in b)+1e-7 or max(x[ax] for x in b)<=min(x[ax] for x in a)+1e-7 for ax in (0,1)):continue
                area=intersect_area(a,b);max_area=max(area,max_area)
                if area>.05:raise AssertionError(('coplanar overlap',key,ia,ib,area))
                n+=1
    return {'axis_plane_candidate_pairs':n,'max_area_mm2':max_area,'positive_overlap_gt_0p05mm2':0}
def normals(b):
 n=struct.unpack_from('<I',b,12)[0];j=json.loads(b[20:20+n]);bin=b[28+n:]
 def acc(i):
  a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];fmt={5126:'f',5123:'H',5125:'I'}[a['componentType']];k={'VEC3':3,'SCALAR':1}[a['type']]
  size=struct.calcsize('<'+fmt*k);off=v.get('byteOffset',0)+a.get('byteOffset',0);stride=v.get('byteStride',size)
  return [struct.unpack_from('<'+fmt*k,bin,off+q*stride) for q in range(a['count'])]
 mn=1
 for m in j['materials']:assert m.get('alphaMode','OPAQUE')=='OPAQUE'
 assert not j.get('textures') and not j.get('images') and not j.get('animations')
 for mesh in j['meshes']:
  for p in mesh['primitives']:
   v=acc(p['attributes']['POSITION']);N=acc(p['attributes']['NORMAL']);I=[q[0] for q in acc(p['indices'])]
   for i in range(0,len(I),3):
    a,b,c=(v[q] for q in I[i:i+3]);u=cross(sub(b,a),sub(c,a));length=math.sqrt(dot(u,u));assert length>0
    for q in I[i:i+3]:
     cos=dot(u,N[q])/(length*math.sqrt(dot(N[q],N[q])));mn=min(mn,cos);assert cos>.999
 return mn
def all_plane_audit(tris):
 # Canonically orient all triangle planes, including inferred slanted drain lip planes.
 # Project onto best-conditioned 2D plane; boundary contact allowed, positive overlap forbidden.
 groups=collections.defaultdict(list)
 for t in tris:
  n=cross(sub(t[1],t[0]),sub(t[2],t[0]));L=math.sqrt(dot(n,n));assert L>0
  u=tuple(x/L for x in n);ax=max(range(3),key=lambda k:abs(u[k]))
  if u[ax]<0:u=tuple(-x for x in u)
  d=dot(u,t[0]);k=tuple(round(x,6) for x in u)+(round(d,3),)
  keep=[i for i in range(3) if i!=ax];v=[tuple(q[i] for i in keep) for q in t]
  groups[k].append((v,abs(u[ax])))
 m=0;pairs=0
 for g in groups.values():
  for i,(a,s) in enumerate(g):
   for b,_ in g[i+1:]:
    if any(max(q[ax] for q in a)<=min(q[ax] for q in b)+1e-7 or max(q[ax] for q in b)<=min(q[ax] for q in a)+1e-7 for ax in (0,1)):continue
    area=intersect_area(a,b)/s;m=max(m,area);pairs+=1;assert area<.05,(area,a,b)
 return dict(plane_candidate_pairs=pairs,max_area_mm2=m,positive_overlap_gt_0p05mm2=0)
out={}
for lod,maxtri in lim.items():
 p=ROOT/f'spf140-d700-h850-{lod}.glb';raw,g,draws=parse(p)
 assert len(raw)<=1048576 and draws==3 and set(g)=={'body2B430','apron400430','drain430'}
 tris=[t for x in g.values() for t in x];cnt=len(tris);assert cnt=={'near':224,'mid':224,'far':140}[lod]
 b=bounds([v for t in tris for v in t]);assert all(near(a,c) for a,c in zip(b,[-700,-350,0,700,350,850])),(lod,b)
 cc={k:components(t) for k,t in g.items()}
 assert {k:len(v) for k,v in cc.items()}=={'body2B430':4 if lod=='far' else 10,'apron400430':1,'drain430':6 if lod=='far' else 7}
 def hits(o,d,axis):
  return [o[axis]+t*d[axis] for t in rays(tris,o,d)]
 roof=[];front=[];lip=[]
 for x in (-500,0,500):
  for y in (-250,0,250):
   r=hits((x,y,-50),(0,0,1),2);assert len(r)==2 and all(near(a,b) for a,b in zip(r,[849,850])),(lod,x,y,r);roof.append(r)
  for z in (100,300,530):
   r=hits((x,-500,z),(0,1,0),1);assert len(r)==2 and all(near(a,b) for a,b in zip(r,[349,350])),(lod,x,z,r);front.append(r)
  for z in (600,700,820):
   r=hits((x,-500,z),(0,1,0),1);assert len(r)==4 and all(near(a,b) for a,b in zip(r,[-350,-349,349,350])),(lod,x,z,r);lip.append(r)
 side=hits((-750,250,600),(1,0,0),0);assert len(side)==4 and all(near(a,b) for a,b in zip(side,[-700,-699,699,700])),(lod,side)
 # Central roof remains unmachined at nine fixed sample points even at reference connection field.
 field=[]
 for x in (-249,0,249):
  for y in (-124,0,124):
   r=hits((x,y,900),(0,0,-1),2);assert len(r)==2 and all(near(a,b) for a,b in zip(r,[850,849])),(lod,r);field.append(r)
 # Side outer source/envelope corners + lower horizontal300. Diagonal is explicitly estimated based on diagram.
 P=[v for tri in g['body2B430'] for v in tri]
 for x in (-700,700):
  for y,z in [(50,0),(350,0),(350,848.8),(-350,848.8),(-350,550)]:
   assert any(all(near(a,b) for a,b in zip(v,(x,y,z))) for v in P),(lod,x,y,z)
 apron=cc['apron400430'][0]['bounds_mm'];assert near(apron[2],550) and near(apron[5],848.8) and near(apron[4]-apron[1],1)
 nrm=normals(raw);area=all_plane_audit(tris)
 out[lod]=dict(sha256=hashlib.sha256(raw).hexdigest(),bytes=len(raw),triangles=cnt,draws=draws,bounds_mm=b,roof_open_lower_and_uncut_9_rays=roof,front_open_lower_9_rays=front,front_upper_and_rear_9_rays=lip,side_thickness_raw_rays=side,roof_field_9_rays=field,front_skin_z_mm=[550,848.8],nominal_apron_inclusive300=True,rear_lower_side_span300=True,normal_min=nrm,plane_overlap=area,components=cc)
print(json.dumps(dict(status='PASS_RAW_REFERENCE_GEOMETRY_ONLY',sourceWDH=[1400,700,850],source_sheet_mm=1,source_apron_mm=300,diagram_inferred_side_profile=True,local_Z0_not_mount_or_floor=True,roof_unmachined=True,lower_front_open=True,duct_heat_fire_installation_certified=False,lods=out),indent=2))
