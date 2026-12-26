"""Independent raw audit for one host-right KZ link reference; never a standalone asset.
No Blender imports; no generator geometry imported. Compare original host source SHA and actual GLB.
"""
import argparse,hashlib,json,math,struct,zipfile,sys
from pathlib import Path
from collections import defaultdict,Counter
import numpy as np
ID='storeexpress-61-651-4-1-kz-net-linked-component-only'
HOST='storeexpress-61-651-3-1-black-net-double'
FRAME='Black powder-coated frame and stages';WIRE='Black open net actual gaps';FEET='Dark adjustable foot reference'
ROLES={FRAME,WIRE,FEET}
SOURCE_SHA='a33c3ebed85f5b0130bddcbc8557f08d9d07e4b47609d764cb46060a413aa6a5'
HOST_SHA='02f20e37758a85a13394b4976e110703aefc119ca189f685d0b744500cdd8543'
HOST_LOD={'near':'a836f6044fae49dd78e11647ebb0720b130848b0c57fb1616632eb7c499029dc','mid':'3454788aff4002f1f75606b552e74517e731636ab5ef865de9100009c801af84','far':'1be6c1381e76e40cc5a6d8fd0a0d8aa7ecccd7d0821ac71e8b685ff975e83542'}
# Authored geometry proxy tolerance; neither assembly nor manufacturing tolerance.
TOL=.002;WELD=.0001
sha=lambda b:hashlib.sha256(b).hexdigest()
p=argparse.ArgumentParser();p.add_argument('--out',type=Path,required=True,help='new candidate Blender output');p.add_argument('--host-zip',type=Path,required=True);p.add_argument('--source-zip',type=Path,required=True);p.add_argument('--samples-dir',type=Path,required=True);a=p.parse_args()
O=a.out.resolve();receipt=O/'independent-raw-verification.json';assert not receipt.exists()
r={'scope':'Right-only host-relative visual component; geometric disjoint reference, NOT actual connection, compatibility, install, support, load or standalone admission','sourceSha256':SOURCE_SHA,'hostSha256':HOST_SHA,'checks':{},'lods':{},'failures':{}}
def ck(checks,name,ok):
 checks[name]=bool(ok);assert ok,name
def arr_close(x,y,tol=TOL):return bool(np.allclose(np.asarray(x),np.asarray(y),rtol=0,atol=tol))
def to_model(p):return np.asarray(p,dtype=np.float64)[...,[0,2,1]]*np.array([1,-1,1])
def read_glb(b):
 magic,ver,total=struct.unpack_from('<4sII',b);assert(magic,ver,total)==(b'glTF',2,len(b))
 n,kind=struct.unpack_from('<I4s',b,12);assert kind==b'JSON';j=json.loads(b[20:20+n]);sz,kind2=struct.unpack_from('<I4s',b,20+n);assert kind2==b'BIN\x00' and 28+n+sz==len(b);raw=b[28+n:]
 assert len(j['buffers'])==1 and 'uri'not in j['buffers'][0] and j['buffers'][0]['byteLength']<=len(raw)
 def accessor(i):
  x=j['accessors'][i];v=j['bufferViews'][x['bufferView']];assert v['buffer']==0 and 'sparse'not in x and not x.get('normalized',False)
  dt={5126:'<f4',5123:'<u2',5125:'<u4',5121:'u1'}[x['componentType']];k={'VEC3':3,'SCALAR':1}[x['type']];s=np.dtype(dt).itemsize;off=v.get('byteOffset',0)+x.get('byteOffset',0);stride=v.get('byteStride',s*k)
  assert x['count']>0 and stride>=s*k and off>=v.get('byteOffset',0) and off+(x['count']-1)*stride+s*k<=v.get('byteOffset',0)+v['byteLength']<=len(raw)
  return np.ndarray((x['count'],k),dtype=dt,buffer=raw,offset=off,strides=(stride,s)).copy()
 # Both original host and new link are physically anchored local identity; no implicit transforms.
 assert all(not any(k in n for k in ('translation','rotation','scale','matrix'))for n in j['nodes'])
 result={};primitive_count=0
 for node in j['nodes']:
  if'mesh'not in node:continue
  for q in j['meshes'][node['mesh']]['primitives']:
   primitive_count+=1;assert q.get('mode',4)==4 and 'indices'in q
   mat=j['materials'][q['material']]['name'];assert mat not in result
   xyz=accessor(q['attributes']['POSITION']);idx=accessor(q['indices']).ravel().astype(np.int64)
   assert xyz.shape[1]==3 and len(idx)%3==0 and idx.min()>=0 and idx.max()<len(xyz)
   tri=to_model(xyz[idx].reshape((-1,3,3)))*1000
   normal=to_model(accessor(q['attributes']['NORMAL'])[idx].reshape((-1,3,3))) if 'NORMAL'in q['attributes']else None
   result[mat]=(tri,normal)
 return j,result,primitive_count

