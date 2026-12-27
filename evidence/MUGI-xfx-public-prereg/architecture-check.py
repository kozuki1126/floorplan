"""Actual source internal partition raw witness: host cut and separately legacy occlusion diagnosis."""
import pathlib,sys,json,numpy as np,hashlib
from verify import read,walk,scene_roots,tris,matrix,bbox
P,G,O=map(pathlib.Path,sys.argv[1:]);d=json.loads(P.read_text());H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest();j,b=read(G);allnodes=list(walk(j,scene_roots(j)))
host='wall-fictional-bakery-mugi-20261227-partition'
solids=[];fallback=[];other=[]
for i,n,m,parents in allnodes:
 if 'mesh'not in n:continue
 name=n.get('name','');e=n.get('extras',{});is_host=e.get('selectableType')=='wall' and e.get('selectableId')==host
 is_fallback=name.startswith('厨房_production_') and ('Partition'in name or 'Portal'in name)
 if not (is_host or is_fallback):continue
 t,mat,_=tris(j,b,[i],m@np.linalg.inv(matrix(n)));lo,hi=bbox(t)
 row={'name':name,'bboxWorldM':[lo.tolist(),hi.tolist()],'triangles':len(t),'extras':e}
 (solids if is_host else fallback).append((t,row))
assert solids,'missing source partition wall solids'
def ray(a,o,v):
 e1=a[:,1]-a[:,0];e2=a[:,2]-a[:,0];h=np.cross(v,e2);det=np.einsum('ij,ij->i',e1,h);ok=abs(det)>1e-10
 inv=np.divide(1,det,where=ok,out=np.zeros_like(det));s=o-a[:,0];u=inv*np.einsum('ij,ij->i',s,h);q=np.cross(s,e1);vv=inv*(q@v);t=inv*np.einsum('ij,ij->i',e2,q)
 ok=ok&(u>=-1e-9)&(vv>=-1e-9)&(u+vv<=1+1e-9)&(t>=0)&(t<=.8);return min(t[ok],default=float('inf'))
def hits(rows,x,fl=1.62):
 origin=np.array([x-4.8,fl,5.7-6.4]);v=np.array([0,0,-1.]);return sorted((t,r['name'])for a,r in rows if np.isfinite(t:=ray(a,origin,v)))
# Source registered wall plane y5300, gap must clear host solids above sill below lintel.
for x in [.6,4.5,6.8,9.0]:assert hits(solids,x),('control source wall missing',x)
rows=[]
for o in d['openings']:
 if o['hostWallId']!=host:continue
 a=o['offset']-o['width']/2;b0=o['offset']+o['width']/2
 assert o['sillHeight']<1.62<o['sillHeight']+o['height']
 # 100mm evenly spaced ray grid, center-to-center (not actual person clearance).
 xs=np.arange(a+.05,b0,.1);host_hits=[];legacy_hits=[]
 for x in xs:
  h=hits(solids,float(x));l=hits(fallback,float(x))
  if h:host_hits.append([float(x),h])
  if l:legacy_hits.append([float(x),l])
 assert not host_hits,('authored host wall gap obstructed',o['id'],host_hits)
 roles=[1 for _,n,_,_ in allnodes if n.get('extras',{}).get('selectableType')=='opening' and n.get('extras',{}).get('selectableId')==o['id']]
 if o['kind']=='window':assert roles,'authored window missing source identity'
 # Passage intentionally has exportExcluded invisible pick proxy, not require mesh.
 rows.append({'openingId':o['id'],'authoredKind':o['kind'],'authoredWidthMm':round(o['width']*1000),'authoredHeightMm':round(o['height']*1000),'authoredFlMm':round(o['sillHeight']*1000),'posePlanYmm':5300,'hostGapSamples':len(xs),'hostSolidHitCount':len(host_hits),'legacyProjectedHitCount':len(legacy_hits),'legacyProjectedHits':legacy_hits,'sourceOpeningIdentityCount':len(roles)})
assert len(rows)==2
hold=any(x['legacyProjectedHitCount']for x in rows)
r={'terminal':'MUGI_AUTHORED_INTERNAL_GAPS_PASS_LEGACY_OCCLUSION_HOLD'if hold else 'MUGI_AUTHORED_INTERNAL_GAPS_PASS_NO_LEGACY_RAY_HIT','sourceSHA':H(P),'glbSHA':H(G),'sourceWallId':host,'sourceWallSolids':[x[1]for x in solids],'legacyFallbackMeshes':[x[1]for x in fallback],'openingRows':rows,'scope':'host source-solid gap rays and actual legacy partition mesh rays only; not glass transmission, operational crossing, egress or full real visibility'}
O.write_text(json.dumps(r,ensure_ascii=False,indent=2)+'\n');print(r['terminal'])
