"""Pure CEIL1 CG-only intact powder coat dielectric factor candidate. No native/registration changes."""
import pathlib,json,struct,hashlib,argparse,copy
P=pathlib.Path;H=lambda b:hashlib.sha256(b).hexdigest()
A='53f97f966f79e120da14a54c94ea6d3b676e07988eada0f6c7cc5a08ca3e72ab'
def need(x,m):
 if not x:raise ValueError(m)
def main():
 p=argparse.ArgumentParser();p.add_argument('--raw',type=P,required=True);p.add_argument('--output',type=P);p.add_argument('--explicit-cg-only',action='store_true');a=p.parse_args();need(a.explicit_cg_only,'explicit independent CG scope')
 b=a.raw.read_bytes();need(H(b)==A,'exact CEIL1 private source');magic,ver,length=struct.unpack_from('<4sII',b);need((magic,ver,length)==(b'glTF',2,len(b)),'GLB')
 l,k=struct.unpack_from('<I4s',b,12);need(k==b'JSON','JSON');g=json.loads(b[20:20+l]);bl,bk=struct.unpack_from('<I4s',b,20+l);need(bk==b'BIN\0' and len(b)==28+l+bl,'raw BIN');bin=b[28+l:]
 v=copy.deepcopy(g);parents={c:i for i,n in enumerate(g['nodes'])for c in n.get('children',[])}
 def owner(i):
  while True:
   n=g['nodes'][i];o=n.get('extras',{}).get('selectableId')
   if o:return o
   if i not in parents:return None
   i=parents[i]
 prefix='fixture-fictional-cafe-morning-light-seat';want={224:{prefix+str(i)+'-c'+str(j)+k for i in range(4)for j in range(2)for k in ('n','s')},228:{prefix+str(i)+'-t'for i in range(4)}};rows={224:[],228:[]}
 for i,n in enumerate(g['nodes']):
  if 'mesh'not in n:continue
  for q in g['meshes'][n['mesh']]['primitives']:
   mi=q['material']
   if mi not in rows:continue
   t=g['accessors'][q['indices']]['count']//3;rows[mi].append(dict(node=i,owner=owner(i),triangles=t,name=n.get('name')))
 for mi,nm,tri in [(224,'Black powder coated steel',760),(228,'Black powder-coated steel',1504)]:
  rr=rows[mi];need(len(rr)==len(want[mi]) and set(q['owner']for q in rr)==want[mi] and all(q['triangles']==tri for q in rr),'exact dedicated source users')
  m=g['materials'][mi];need(m['name']==nm and m['pbrMetallicRoughness']['metallicFactor']==.11999999731779099,'original factor')
  v['materials'][mi]['pbrMetallicRoughness']['metallicFactor']=0
 restored=copy.deepcopy(v)
 for mi in rows:restored['materials'][mi]['pbrMetallicRoughness']['metallicFactor']=g['materials'][mi]['pbrMetallicRoughness']['metallicFactor']
 need(restored==g,'only two chosen scalar material fields changed')
 j=json.dumps(v,separators=(',',':'),ensure_ascii=False).encode();j+=b' '*((-len(j))%4);out=struct.pack('<4sII',b'glTF',2,28+len(j)+len(bin))+struct.pack('<I4s',len(j),b'JSON')+j+struct.pack('<I4s',len(bin),b'BIN\0')+bin
 if a.output:
  need(not a.output.exists(),'fresh candidate')
  with a.output.open('xb')as f:f.write(out)
 print(json.dumps(dict(terminal='PASS_PURE_CEIL1_POWDER_COAT_TWO_EXISTING_SCALARS_ONLY',sourceSHA=A,candidateSHA=H(out),candidateBytes=len(out),originalBINExact=True,BINSHA=H(bin),sourceUserCounts={str(k):len(z)for k,z in rows.items()},sourceTriangleCounts={str(k):sum(q['triangles']for q in z)for k,z in rows.items()},sourceUsers=rows,changes={'224.metallicFactor':[.11999999731779099,0],'228.metallicFactor':[.11999999731779099,0]},scope='CG-only original intact opaque coating interpretation; no visual/product calibration/operation/registry/native export claim.'),indent=2))
if __name__=='__main__':main()