def bbox(t):
 p=t.reshape(-1,3);return p.min(0),p.max(0)
def signed_volume(t):
 lo,hi=bbox(t);u=t-(lo+hi)/2
 return float(np.einsum('ij,ij->i',u[:,0],np.cross(u[:,1],u[:,2])).sum()/6)
def solids(t):
 # Exact closed topology on coordinates, independent of Blender welded/unwelded storage.
 ids={};faces=[]
 for tri in t:
  keys=[tuple(np.rint(q/WELD).astype(np.int64))for q in tri]
  faces.append([ids.setdefault(k,len(ids))for k in keys])
 assert all(len(set(f))==3 for f in faces)
 assert len({tuple(sorted(f))for f in faces})==len(faces),'duplicate face'
 edges=defaultdict(list)
 for i,f in enumerate(faces):
  for u,v in zip(f,[f[1],f[2],f[0]]):edges[tuple(sorted((u,v)))].append((i,u,v))
 adj=[set()for _ in faces]
 for e,near in edges.items():
  assert len(near)==2 and near[0][1:]==near[1][1:][::-1],('open/nonmanifold/inverted edge',e)
  i,j=near[0][0],near[1][0];adj[i].add(j);adj[j].add(i)
 seen=set();groups=[]
 for i in range(len(faces)):
  if i in seen:continue
  stack=[i];seen.add(i);group=[]
  while stack:
   k=stack.pop();group.append(k)
   for n in adj[k]:
    if n not in seen:seen.add(n);stack.append(n)
  q=t[group];vol=signed_volume(q);assert vol>0,'negative or zero volume'
  # Each planar proxy blade/box/cylinder is convex; all vertices should lie
  # inwards of each outward triangle plane. No folded/self-crossing shell.
  e1=q[:,1]-q[:,0];e2=q[:,2]-q[:,0];no=np.cross(e1,e2);no/=np.linalg.norm(no,axis=1)[:,None]
  verts=q.reshape(-1,3)
  plane_max=float(np.max(np.einsum('fvi,fi->fv',verts[None,:,:]-q[:,0,None,:],no)))
  assert plane_max<=.001,('nonconvex/reversed face',plane_max)
  lo,hi=bbox(q);groups.append({'lo':lo,'hi':hi,'triangles':len(q),'volumeMm3':vol,'maxOutwardViolationMm':plane_max})
 return groups
def cross2(x,y):return float(x[0]*y[1]-x[1]*y[0])
def area2(poly):return abs(sum(cross2(poly[i],poly[(i+1)%len(poly)])for i in range(len(poly))))/2 if len(poly)>=3 else 0.
def triangle_overlap(a,b):
 if np.any(a.max(0)<b.min(0)+1e-5)or np.any(b.max(0)<a.min(0)+1e-5):return 0.
 if cross2(b[1]-b[0],b[2]-b[0])<0:b=b[::-1]
 poly=list(a)
 for j in range(3):
  u=b[j];edge=b[(j+1)%3]-u;new=[]
  if not poly:break
  for i,z in enumerate(poly):
   y=poly[i-1];f=cross2(edge,y-u);g=cross2(edge,z-u)
   if (f>=-1e-9)!=(g>=-1e-9):new.append(y+(z-y)*f/(f-g))
   if g>=-1e-9:new.append(z)
  poly=new
 return area2(poly)
