"""Exact isolated front-shell related-union planner v2 from actual public legacy GLB proof.
NO ordinary runtime changes, no geometry admission, no GLB write. t120 only; t300 strict HOLD.
The 40 front shell/baseboard rows are explicitly related topology scope; old outside raw strict gate remains HOLD.
"""
import argparse,hashlib,json,struct,collections,itertools,math
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument('--actual',type=Path,required=True);p.add_argument('--audit',type=Path,required=True);p.add_argument('--out',type=Path,required=True);a=p.parse_args()
H=lambda b:hashlib.sha256(b).hexdigest()
assert H(a.audit.read_bytes())=='b4153f2d8ecdf36bfb40d37235bd3a5ede15603b075cb076491bc911a21c12c8'
audit=json.loads(a.audit.read_bytes());assert audit['status']=='PASS_PUBLIC_ORDINARY_LEGACY_RAW_SOURCE_ROLE_PROOF_ONLY' and audit['geometryAdmission'] is False
pins={'t120':('d77c926168ced4538d97d1d907be41b3f7355e50b4bc14bf703e27ba026ec482','4aafd145ded8d1a89d2060a826d7d54f94c55ec5e8c5dff10e53b976e2fcc249','5a307cc36b3ac1c744d65dd03f8cb38f90a1065213fd1d695aac3bc6eefab38b'),'t300':('521ee4089967d591d42b83d17430ccd2e15715c641e4c1b781a1bacd7693b24e','acc9e7755cde6d0d74132e9acafb58dfaef558b438fdf22340280b07701f1295','bede03e806a1743cc4b6883b0b6fccff425dc9ebddf743b223ca0f48ac95aa9e')}
def tick(x):
 n=round(x*10000);assert abs(x*10000-n)<1e-6;return n
def volume(b):return math.prod(b[k+1]-b[k]for k in (0,2,4))
def intersect(a,b):
 r=tuple(q for i in (0,2,4)for q in (max(a[i],b[i]),min(a[i+1],b[i+1])));return r if all(r[k+1]>r[k]for k in(0,2,4))else None
def contained(a,b):return all(a[k]<=b[k] and a[k+1]>=b[k+1]for k in (0,2,4))
def det(a,b,c):return a[0]*(b[1]*c[2]-b[2]*c[1])-a[1]*(b[0]*c[2]-b[2]*c[0])+a[2]*(b[0]*c[1]-b[1]*c[0])
def tree(raw):
 assert struct.unpack_from('<III',raw)==(0x46546c67,2,len(raw));n,k=struct.unpack_from('<II',raw,12);assert k==0x4e4f534a
 j=json.loads(raw[20:20+n]);size,k=struct.unpack_from('<II',raw,20+n);assert k==0x004e4942 and 28+n+size==len(raw)
 return j,raw[28+n:]
