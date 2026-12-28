"""Native full-raster first-hit mask admission, no rendering or pixel feedback."""
import numpy as np,hashlib,json,pathlib,math
W,HH=1280,720;H=lambda b:hashlib.sha256(b).hexdigest()
ROLES={1:'ceiling',2:'floor',3:'wall',4:'checkout',5:'table',6:'chair',7:'glass',8:'pendant'}
def freeze(scene,allobj,tree,e,direction,base,out):
 # Exact actual static BVH triangle order and imported source material slot.
 owners=[];trirole=[];tripure=[];triplane=[];triflat=[];meshRecords=[];matRecords={};planeIds={};ownerIds={}
 def material(m):
  if m.name in matRecords:return matRecords[m.name]
  nt=m.node_tree;bs=[n for n in nt.nodes if n.type=='BSDF_PRINCIPLED'] if nt else []
  row={'name':m.name,'images':sorted({n.image.name for n in nt.nodes if getattr(n,'image',None)})if nt else [],'opaque':False,'flat':False,'glass':False}
  if len(bs)==1:
   n=bs[0]
   def sock(k):
    q=n.inputs[k];return float(q.default_value),bool(q.is_linked)
   alpha,al=sock('Alpha');tx,tl=sock('Transmission Weight');metal,ml=sock('Metallic');rough,rl=sock('Roughness')
   row.update({'alpha':[alpha,al],'transmission':[tx,tl],'metal':[metal,ml],'roughness':[rough,rl]})
   row['opaque']=not al and not tl and alpha==1 and tx==0
   row['glass']=not tl and tx>0 or not al and alpha<1
   row['flat']=row['opaque'] and not row['images'] and not ml and not rl and metal<=.2 and rough>=.3 and not n.inputs['Normal'].is_linked
  matRecords[m.name]=row;return row
 def role(o,mat):
  b=base.object_role(o);sid=b['sourceId'];r=b['role']
  if r=='ceiling' and sid=='ceiling-fictional-cafe-P0-service-reference-v1':return 1
  if o.name=='Shell_Floor':return 2
  if r=='wall' or o.get('exteriorShellSolid')==True:return 3
  if sid=='fixture-fictional-cafe-service-redesign-bl005-reference':return 4
  if isinstance(sid,str) and sid.startswith('fixture-fictional-cafe-morning-light-seat') and sid.endswith('-t'):return 5
  if isinstance(sid,str) and sid.startswith('fixture-fictional-cafe-morning-light-seat') and '-c' in sid:return 6
  if mat['glass'] and ('glazing' in str(o.get('facadeRole','')).lower() or 'glazing' in o.name.lower()):return 7
  if o.get('cgReferenceId') and 'dining-pendant' in o['cgReferenceId']:return 8
  return 0
 for o in allobj:
  if o.type!='MESH':continue
  o.data.calc_loop_triangles();m=o.data;wm=o.matrix_world;normalmat=wm.to_3x3().inverted().transposed();meshRecords.append({'object':o.name,'role':base.object_role(o),'triangles':len(m.loop_triangles)})
  for tri in m.loop_triangles:
   slot=tri.material_index;assert slot<len(o.material_slots) and o.material_slots[slot].material
   ma=o.material_slots[slot].material;mr=material(ma);r=role(o,mr);oi=ownerIds.setdefault((o.name,ma.name),len(ownerIds)+1)
   n=(normalmat@tri.normal).normalized();p=wm@m.vertices[tri.vertices[0]].co
   pl=planeIds.setdefault((oi,tuple(round(float(x),5)for x in n),round(float(n.dot(p)),4)),len(planeIds)+1)
   owners.append(oi);trirole.append(r);tripure.append(mr['opaque']);triplane.append(pl);triflat.append(mr['flat'])
 # V2: actual source diagnosis proved only these 3 explicit raw glTF LINES have no triangle intersection.
 pin=pathlib.Path('/tmp/cafe-whole-room-HDR-Q1-v2-source/raw-lines.json')
 assert H(pin.read_bytes())=='b9f1ad50d41d405fe1b3d0a20babd9e5c633240115fa416239efa6bc2c5c1a57'
 raw=json.loads(pin.read_text());zeros=[q for q in meshRecords if q['triangles']==0]
 assert [q['object']for q in zeros]==[q['object']for q in raw['rawLines']] and all(q['role']['sourceId']=='wall-fictional-cafe-service-redesign-kitchen-front' and q['role']['role']=='wall' for q in zeros)
 lineActual=[]
 for q in zeros:
  o=next(o for o in allobj if o.name==q['object']);assert len(o.data.polygons)==0 and len(o.data.edges)==12 and not o.hide_render
  lineActual.append({'object':o.name,'vertices':len(o.data.vertices),'edges':len(o.data.edges),'rawEdges':12,'sourceRole':q['role']['sourceId'],'retainedInNativeSource':True})
 assert len(meshRecords)==raw['allMeshRoster'] and sum(q['triangles']>0 for q in meshRecords)==raw['triangleMeshRoster']
 # Strict every triangle owner order, not just unique nonempty roster. No arbitrary owner exclusion.
 assert len(owners)==tree[3]==len(tree[1])==raw['triangles'] and [q['object']for q in meshRecords for _ in range(q['triangles'])]==tree[2]
 
 ti=np.full((HH,W),-1,'<i4');xy=np.zeros((HH,W,2),dtype='<f4')
 for y in range(HH):
  for x in range(W):
   p,n,i,d=tree[0].ray_cast(e,direction((x+.5)/2-.5,(y+.5)/2-.5).normalized(),100)
   if i is not None:
    ti[y,x]=i
    if trirole[i]==2 and n.z>.99:xy[y,x]=p.x+4.5,p.y+5.75
 hit=ti>=0;safe=np.maximum(ti,0)
 def field(a,dtype):return np.where(hit,np.asarray(a,dtype=dtype)[safe],0).astype(dtype)
 owner=field(owners,'<i4');roles=field(trirole,'u1');opaque=field(tripure,'u1')>0;plane=field(triplane,'<i4');flat=field(triflat,'u1')>0
 # Erosion three pixels on exact owner/material + geometric plane; true foreground source, no mixed edge.
 pure=(owner>0);planepure=pure.copy()
 for dy in range(-3,4):
  for dx in range(-3,4):
   pure&=owner==np.roll(owner,(dy,dx),(0,1));planepure&=plane==np.roll(plane,(dy,dx),(0,1))
 for q in (pure,planepure):q[:3]=False;q[-3:]=False;q[:,:3]=False;q[:,-3:]=False
 fields={'sourceTriangle':ti,'ownerMaterial':owner,'plane':plane,'sourceRole':roles,'floorXY':xy};counts={};flatCounts={}
 for i,r in ROLES.items():
  sel=(roles==i)&pure
  if i==7:fields['glass']=sel.astype('u1');counts[r]=int(sel.sum());continue
  if i==8:continue
  sel&=opaque;fields['role-'+r]=sel.astype('u1');counts[r]=int(sel.sum())
  f=sel&planepure&flat;fields['flat-'+r]=f.astype('u1');flatCounts[r]=int(f.sum())
 # Boundary rows: exact source pair between category and different owner, stable three samples either side.
 # Deterministic all eligible source positions sampled evenly up to256 per category; no image-based selection.
 edges={}
 for i,r in ROLES.items():
  if i not in (1,2,3,4,5,6,7,8):continue
  pairs=[]
  for dy,dx in ((0,1),(1,0),(0,-1),(-1,0)):
   iy,ix=np.mgrid[3:HH-3,3:W-3];own=owner[iy,ix];outside=owner[iy+dy,ix+dx]
   ok=(roles[iy,ix]==i)&(roles[iy+dy,ix+dx]!=i)&(own>0)&(outside>0)&(own!=outside)
   for k in (-2,-1):ok&=owner[iy+k*dy,ix+k*dx]==own
   for k in (2,3):ok&=owner[iy+k*dy,ix+k*dx]==outside
   yy=iy[ok];xx=ix[ok]
   if len(yy):pairs.append(np.stack([np.stack((yy+k*dy,xx+k*dx),axis=1)for k in (-2,-1,0,1,2,3)],axis=1))
  if not pairs:continue
  a=np.concatenate(pairs)
  if len(a)<24:continue
  idx=np.linspace(0,len(a)-1,min(256,len(a)),dtype=int);a=a[idx].astype('<i2');fields['edge-'+r]=a;edges[r]=len(a)
 np.savez_compressed(out/'source-base-masks.npz',**fields)
 g={'opaqueRoles':sum(counts.get(x,0)>=400 for x in ROLES.values() if x not in ('glass','pendant'))>=4,'flatRoles':sum(v>=400 for v in flatCounts.values())>=3,'edgeGroups':len(edges)>=4,'glass':counts.get('glass',0)>=100}
 result={'terminal':'Q1_SOURCE_ROLE_GEOMETRY_PENDING_TEXTURE'if all(g.values())else'HOLD_Q1_SOURCE_ROLE_GEOMETRY','gates':g,'roleCounts':counts,'flatCounts':flatCounts,'edgePairCounts':edges,'sourceFieldsSHA':{k:H(v.tobytes())for k,v in fields.items()},'nativeRaster':[W,HH],'triangles':tree[3],'ownerMaterialRows':[[i,*k]for k,i in ownerIds.items()],'materialRows':list(matRecords.values()),'meshRows':meshRecords,'explicitRawLineOwners':lineActual,'scope':'native full raster first-hit source, no renderer/image feedback; texture proof required separately'}
 (out/'source-base-receipt.json').write_text(json.dumps(result,indent=2)+'\n');return result
