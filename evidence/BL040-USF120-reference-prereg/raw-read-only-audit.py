from pathlib import Path
import zipfile,hashlib,json,struct
P=Path('/workspace/scratch/ccdb7c42ce26/floorplan-recovered-repo/assets/pilots/hoshizaki-usf120at3-white-handle735-lower-closed-reference-v0.1.0-a0-candidate-visual-HOLD.zip')
H=lambda b:hashlib.sha256(b).hexdigest()
assert H(P.read_bytes())=='edd0c193e9107cfb04b235e49bd9668e83a398f188316eff25840a6fd4c47df7'
z=zipfile.ZipFile(P);result=[]
prior=z.read('raw/raw-verification-receipt.json');assert H(prior)=='14f96dd3de236a01f31c83f3ff17fa7fdc22426395d775f342c634b779dc674a'
r=json.loads(prior);assert r['status']=='RAW_GEOMETRY_PASS_ONLY'
for lod in ('near','mid','far'):
 name=f'raw/hoshizaki-usf120at3-white-handle735-lower-closed-reference-{lod}.glb'
 b=z.read(name);q=r['result'][lod];assert H(b)==q['sha256'] and len(b)==q['bytes']
 assert b[:4]==b'glTF' and struct.unpack_from('<II',b,4)==(2,len(b))
 n,t=struct.unpack_from('<II',b,12);assert t==0x4e4f534a;j=json.loads(b[20:20+n]);k,t=struct.unpack_from('<II',b,20+n);assert t==0x004e4942 and 28+n+k==len(b);buf=b[28+n:]
 assert not j.get('images') and not j.get('textures') and not j.get('animations') and len(j['nodes'])==6
 assert all(not any(key in nd for key in ('matrix','translation','rotation','scale')) for nd in j['nodes'])
 pts=[];tri=0;materials=[]
 for me in j['meshes']:
  for prim in me['primitives']:
   assert prim.get('mode',4)==4;tri+=j['accessors'][prim['indices']]['count']//3
   materials.append(j['materials'][prim['material']]['name'])
   a=j['accessors'][prim['attributes']['POSITION']];v=j['bufferViews'][a['bufferView']];assert a['componentType']==5126 and a['type']=='VEC3' and not a.get('sparse') and v['buffer']==0
   st=v.get('byteStride',12);off=v.get('byteOffset',0)+a.get('byteOffset',0)
   for i in range(a['count']):
    x,y,w=struct.unpack_from('<fff',buf,off+i*st);pts.append([1000*x,-1000*w,1000*y])
 lo=[min(q[i]for q in pts)for i in range(3)];hi=[max(q[i]for q in pts)for i in range(3)]
 assert max(abs(a-b)for a,b in zip(lo+hi,[-600,-385,0,600,350,1945]))<.001 and tri==q['triangles'] and len(materials)==5
 result.append({'lod':lod,'member':name,'bytes':len(b),'sha256':H(b),'triangles':tri,'draws':len(materials),'materials':materials,'actualModelLocalBoundsMm':[lo,hi],'actualModelLocalCenterYmm':(lo[1]+hi[1])/2})
print(json.dumps({'terminal':'USF120_PREEXISTING_RAW_BYTES_REFERENCE_RECHECK_PASS_ONLY','archiveSha256':H(P.read_bytes()),'priorFullRawReceiptSha256':H(prior),'actualLods':result,'scope':'Read existing private archive only. Rechecked actual binary positions, draw and triangles, prior full raw proof exact. Not new Blender model, not runtime loader, physical use or visual admission.'},indent=2))
