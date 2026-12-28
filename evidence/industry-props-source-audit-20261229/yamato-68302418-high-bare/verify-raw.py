#!/usr/bin/env python3
"""Strict independent GLB raw reference verifier, no renderer."""
import json, pathlib, struct, math, hashlib, sys
root=pathlib.Path(sys.argv[1]);out=root/'raw-verification.json'
if out.exists():raise SystemExit('fresh verifier output')
def need(ok,msg):
 if not ok: raise ValueError(msg)
def close(a,b,t=.0001): return math.isfinite(a) and abs(a-b)<=t
def sha(b):return hashlib.sha256(b).hexdigest()
def parse(raw):
 need(len(raw)>=20,'short GLB'); magic,ver,n=struct.unpack_from('<III',raw)
 need((magic,ver,n)==(0x46546c67,2,len(raw)),'GLB header')
 off=12; chunks=[]
 while off<len(raw):
  need(off+8<=len(raw),'chunk header')
  n,t=struct.unpack_from('<II',raw,off);off+=8;need(n%4==0 and off+n<=len(raw),'chunk aligned bounds');chunks.append((t,raw[off:off+n]));off+=n
 need(off==len(raw) and [x[0] for x in chunks]==[0x4e4f534a,0x004e4942],'GLB chunks')
 j=json.loads(chunks[0][1].decode());bin=chunks[1][1]
 need(len(j['buffers'])==1 and 'uri' not in j['buffers'][0] and 0<=len(bin)-j['buffers'][0]['byteLength']<=3,'embedded buffer')
 def acc(i):
  a=j['accessors'][i];v=j['bufferViews'][a['bufferView']]
  need(v['buffer']==0 and 'sparse' not in a,'plain accessor')
  f={5126:'f',5125:'I',5123:'H',5121:'B'}[a['componentType']]
  ar={'SCALAR':1,'VEC3':3}[a['type']];size=struct.calcsize('<'+f)*ar
  stride=v.get('byteStride',size);base=v.get('byteOffset',0)+a.get('byteOffset',0);end=base+(a['count']-1)*stride+size
  need(a['count']>0 and stride>=size and end<=v.get('byteOffset',0)+v['byteLength']<=len(bin),'accessor bounds')
  return [struct.unpack_from('<'+f*ar,bin,base+k*stride) for k in range(a['count'])]
 return j,acc
def inside_proj(a,b,c,x,z):
 ax,az=a[0],a[2];bx,bz=b[0],b[2];cx,cz=c[0],c[2]
 den=(bz-cz)*(ax-cx)+(cx-bx)*(az-cz)
 if abs(den)<1e-12:return False
 u=((bz-cz)*(x-cx)+(cx-bx)*(z-cz))/den
 v=((cz-az)*(x-cx)+(ax-cx)*(z-cz))/den
 return min(u,v,1-u-v)>=-1e-7