def coplanar_overlap_all(t):
 maxarea=0.;pairs=0
 for ax in range(3):
  p=t[:,:,ax];flat=np.ptp(p,axis=1)<.0002;groups=defaultdict(list)
  for tri in t[flat]:groups[int(round(float(tri[0,ax])/.001))].append(np.delete(tri,ax,axis=1))
  for q in groups.values():
   for i,x in enumerate(q):
    for y in q[i+1:]:
     pairs+=1;maxarea=max(maxarea,triangle_overlap(x,y))
 return maxarea,pairs

def box_expected(role,lo,hi,desc):return {'role':role,'lo':np.array(lo,float),'hi':np.array(hi,float),'volumeMm3':float(np.prod(np.array(hi)-lo)),'triangles':12,'description':desc}
def cyl_expected(role,lo,hi,axis,radius,n,desc):
 return {'role':role,'lo':np.array(lo,float),'hi':np.array(hi,float),'volumeMm3':n*radius*radius*math.sin(2*math.pi/n)/2*(hi[axis]-lo[axis]),'triangles':4*n,'description':desc}
def expected(lod):
 b=lambda role,lo,hi,d:box_expected(role,lo,hi,d);c=lambda role,lo,hi,axis,rad,n,d:cyl_expected(role,lo,hi,axis,rad,n,d)
 e=[b(FRAME,[874,-40,110],[900,40,1200],'only one source 26x80 outer upright'),b(FRAME,[874,-438,10.01],[900,438,109.99],'right base reference only'),
 b(FRAME,[.2,-438,92],[873.8,-38,110],'stage front D400'),b(FRAME,[.2,38,92],[873.8,438,110],'stage rear D400'),
 b(FRAME,[.5,-437.5,10.01],[873.5,-432,91.99],'front kick plate proxy'),b(FRAME,[.5,432,10.01],[873.5,437.5,91.99],'rear kick plate proxy'),
 b(FRAME,[.01,-7,110.5],[873.8,7,122],'lower straight rail no attachment'),b(FRAME,[.01,-7,1181],[873.8,7,1196],'upper straight rail no attachment')]
 for y in(-414,414):
  lo=[876,y-11,0];hi=[898,y+11,10]
  e.append(b(FEET,lo,hi,'far right foot proxy')if lod=='far'else c(FEET,lo,hi,2,11,12 if lod=='near'else 8,'right foot proxy'))
 xs=list(range(12,863,50));zs=list(range(125,1176,50))
 if lod=='far':
  xs=xs[::2];zs=zs[::2]
  for x in xs:e.append(b(WIRE,[x-1.8,-3.6,125],[x+1.8,-.01,1175],'far sparse vertical'))
  for z in zs:e.append(b(WIRE,[.5,.01,z-1.8],[873.5,3.6,z+1.8],'far sparse horizontal'))
 else:
  n=8 if lod=='near'else 4
  for x in xs:e.append(c(WIRE,[x-1.8,-3.62,125],[x+1.8,-.02,1175],2,1.8,n,'source50 vertical'))
  for z in zs:e.append(c(WIRE,[.5,.02,z-1.8],[873.5,3.62,z+1.8],0,1.8,n,'source50 horizontal'))
 return e,xs,zs