def source_domain(tag):
 sr=(a.actual/(tag+'.native.json')).read_bytes();rr=(a.actual/(tag+'.role-proof.json')).read_bytes();raw=(a.actual/tag/'ordinary-near.glb').read_bytes()
 assert (H(sr),H(rr),H(raw))==pins[tag];p=json.loads(rr);s=json.loads(sr)
 assert p['status']=='HOLD_SHARED_BOUNDARY_MULLIONS_AND_NORMAL_ROLE_OWNERSHIP_NOT_PROVED' and p['sourceSha']==H(sr) and p['geometryAdmission'] is False
 r=next(x for x in audit['results']if x['tag']==tag);assert r['glbSha']==H(raw) and r['sourceSha']==H(sr)
 j,bin=tree(raw);nodes=j['nodes'];byname=collections.defaultdict(list);byrole=collections.defaultdict(list)
 for i,n in enumerate(nodes):
  if 'mesh'in n:byname[n.get('name')].append(i);byrole[n.get('extras',{}).get('facadeAssemblyElementId')].append(i)
 ident=p['identity'];wall=next(w for w in s['walls']if w['id']==ident['wallId']);op=next(o for o in s['openings']if o['id']==ident['openingId']);level=s['levels'][0]
 assert wall['levelId']==level['id']==ident['levelId'] and wall['height']==level['height']==3.5 and wall['baseOffset']==0 and wall['phase']=='new' and op['hostWallId']==wall['id'] and op['kind']=='passage' and op['operation']=='none' and op['sillHeight']==0 and op['height']==3.3
 es,ee=ident['boundaryStart'],ident['boundaryEnd'];assert es=={'x':8,'y':12}and ee=={'x':0,'y':12}
 assert wall['start']['y']==wall['end']['y']==12
 s0,s1=tick(8-wall['start']['x']),tick(8-wall['end']['x']);lo,hi=sorted((s0,s1));direction=1 if s1>s0 else -1
 center=s0+direction*tick(op['offset']);ow=tick(op['width']);oh=tick(op['height']);height=tick(wall['height']);half=tick(wall['thickness'])//2
 ap=(center-ow//2,center+ow//2,0,oh);owned=(lo,hi,0,height)
 assert list(owned)==p['sourceDesign']['owned'] and list(ap)==p['sourceDesign']['aperture']
 body=[(lo,ap[0],0,height,-half,half),(ap[1],hi,0,height,-half,half),(ap[0],ap[1],oh,height,-half,half)]
 assert sum(volume(x)for x in body)==int(p['sourceDesign']['wallVolumeTicks3'])
 inside=p['assembly']['insideIds'];assert len(inside)==59 and len(set(inside))==59
 front={x['id']:x for x in p['assembly']['frontRows']};outside=[k for k in front if k not in inside]
 assert len(front)==119 and len(outside)==60
 owned_groups=p['assembly']['groups'];assert sum(g['classification']=='fully-inside'for g in owned_groups)==3 and sum(g['classification']=='fully-outside'for g in owned_groups)==3
 def mesh_index(i):
  n=nodes[i];assert 'mesh'in n and not n.get('children');p=j['meshes'][n['mesh']]['primitives'];assert len(p)==1
  return p[0]['material']
 old=[]
 for x in r['shellRoles']:
  n=byname[x['name']];assert len(n)==1;ii=n[0];ex=nodes[ii]['extras'];assert ex.get('shellEdgeIndex')==2
  old.append({'id':x['name'],'role':x['role'],'box':tuple(x['boundsTicks']),'nodeIndex':ii,'materialIndex':mesh_index(ii),'sourceOpeningIds':x.get('sourceOpeningIds',[])})
 assert len(old)==40 and len(set(x['nodeIndex']for x in old))==40
 assert collections.Counter(x['role']for x in old)=={'shell-body':37,'baseboard':2,'vertical-solid':1}
 assert [x['sourceOpeningIds']for x in old if x['role']=='vertical-solid']==[[op['id']]]
 oldb=[x for x in old if x['role']!='baseboard']
 assert not any(intersect(x['box'],y['box'])for n,x in enumerate(oldb)for y in oldb[n+1:])
 removals=[]
 for k in inside:
  assert len(byrole[k])==1
  idx=byrole[k][0];assert nodes[idx]['extras']['facadeEdgeId']==p['design']['edge']['id'];mesh_index(idx)
  removals.append({'id':k,'nodeIndex':idx,'materialIndex':mesh_index(idx)})
 for k in outside:assert len(byrole[k])==1
 contact=[]
 for k in outside:
  b0=r['frontAssembly'][k]['boundsTicks'];edge=lo if b0[1]==lo else hi if b0[0]==hi else None
  if edge is None:continue
  f0,f1=max(b0[2],0),min(b0[3],height);n0,n1=max(b0[4],-half),min(b0[5],half)
  if f1>f0 and n1>n0:contact.append({'id':k,'stationTicks':edge,'flTicks':[f0,f1],'normalTicks':[n0,n1],'faceAreaTicks2':(f1-f0)*(n1-n0)})
 assert all(not intersect(tuple(r['frontAssembly'][k]['boundsTicks']),b)for k in outside for b in body)
 for k,m in r['mullions'].items():assert not any(intersect(tuple(m['boundsTicks']),b)for b in body)
 return s,p,r,j,bin,wall,op,level,owned,ap,body,old,removals,outside,contact
S={}
for tag in ('t120','t300'):S[tag]=source_domain(tag)
assert len(S['t120'][-1])==0
assert len(S['t300'][-1])==4 and sum(x['faceAreaTicks2']for x in S['t300'][-1])==44800000
s,p,r,j,bin,wall,op,level,owned,ap,body,old,removals,outside,contact=S['t120']
lo,hi,_,height=owned
# Split explicit related 40 legacy source rows at mask; preserve outside occupancy, visual material and lineages.
residual=[];lineage=[]
for x in old:
 b=x['box'];pieces=[]
 if b[0]<lo:pieces.append((b[0],min(b[1],lo),*b[2:]))
 if b[1]>hi:pieces.append((max(b[0],hi),b[1],*b[2:]))
 pieces=[y for y in pieces if volume(y)>0]
 removed=volume(b)-sum(volume(y)for y in pieces);assert removed>=0
 row={'sourceId':x['id'],'nodeIndex':x['nodeIndex'],'sourceRole':x['role'],'materialIndex':x['materialIndex'],'sourceBox':b,'removedVolumeTicks3':removed,'residuals':[]}
 for y in pieces:
  rid=x['id']+':residual:'+','.join(map(str,y))
  row['residuals'].append({'id':rid,'box':y})
  residual.append({'id':rid,'sourceId':x['id'],'role':x['role'],'materialIndex':x['materialIndex'],'box':y})
 lineage.append(row)
assert sum(not x['residuals']for x in lineage)==12 and sum(x['removedVolumeTicks3']>0 and bool(x['residuals'])for x in lineage)==9 and sum(x['removedVolumeTicks3']==0 for x in lineage)==19
auth=[{'id':wall['id']+':body:'+str(i),'sourceId':wall['id'],'role':'authored-body','materialIndex':None,'box':b}for i,b in enumerate(body)]
new=residual+auth
# Grid includes full old arrangement and authored boundaries, so exterior occupancy and material ownership can be compared cell by cell.
axes=[sorted({z for b in [x['box']for x in old]+[x['box']for x in new]for z in b[k:k+2]})for k in (0,2,4)]
def box(ix):return tuple(z for a,k in zip(axes,ix)for z in (a[k],a[k+1]))
def cells(rows):
 occ={}
 for ix in itertools.product(*(range(len(x)-1)for x in axes)):
  b=box(ix);matches=[x for x in rows if contained(x['box'],b)]
  if not matches:continue
  bd=[x for x in matches if x['role']=='baseboard'];other=[x for x in matches if x['role']!='baseboard']
  assert len(bd)<=1 and len(other)<=1,('unexpected positive source overlap',matches)
  if bd and other:assert other[0]['role']!='authored-body'
  primary=(bd or other)[0] # old baseboard visual outer surface precedence only, no double volume
  occ[ix]={'primary':primary,'lineage':[x['sourceId']if 'sourceId'in x else x['id']for x in matches]}
 return occ
legacy=cells(old);candidate=cells(new)
def outside_owned(ix):
 a=box(ix);return a[1]<=lo or a[0]>=hi
assert {ix for ix in legacy if outside_owned(ix)}=={ix for ix in candidate if outside_owned(ix)}
for ix in candidate:
 if outside_owned(ix):
  oldx=legacy[ix]['primary'];x=candidate[ix]['primary'];assert oldx['id']==x['sourceId'] and oldx['materialIndex']==x['materialIndex']
assert sum(volume(box(ix))for ix,x in candidate.items()if x['primary']['role']=='authored-body')==sum(volume(x)for x in body)
assert not any(intersect(box(ix),(ap[0],ap[1],ap[2],ap[3],-600,600))for ix in candidate)
def face_map(occ):
 faces={}
 for ix,cell in occ.items():
  row=cell['primary']
  for d in range(3):
   for direction in (-1,1):
    a=list(ix);a[d]+=direction
    if tuple(a)in occ:continue
    u,v=(d+1)%3,(d+2)%3;verts=[]
    for x,y in ((0,0),(1,0),(1,1),(0,1)):
     p=[0,0,0];p[d]=axes[d][ix[d]+(direction>0)];p[u]=axes[u][ix[u]+x];p[v]=axes[v][ix[v]+y];verts.append(tuple(p))
    if direction<0:verts.reverse()
    k=tuple(sorted(verts));assert k not in faces
    orig=row.get('sourceId',row['id'])
    faces[k]={'sourceId':orig,'cellId':row['id'],'sourceRole':row['role'],'materialIndex':row['materialIndex'],'cellIx':ix,'axis':d,'sign':direction,'localTicks':verts,'sourceLineage':cell['lineage']}
 return faces
f0,f1=face_map(legacy),face_map(candidate)
# All old exposed faces strictly outside the ownership seam retained exactly, including visual material and source ID.
def strict_outside_face(k):return max(v[0]for v in k)<=lo and not all(v[0]==lo for v in k) or min(v[0]for v in k)>=hi and not all(v[0]==hi for v in k)
expected={k for k in f0 if strict_outside_face(k)};observed={k for k in f1 if strict_outside_face(k)}
assert expected==observed
for k in expected:assert (f0[k]['sourceId'],f0[k]['materialIndex'],f0[k]['sourceRole'])==(f1[k]['sourceId'],f1[k]['materialIndex'],f1[k]['sourceRole'])
# Combined related union exposed boundary, no opposite/duplicate face, closed manifold WITHIN this scope only.
edges=collections.Counter();signed=0
for f in f1.values():
 v=f['localTicks'];signed+=det(v[0],v[1],v[2])+det(v[0],v[2],v[3])
 for x,y in zip(v,v[1:]+v[:1]):edges[tuple(sorted((x,y)))]+=1
total=sum(volume(box(ix))for ix in candidate);assert signed==total*6 and set(edges.values())=={2}
# Existing outside plinth/baseboard 1mm overlay contact is retained, not called new overlap.
# For actual 60 outside facade closed cuboids compare OLD vs NEW positive volume independently.
external=[]
for k in outside:
 b=tuple(r['frontAssembly'][k]['boundsTicks'])
 vo=sum(volume(x)for ix in legacy if (x:=intersect(box(ix),b)))
 vn=sum(volume(x)for ix in candidate if (x:=intersect(box(ix),b)))
 assert vn<=vo
 if vo or vn:external.append({'id':k,'legacyOverlapTicks3':vo,'candidateOverlapTicks3':vn})
# Source node indices are immutable proof identifiers; remove only these leaf nodes in a later isolated export.
removed_indices=[x['nodeIndex']for x in removals]+[x['nodeIndex']for x in old]
assert len(removed_indices)==99 and len(set(removed_indices))==99
assert all(not j['nodes'][i].get('children')for i in removed_indices)
preserved_mesh_nodes=[i for i,n in enumerate(j['nodes'])if 'mesh'in n and i not in set(removed_indices)];assert len(preserved_mesh_nodes)==609
manifest={'status':'PASS_T120_ISOLATED_RELATED_FRONT_SHELL_UNION_PLAN_ONLY','geometryAdmission':False,'normalFacadeUnchanged':True,'actualM12HoldUnchanged':True,'originalOutsideRawExactGateStillHold':True,'wholeBuildingManifoldNotClaimed':True,'sourceSha':pins['t120'][0],'legacyGlbSha':pins['t120'][2],'legacyBinSha':H(bin),'roleProofSha':pins['t120'][1],
 'identity':p['identity'],'replacementScope':{'relatedFrontShellRows':40,'removedInsideFacadeIds':[x['id']for x in removals],'retainedOutsideFacadeIds':outside,'removedMeshNodeIndices':removed_indices,'preservedMeshNodeIndices':preserved_mesh_nodes,'retainedMullionIds':list(r['mullions'])},
 'owned':owned,'aperture':ap,'bodyBoxes':body,'sourceWallMaterial':next(x for x in s['materials']if x['id']==wall['materialId']),'levelDatumTicks':tick(level['elevation']),
 'oldShellRows':old,'lineage':lineage,'residualRows':residual,'authoredRows':auth,'axesTicks':axes,'candidateCells':[{'box':box(ix),'primary':row['primary'],'lineage':row['lineage']}for ix,row in candidate.items()],'faces':list(f1.values()),
 'relatedUnionProof':{'legacyUnionVolumeTicks3':sum(volume(box(ix))for ix in legacy),'retainedOutsideUnionVolumeTicks3':sum(volume(box(ix))for ix in candidate if outside_owned(ix)),'authoredBodyVolumeTicks3':sum(volume(x)for x in body),'candidateUnionVolumeTicks3':total,'strictOutsideExposedFaceCount':len(expected),'candidateExposedFaceCount':len(f1),'manifoldEdges':len(edges),'duplicateFaces':0,'newPositiveExternalOverlap':False,'legacyExistingOutsideOverlayContacts':external},
 't300Hold':{'status':'HOLD_OUTSIDE_FACADE_COPLANAR_CONTACT','rawSha':pins['t300'][2],'contacts':S['t300'][-1],'faceAreaTicks2':sum(x['faceAreaTicks2']for x in S['t300'][-1]),'noCandidateGenerated':True},
 'rawNext':'Require exact old material/UV face source transfer and independent raw BIN source occupancy/exposed-face proof; preserve all nonrelated nodes/materials/accessors and old corners. No normal app hook or source edit.'}
a.out.mkdir(exist_ok=False,parents=True);(a.out/'t120-related-union-plan.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2))
print(json.dumps({k:manifest[k]for k in ['status','geometryAdmission','relatedUnionProof','t300Hold']},ensure_ascii=False,indent=2))