def extent(arr):return [[min(v[k] for v in arr) for k in range(3)],[max(v[k] for v in arr) for k in range(3)]]
meta=json.loads((root/'generation-receipt.json').read_text());results=[]
need(meta['terminal']=='GENERATED_RAW_UNVERIFIED_REFERENCE_ONLY','generator not terminal')
need(meta['meta']['sourceProductItem']=='68302418' and meta['meta']['outerMm']==[516,379,546] and meta['meta']['innerMm']==[471.5,324] and meta['meta']['casterDiameterMm']==50 and not meta['meta']['basketIncluded'],'exact nominal source')
for row in meta['rows']:
 lod=row['lod'];p=root/row['path'];raw=p.read_bytes();need(len(raw)==row['bytes'] and sha(raw)==row['sha256'] and len(raw)<=1048576,'raw source hash/size')
 j,acc=parse(raw)
 need(len(j['nodes'])==1 and len(j['meshes'])==1 and len(j['scenes'])==1 and j['scenes'][0]['nodes']==[0],'single asset node')
 node=j['nodes'][0]
 need(node.get('mesh')==0 and node.get('translation',[0,0,0])==[0,0,0] and node.get('rotation',[0,0,0,1])==[0,0,0,1] and node.get('scale',[1,1,1])==[1,1,1] and 'matrix' not in node,'raw coordinates not transformed')
 need(node.get('extras',{}).get('referenceOnly') is True,'explicit reference')
 need(not j.get('images') and not j.get('textures'),'no embedded unverified textures')
 prim=j['meshes'][0]['primitives'];need(1<=len(prim)<=5,'draw cap')
 allp=[];alltri=[];wheel=[]
 for p0 in prim:
  need(p0.get('mode',4)==4,'triangle primitive')
  pos=acc(p0['attributes']['POSITION']);need(all(math.isfinite(v) for x in pos for v in x),'finite positions')
  ix=[x[0] for x in acc(p0['indices'])];need(len(ix)%3==0 and all(0<=i<len(pos) for i in ix),'triangle indices')
  allp.extend(pos);alltri.extend((pos[ix[i]],pos[ix[i+1]],pos[ix[i+2]]) for i in range(0,len(ix),3))
  name=j['materials'][p0['material']]['name']
  if name=='black rubber reference':wheel.extend(pos)
 n=len(alltri);need(n==row['triangles'] and n<={'near':12000,'mid':3000,'far':500}[lod],'triangles exact and cap')
 mn,mx=extent(allp)
 need(all(close(a,b) for a,b in zip(mn,[-.258,0,-.1895])) and all(close(a,b) for a,b in zip(mx,[.258,.546,.1895])),'outer AABB exactly 516x379x546')
 need(wheel,'four rubber caster geometry')
 wh=[]
 for sx in (-1,1):
  for sz in (-1,1):
   v=[p for p in wheel if sx*p[0]>0 and sz*p[2]>0];need(v,'four separated wheels')
   a,b=extent(v);need(close(a[1],0) and close(b[1],.05) and close(b[2]-a[2],.05),'wheel diameter and ground')
   wh.append({'quadrant':[sx,sz],'minMm':[round(x*1000,4) for x in a],'maxMm':[round(x*1000,4) for x in b]})
 # Main rail center FL536.5, transverse rail separately FL~520.4: independent
 # inward extrema; not an actual basket support-plane or common-height gap.
 ztop=.5365;Y=.1715;X=.24525;endX=.23975;endZ=ztop-.035+math.sqrt(.035**2-(endX-(X-.035))**2)
 for sign in (-1,1):
  need(any(close(v[1],ztop) and close(v[2],sign*.162) and abs(v[0])<=.211 for v in allp),'inner D324 raw rail marker')
  need(any(close(v[1],endZ) and close(v[0],sign*.23575) and close(abs(v[2]),Y) for v in allp),'inner W471.5 raw end rail marker')
 samples=[(x,z) for x in (-.14,0,.14) for z in (-.09,0,.09)]
 need(all(not any(inside_proj(*tri,x,z) for tri in alltri) for x,z in samples),'nine open-center vertical rays')
 results.append({'lod':lod,'sha256':sha(raw),'bytes':len(raw),'triangles':n,'draws':len(prim),'minMm':[round(x*1000,4) for x in mn],'maxMm':[round(x*1000,4) for x in mx],'innerReferenceMm':[471.5,324],'innerMarkerHeightsMm':[round(endZ*1000,5),536.5],'wheels':wh,'openCenterProbes':9})
need([r['lod'] for r in results]==['far','mid','near'] and results[0]['triangles']<results[1]['triangles']<results[2]['triangles'],'LOD progression')
out.write_text(json.dumps({'terminal':'BARE_HIGH_STAND_RAW_NOMINAL_REFERENCE_PASS_ONLY','rows':results,'physicalFit':False,'mount':False,'safety':False,'basketIncluded':False,'rendererAdmission':False},indent=2)+'\n')