def ray(o,d,t,tags):
 o=np.array(o,float);d=np.array(d,float);e1=t[:,1]-t[:,0];e2=t[:,2]-t[:,0];h=np.cross(np.broadcast_to(d,e2.shape),e2);det=np.einsum('ij,ij->i',e1,h);ok=abs(det)>1e-8;inv=np.divide(1.,det,out=np.zeros_like(det),where=ok);s=o-t[:,0];u=np.einsum('ij,ij->i',s,h)*inv;q=np.cross(s,e1);v=q@d*inv;z=np.einsum('ij,ij->i',e2,q)*inv
 mask=ok&(u>=-1e-6)&(v>=-1e-6)&(u+v<=1.000001)&(z>=0)
 if not mask.any():return None
 ix=int(np.argmin(np.where(mask,z,np.inf)));return {'pointMm':(o+d*z[ix]).tolist(),'material':tags[ix]}
def load_source():
 b=a.source_zip.read_bytes();ck(r['checks'],'source archive SHA',sha(b)==SOURCE_SHA)
 with zipfile.ZipFile(a.source_zip)as z:
  ck(r['checks'],'source archive CRC',z.testzip()is None);scope=json.loads(z.read('scope.json'))
 ck(r['checks'],'pinned original host archive identity',scope['existingHostArchiveSha256']==HOST_SHA)
 targets=scope['exactOriginalEight'];ck(r['checks'],'eight original reservations',len(targets)==8)
 for q in targets:
  path=a.samples_dir/q['sourceFile'];raw=path.read_bytes();ck(r['checks'],'source SHA '+q['sourceId'],sha(raw)==q['sha256'])
  j=json.loads(raw);scene=next(s for s in j.get('scenes',[j])if s['id']==q['sourceId']);gap=next(g for g in scene['gaps']if g['key']==q['gap']['key'])
  ck(r['checks'],'original exact no-frame '+q['sourceId'],gap==q['gap']and gap['placementState']=='unplaced'and 'requiredRectMm'not in gap and 'candidateReference'not in gap)
 ck(r['checks'],'CVS and distinct endcaps',Counter(q['gap']['key']for q in targets)=={'gondola':4,'endcap':4})
 return scope

