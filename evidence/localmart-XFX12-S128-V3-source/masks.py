import numpy as np,json,hashlib,math
from mathutils import Vector
from mathutils.bvhtree import BVHTree
W,H=640,360
def freeze(scene,source,actors,base,masks,out,old):
 vs=[];ts=[];owners=[];names=[];roles=[];materials=[];specs=[]
 for o in source+actors:
  if o.type!='MESH':continue
  o.data.calc_loop_triangles()
  if not len(o.data.loop_triangles):continue
  role=base.object_role(o);vis=role['role']+'|'+str(role['sourceId'])
  off=len(vs);vs.extend(tuple(o.matrix_world@v.co)for v in o.data.vertices)
  if o.name.startswith('Shell_Floor'):vis='floor|Shell_Floor'
  if o.name.startswith('Ceiling_'):vis='ceiling|'+str(role['sourceId'])
  names.append(o.name);roles.append(vis);idx=len(names)-1
  for t in o.data.loop_triangles:
   mat=o.material_slots[t.material_index].material if len(o.material_slots)>t.material_index else None
   key=(idx,mat.name if mat else '')
   if key not in materials:
    materials.append(key);p=[n for n in mat.node_tree.nodes if n.type=='BSDF_PRINCIPLED']if mat and mat.use_nodes and mat.node_tree else []
    metal=float(p[0].inputs['Metallic'].default_value)if len(p)==1 and not p[0].inputs['Metallic'].is_linked else None
    trans=float(p[0].inputs['Transmission Weight'].default_value)if len(p)==1 and not p[0].inputs['Transmission Weight'].is_linked else None
    specs.append({'object':o.name,'material':key[1],'metallic':metal,'transmission':trans})
   ts.append(tuple(off+j for j in t.vertices));owners.append(materials.index(key))
 assert len(ts)==103406
 tree=BVHTree.FromPolygons(vs,ts,all_triangles=True);cam=scene.camera;eye=cam.matrix_world.translation;f=cam.rotation_quaternion@Vector((0,0,-1));right=cam.rotation_quaternion@Vector((1,0,0));up=cam.rotation_quaternion@Vector((0,1,0));h=36/(2*cam.data.lens);v=h*H/W
 ids=np.full((H,W),-1,np.int32);pos=np.zeros((H,W,3),np.float32);norm=np.zeros_like(pos)
 for y in range(H):
  for x in range(W):
   d=f+right*((x+.5)/(W/2)-1)*h+up*(1-(y+.5)/(H/2))*v; p,n,j,t=tree.ray_cast(eye,d.normalized(),100)
   if p is not None: ids[y,x]=owners[j];pos[y,x]=p;norm[y,x]=n
 roleby={i:roles[k[0]] for i,k in enumerate(materials)};nameby={i:names[k[0]] for i,k in enumerate(materials)}
 def cat(i):
  if i<0:return 'none'
  r=roleby[i];n=nameby[i]
  if 'fx-mart-chilled' in r:return 'chilled'
  if 'fx-mart-gondola' in r:return 'gondola'
  if n=='Shell_Floor':return 'aisle-floor'
  if n.startswith('Ceiling_'):return 'ceiling'
  if r.startswith('wall|') or n.startswith('Wall_'):return 'wall'
  return 'other'
 cats=np.array([cat(i)for i in range(len(materials))]);maskmap={k:np.isin(ids,np.flatnonzero(cats==k))for k in ['chilled','gondola','aisle-floor','ceiling','wall']}
 arr={};gates={};counts={}
 for k,rows in masks['fixedGroups'].items():
  sel=np.zeros_like(ids,dtype=bool)
  for q in rows:
   if q['eligible']:
    x,y=q['pixelXY'];sel[y-2:y+3,x-2:x+3]=True
  sel &= maskmap[k];arr[k]=sel;counts[k]=int(sel.sum());gates['group-'+k]=counts[k]>=100
 # One material owner transition geometry; chilled material/owner, gondola silhouette and wall boundaries.
 boxes={'chilled':[(200,163,515,232)],'gondola':[(96,195,145,285),(400,195,465,285)],'floor':[(145,252,445,270)],'ceiling':[(145,70,500,100)]}
 A=np.frombuffer(old,dtype=np.uint8).reshape(H,W,3)@np.array([.2126,.7152,.0722])
 for key,regions in boxes.items():
  rows=[]
  for l,t,r,b in regions:
   for y in range(t,b):
    for x in range(l,r):
     for dx,dy in ((1,0),(0,1)):
      a=ids[y,x];bb=ids[y+dy,x+dx]
      if a<0 or bb<0 or a==bb:continue
      ca,cb=cat(a),cat(bb)
      if key=='chilled': good=ca==cb=='chilled'
      elif key=='gondola':good=(ca=='gondola')!=(cb=='gondola')
      elif key=='floor':good={ca,cb}=={'aisle-floor','wall'}
      else:good={ca,cb}=={'ceiling','wall'}
      if not good:continue
      if any(ids[y+dy*j,x+dx*j]!=a for j in (-3,-2,-1,0))or any(ids[y+dy*j,x+dx*j]!=bb for j in (1,2,3,4)):continue
      rows.append((x,y,dx,dy))
  # uniform deterministic row order, fixed cap
  if len(rows)>256:rows=[rows[i] for i in np.linspace(0,len(rows)-1,256,dtype=int)]
  E=np.array(rows,dtype=np.int32).reshape(-1,4);arr['edge-'+key]=E;counts['edge-'+key]=len(E);gates['edge-'+key]=len(E)>=30
  if len(E):
   x,y,dx,dy=E.T;sg=float(np.median(A[y+3*dy,x+3*dx]-A[y-2*dy,x-2*dx]));gates['reference-'+key]=abs(sg)>=3;counts['reference-'+key]=sg
  else:gates['reference-'+key]=False

 # Preserve prior V2 actual source field and literal floor-wall ineligible family; this new
 # projected floor / visible low case-front geometry family is independently preregistered.
 from pathlib import Path
 prior=Path('/tmp/localmart-XFX12-S128-V2-actual')
 prev=json.loads((prior/'source-mask-receipt.json').read_text());assert prev['terminal']=='HOLD_S128_V2_SOURCE_MASKS' and [k for k,v in prev['gates'].items()if not v]==['edge-floor']
 assert hashlib.sha256((prior/'source-masks.npz').read_bytes()).hexdigest()==prev['sourceFieldSHA']
 with np.load(prior/'source-masks.npz',allow_pickle=False) as old:
  assert np.array_equal(ids,old['owner']) and np.array_equal(pos,old['positions']) and np.array_equal(norm,old['normals'])
  assert all(np.array_equal(arr[k],old[k]) for k in arr)
 oldFloor=arr.pop('edge-floor');arr['prior-edge-floor-wall']=oldFloor;priorFloor={'count':counts.pop('edge-floor'),'historicalSignedDN':counts.pop('reference-floor'),'gate':gates.pop('edge-floor'),'referenceGate':gates.pop('reference-floor')};assert priorFloor['count']==12 and not priorFloor['gate']
 diag=json.loads(Path('/tmp/localmart-XFX12-S128-V3-diagnosis/diagnosis.json').read_text())
 allrows=[]
 for i in range(1,6):
  sid='fixture|fx-mart-chilled'+str(i);n='Batch_body'+(''if i==1 else'.%03d'%(i-1));hits=[k for k,v in nameby.items()if v==n and roleby[k]==sid];assert len(hits)==1
  rows=[]
  for y in range(3,356):
   for x in range(3,636):
    q=int(ids[y,x]);j=int(ids[y+1,x])
    if q!=hits[0] or nameby.get(j)!='Shell_Floor':continue
    if any(ids[y+k,x]!=q for k in [-3,-2,-1,0])or any(ids[y+k,x]!=j for k in [1,2,3,4]):continue
    if abs(pos[y+1,x,2])>.0001 or not(0<=pos[y,x,2]<=.1):continue
    rows.append((x,y,0,1))
  E=np.array(rows,np.int32).reshape(-1,4);assert len(E)==diag['newFamily'][n]['count'] and np.array_equal(E[:,:2],np.array(diag['newFamily'][n]['points'])[:,:2].astype('i4'))
  x,y,dx,dy=E.T;sg=float(np.median(A[y+3*dy,x+3*dx]-A[y-2*dy,x-2*dx]));k='base-floor-'+str(i);arr['edge-'+k]=E;counts['edge-'+k]=len(E);gates['edge-'+k]=len(E)>=20;gates['reference-'+k]=abs(sg)>=3;counts['reference-'+k]=sg;allrows.extend(rows)
 E=np.array(allrows,np.int32);assert len(E)==151
 arr['edge-base-floor']=E;counts['edge-base-floor']=len(E);gates['edge-base-floor']=len(E)>=30
 x,y,dx,dy=E.T;sg=float(np.median(A[y+3*dy,x+3*dx]-A[y-2*dy,x-2*dx]));counts['reference-base-floor']=sg;gates['reference-base-floor']=abs(sg)>=3
 for typ in ['metal','glass']:
  chosen=[i for i,s in enumerate(specs)if cat(i)=='chilled' and ((s['metallic'] is not None and s['metallic']>=.25)if typ=='metal'else(s['transmission'] is not None and s['transmission']>0))]
  sel=np.isin(ids,chosen);arr['optical-'+typ]=sel;counts['optical-'+typ]=int(sel.sum());gates['optical-'+typ]=not chosen or counts['optical-'+typ]>=30
 np.savez_compressed(out/'source-masks.npz',owner=ids,positions=pos,normals=norm,**arr)
 rec={'terminal':'PASS_S128_V3_SOURCE_MASKS'if all(gates.values())else'HOLD_S128_V3_SOURCE_MASKS','priorV2FloorWallHold':priorFloor,'gates':gates,'counts':counts,'materials':specs,'triangles':len(ts),'resolution':[W,H],'sourceFieldSHA':hashlib.sha256((out/'source-masks.npz').read_bytes()).hexdigest()}
 (out/'source-mask-receipt.json').write_text(json.dumps(rec,indent=2)+'\n')
 assert all(gates.values()),rec['terminal']+' '+str([k for k,v in gates.items()if not v])
