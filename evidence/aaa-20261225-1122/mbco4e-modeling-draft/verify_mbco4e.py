import numpy as np,json,struct,sys,hashlib
from pathlib import Path
P=Path(sys.argv[1]);A='maruzen-mbco4e-fixed805740';R=[]
for lod,budget in [('near',12000),('mid',3000),('far',500)]:
 b=(P/f'{A}-{lod}.glb').read_bytes();assert struct.unpack_from('<4sII',b)==(b'glTF',2,len(b));n,typ=struct.unpack_from('<I4s',b,12);assert typ==b'JSON';j=json.loads(b[20:20+n]);nl,typ=struct.unpack_from('<I4s',b,20+n);assert typ==b'BIN\0' and len(b)==28+n+nl;raw=b[28+n:]
 def ac(i):
  a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];d={5126:'<f4',5123:'<u2',5125:'<u4',5121:'u1'}[a['componentType']];k={'SCALAR':1,'VEC3':3}[a['type']];s=np.dtype(d).itemsize;return np.ndarray((a['count'],k),dtype=d,buffer=raw,offset=v.get('byteOffset',0)+a.get('byteOffset',0),strides=(v.get('byteStride',s*k),s))
 tt=[];tags=[];draws=0;gn=[];bounds=[];ids=[]
 for node in j['nodes']:
  if'mesh'not in node:continue
  ids.append(node['mesh'])
  for p in j['meshes'][node['mesh']]['primitives']:
   assert p.get('mode',4)==4;name=j['materials'][p['material']]['name'];v=ac(p['attributes']['POSITION']);ii=ac(p['indices']).reshape((-1,3));assert ii.min()>=0 and ii.max()<len(v);t=v[ii].astype(float)*1000;tt.append(t);tags.extend([name]*len(t));draws+=1
   a=j['accessors'][p['attributes']['POSITION']];bounds.append((np.array(a['min'])*1000,np.array(a['max'])*1000))
   if name=='Illustrative translucent window':gn.append((node['name'],len(t)))
 t=np.concatenate(tt);tags=np.array(tags);pts=t.reshape(-1,3);area=np.linalg.norm(np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]),axis=1)/2;lo=pts.min(0);hi=pts.max(0)
 def close(x,y):return bool(np.allclose(x,y,atol=.07,rtol=0))
 S='Satin steel exterior and cavity';D='Charcoal glass mask and controls';G='Illustrative translucent window';RED='Ruby baked finish'
 def ray(o,d,opaque=False):
  o=np.array(o,float);d=np.array(d,float);e1=t[:,1]-t[:,0];e2=t[:,2]-t[:,0];h=np.cross(np.broadcast_to(d,e2.shape),e2);det=np.einsum('ij,ij->i',e1,h);ok=abs(det)>1e-8;inv=np.divide(1.,det,out=np.zeros_like(det),where=ok);s=o-t[:,0];u=np.einsum('ij,ij->i',s,h)*inv;q=np.cross(s,e1);v=q@d*inv;z=np.einsum('ij,ij->i',e2,q)*inv;mask=ok&(u>=-1e-6)&(v>=-1e-6)&(u+v<=1.000001)&(z>=0)
  if opaque:mask&=tags!=G
  if not mask.any():return None
  i=np.argmin(np.where(mask,z,np.inf));return {'worldMm':(o+d*z[i]).tolist(),'material':str(tags[i]),'distance':float(z[i])}
 ps=[]
 def probe(name,o,d,axis,val,mat=None,opaque=False):
  q=ray(o,d,opaque);ok=q is not None and abs(q['worldMm'][axis]-val)<.08 and (mat is None or q['material']==mat);ps.append({'name':name,'expected':val,'hit':q,'pass':bool(ok)})
 for x in(-320.5,285.5):
  for z in(185,-290):probe('leg exact source pitch/FL0',[x,-20,z],[0,1,0],1,0,S)
 probe('source nominal upper plane',[0,700,0],[0,-1,0],1,610,S)
 probe('source case left',[-500,400,0],[1,0,0],0,-402.5,S);probe('source case right',[500,400,0],[-1,0,0],0,367.5,S)
 probe('nominal front',[-352.5,350,400],[0,0,-1],2,305,RED);probe('nominal rear',[0,500,-420],[0,0,1],2,-340,S)
 probe('fixed front lever +65',[113.5,300,415],[0,0,-1],2,370,D)
 probe('fixed right +35',[460,515,246],[-1,0,0],0,402.5,S);probe('fixed right +25',[460,81,257],[-1,0,0],0,392.5,S)
 probe('rear exhaust +30',[267.5,578.5,-425],[0,0,1],2,-370,S)
 probe('actual glass aperture',[-135.5,350,410],[0,0,-1],2,297,G)
 probe('visible cavity back beyond pane',[-135.5,350,410],[0,0,-1],2,-230,S,True)
 probe('inner width left',[-135.5,350,0],[-1,0,0],0,-320.5,S);probe('inner width right',[-135.5,350,0],[1,0,0],0,49.5,S)
 probe('inner height bottom',[-135.5,350,0],[0,-1,0],1,160,S);probe('inner height top',[-135.5,350,0],[0,1,0],1,540,S)
 for h in(200,288,376,464):
  for x in(-311.5,40.5):probe('4 rack ledges 88mm pitch',[x,h+5,-50],[0,-1,0],1,h,S)
 # Independently derive cavity front edge from left chamber wall face, back ray from actual interior.
 inner=t[(tags==S)&(abs(t[:,:,0]+320.5)<.025).all(1)&(t[:,:,1]>=50-.03).all(1)];cavityFront=inner[:,:,2].max();back=ray([-135.5,350,0],[0,0,-1]);cavityDepth=float(cavityFront-back['worldMm'][2])if back else None
 openUnder=ray([-135.5,25,410],[0,0,-1]);ps.append({'name':'open under body between feet','hit':openUnder,'pass':openUnder is None})
 mats=j['materials'];g=[q for q in mats if q['name']==G];ex=[o.get('extras',{})for o in j['nodes']if o.get('extras',{}).get('assetId')==A]
 checks={'rawBounds':close(lo,[-402.5,0,-370])and close(hi,[402.5,610,370]),'accessorsMatch':close(lo,np.min([a for a,b in bounds],axis=0))and close(hi,np.max([b for a,b in bounds],axis=0)),'finite':np.isfinite(pts).all(),'nondegenerate':(area>1e-7).all(),'triDrawSizeCap':len(t)<=budget and draws==4 and len(b)<=1048576,'uniqueMeshes':len(ids)==len(set(ids))==4,'rootIdentity':all(not any(k in x for k in ('matrix','rotation','scale','translation'))for x in j['nodes']),'fourMats':len(mats)==4,'glassOneSeparatePane':len(gn)==1 and gn[0][1]==2 and len(g)==1 and g[0].get('alphaMode')=='BLEND'and g[0].get('doubleSided')is True,'noTextureEmissionOrUri':not j.get('images')and not j.get('textures')and not any('uri'in q for q in j['buffers'])and not any(any(q.get('emissiveFactor',[0]))for q in mats),'exactReferenceExtras':len(ex)==1 and ex[0].get('lod')==lod and ex[0].get('standardLeftHinge')is True and ex[0].get('supportSurface')is False and ex[0].get('ownSupportVerified')is False and ex[0].get('completeInstalledEnvelope')is False,'geometryRays':all(q['pass']for q in ps),'cavityDepth517':cavityDepth is not None and abs(cavityDepth-517)<.08}
 checks={k:bool(v)for k,v in checks.items()};r={'lod':lod,'triangles':len(t),'draws':draws,'bytes':len(b),'sha256':hashlib.sha256(b).hexdigest(),'cavityDepthMm':cavityDepth,'checks':checks,'probes':ps,'pass':all(checks.values())};R.append(r);print(lod,len(t),checks,[(q['name'],q['hit'])for q in ps if not q['pass']])
(P/'raw-verification.json').write_text(json.dumps(R,indent=2)+'\n');assert all(q['pass']for q in R)