try:
 scope=load_source();hostraw=a.host_zip.read_bytes();ck(r['checks'],'original host zip exact SHA',sha(hostraw)==HOST_SHA)
 with zipfile.ZipFile(a.host_zip)as z:
  ck(r['checks'],'host archive CRC',z.testzip()is None)
  for lod in ('near','mid','far'):
   c={};res={'checks':c,'probes':[]};r['lods'][lod]=res
   try:
    f=O/f'{ID}-{lod}.glb';b=f.read_bytes();j,mesh,draws=read_glb(b);t=np.concatenate([v[0]for v in mesh.values()]);tags=[k for k,v in mesh.items() for _ in v[0]]
    res.update({'bytes':len(b),'sha256':sha(b),'triangles':len(t),'draws':draws})
    ck(c,'draw/material budgets',draws==3 and draws<=5 and set(mesh)==ROLES and len(j['materials'])==3 and len(b)<=1048576)
    ck(c,'exact triangle budget',len(t)=={'near':1472,'mid':800,'far':360}[lod] and len(t)<={'near':12000,'mid':3000,'far':500}[lod])
    ck(c,'no external resources or texture/lights',not j.get('textures')and not j.get('images')and not j.get('cameras')and not j.get('animations')and not j.get('extensions'))
    ck(c,'opaque nonemissive material',all(m.get('alphaMode','OPAQUE')=='OPAQUE'and not any(m.get('emissiveFactor',[0])) for m in j['materials']))
    roots=[n for n in j['nodes']if n.get('extras',{}).get('assetId')==ID];ck(c,'one explicit host-only root',len(roots)==1);ex=roots[0]['extras']
    expected_ex={'lod':lod,'assetId':ID,'revision':'0.1.0-right-host-reference','placementMode':'host-relative-reference-only','standaloneAllowed':False,'supportSurface':False,'requiredHostModel':'61-651-3-1','requiredHostAssetId':HOST,'anchorX0':'host right nominal outer edge','side':'right-reference-only','sourceNominalIncrementWmm':900,'actualJointVerified':False,'physicalCompatibilityVerified':False,'normalAssetRegistered':False}
    ck(c,'strict nonstandalone GLB extras',all(ex.get(k)==v for k,v in expected_ex.items())and abs(ex.get('modeledSeamMm',0)-.01)<1e-6)
    ck(c,'root mesh children only',len(roots[0].get('children',[]))==3 and len(j['nodes'])==4 and all('mesh'in j['nodes'][n]for n in roots[0]['children']))
    meta=json.loads((O/f'{ID}-{lod}.json').read_text())
    ck(c,'source and uncertainty sidecar',meta['sourceDossierBlob']=='b678b9f6d0b4599b39ba05db6e62df7d00a8fd57'and meta['sourceNominalIncrementWDH']==[900,876,1200]and meta['modeledFixedComponentExtentMm']==[899.99,876,1200]and meta['sourceHostNominalWDH']==[926,876,1200]and meta['sourceRequiresHost']is True and meta['standaloneAllowed']is False and meta['normalAssetRegistered']is False and all(meta[k]is False for k in ('actualJointVerified','actualLoadVerified','actualInstallationVerified','physicalCompatibilityVerified'))and all(meta[k]is None for k in ('actualConnectedEnvelopeMm','actualEngagementDepthMm','actualInstalledEnvelopeMm')))
    ck(c,'finite nondegenerate faces',np.isfinite(t).all()and np.all(np.linalg.norm(np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]),axis=1)>1e-7))
    lo,hi=bbox(t);res['boundsMm']=[lo.tolist(),hi.tolist()];ck(c,'reference local extent',arr_close(lo,[.01,-438,0])and arr_close(hi,[900,438,1200]))
    actual=[]
    for role,(q,n)in mesh.items():
     fn=np.cross(q[:,1]-q[:,0],q[:,2]-q[:,0]);fn/=np.linalg.norm(fn,axis=1)[:,None]
     ck(c,'normal outward '+role,n is not None and np.isfinite(n).all()and np.allclose(np.linalg.norm(n,axis=2),1,atol=.001,rtol=0)and np.min(np.einsum('fvi,fi->fv',n,fn))>=.95)
     for v in solids(q):actual.append({**v,'role':role})
    exp,xs,zs=expected(lod);ck(c,'closed distinct solid count',len(actual)==len(exp)==(30 if lod=='far'else 50))
    unmatched=list(actual);partproof=[]
    for e in exp:
     candidates=[i for i,v in enumerate(unmatched)if v['role']==e['role']and arr_close(v['lo'],e['lo'])and arr_close(v['hi'],e['hi'])]
     assert len(candidates)==1,('source/proxy body missing or duplicated',e['description'],e['lo'].tolist(),e['hi'].tolist())
     v=unmatched.pop(candidates[0]);assert v['triangles']==e['triangles'] and abs(v['volumeMm3']/e['volumeMm3']-1)<.001,('solid shape volume/topology',e['description'])
     partproof.append({'role':e['role'],'part':e['description'],'loMm':v['lo'].tolist(),'hiMm':v['hi'].tolist(),'triangles':v['triangles'],'volumeMm3':v['volumeMm3']})
    ck(c,'one outer post / exact two D400 stages / feet2 / net positions',not unmatched);res['parts']=partproof;res['wireStationsMm']={'verticalX':xs,'horizontalH':zs,'modeledPitchMm':100 if lod=='far'else 50}
    minsep=float('inf')
    for i,u in enumerate(actual):
     for v in actual[i+1:]:
      sep=float(np.max(np.maximum(v['lo']-u['hi'],u['lo']-v['hi'])));minsep=min(minsep,sep)
    res['minimumIntraProxyAabbSeparationMm']=minsep;ck(c,'all proxy solids disjoint, no invented joint/contact',minsep>=.007)
    ov,pairs=coplanar_overlap_all(t);res['coplanarAudit']={'maxPositiveOverlapMm2':ov,'pairs':pairs}
    ck(c,'axis coplanar positive overlap absent',ov<.001)
    def probe(name,o,d,role=None,coord=None):
     h=ray(o,d,t,tags);ok=(h is None)if role is None else h is not None and h['material']==role and(coord is None or abs(h['pointMm'][coord[0]]-coord[1])<TOL)
     res['probes'].append({'name':name,'origin':o,'direction':d,'expectedRole':role,'expectedCoordinate':coord,'hit':h,'pass':bool(ok)});assert ok,name
    probe('outer upright top',[887,0,1250],[0,0,-1],FRAME,(2,1200))
    probe('outer upright depth face',[887,-100,800],[0,1,0],FRAME,(1,-40))
    probe('outer upright opposite depth face',[887,100,800],[0,-1,0],FRAME,(1,40))
    probe('no duplicated shared upright at anchor',[10,-500,800],[0,1,0])
    for y in(-414,414):probe('only right foot bottom',[887,y,-20],[0,0,1],FEET,(2,0))
    for x in(100,450,800):
     for y in(-420,-150,150,420):probe('two floor stage tops FL110 proxy',[x,y,1250],[0,0,-1],FRAME,(2,110))
    for x in xs:probe('vertical net station source/pitch',[x,-500,150],[0,1,0],WIRE)
    for h in zs:probe('horizontal net station source/pitch',[37,-500,h],[0,1,0],WIRE)
    for x in(37,237,437,637,837):
     for h in(150,350,550,750,950,1150):
      probe('true net aperture front',[x,-500,h],[0,1,0]);probe('true net aperture rear',[x,500,h],[0,-1,0])
    ck(c,'open net independent physical rays',all(q['pass']for q in res['probes']))
    hb=z.read(f'{HOST}-{lod}.glb');ck(c,'immutable host individual exact',sha(hb)==HOST_LOD[lod]==scope['existingHostGlbProof'][lod]['sha256'])
    hj,hm,hd=read_glb(hb);ht=np.concatenate([q[0]for q in hm.values()]);hl,hh=bbox(ht);ck(c,'host actual raw nominal bounds',arr_close(hl,[-463,-438,0])and arr_close(hh,[463,438,1200]))
    shift=np.array([463,0,0]);pl=lo+shift;ph=hi+shift;gap=float(pl[0]-hh[0]);res['hostPair']={'hostGlbSha256':sha(hb),'hostMinMm':hl.tolist(),'hostMaxMm':hh.tolist(),'linkTranslationMm':shift.tolist(),'linkMinMm':pl.tolist(),'linkMaxMm':ph.tolist(),'visualSeamGapMm':gap,'arithmeticEnvelopeMm':(np.maximum(hh,ph)-np.minimum(hl,pl)).tolist(),'actualConnectedEnvelopeMm':None,'actualEngagementMm':None,'physicalCompatibilityVerified':False}
    ck(c,'strict positive host separation',.008<=gap<=.012)
    ck(c,'host-relative arithmetic pair 1826x876x1200 no standalone',arr_close(np.maximum(hh,ph)-np.minimum(hl,pl),[1826,876,1200]))
    res['pass']=all(c.values())
   except Exception as e:res['pass']=False;r['failures'][lod]=repr(e)
except Exception as e:r['failures']['input']=repr(e)
r['pass']=not r['failures'] and all(r['checks'].values())and len(r['lods'])==3 and all(q['pass']for q in r['lods'].values())
receipt.write_text(json.dumps(r,ensure_ascii=False,indent=2)+'\n');print(json.dumps({'pass':r['pass'],'failures':r['failures'],'lods':{lod:{k:v for k,v in q.items()if k in ('pass','triangles','draws','boundsMm','coplanarAudit','minimumIntraProxyAabbSeparationMm','hostPair')}for lod,q in r['lods'].items()}},ensure_ascii=False,indent=2));sys.exit(0 if r['pass']else 1)
