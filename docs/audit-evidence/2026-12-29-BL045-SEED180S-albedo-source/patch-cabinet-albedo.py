#!/usr/bin/env python3
"""Closed SEED-180S V1 source-bound cabinet-only CG albedo diagnostic.
No texture, no geometry, no native or assembly writes. Root-authorized fresh
output only; no actual photo color measurement or finish certification.
"""
import hashlib,json,struct,sys,pathlib,copy
A,O=map(pathlib.Path,sys.argv[1:3])
assert A.is_dir() and not A.is_symlink() and not O.exists() and A.resolve()!=O.resolve()
def sha(b):return hashlib.sha256(b).hexdigest()
rawReceipt=(A/'raw-verification.json').read_bytes()
assert sha(rawReceipt)=='ced495255b9bf940db3737479074bc516cdd24ddf238991cf15733a65deed567'
r=json.loads(rawReceipt);assert r['terminal']=='SEED180S_CLOSED_EMPTY_RAW_GEOMETRY_REFERENCE_PASS_ONLY'
expected={
 'near':'940028285960950a8e828e5e4ba37b63e3ad7fc7b7d53791643a3795c230dbf6',
 'mid':'f3cb8f5c986b2b22ecfba02055e121de702f97f4545cb930a47357613e41d1e1',
 'far':'bd44157adae191f8424c9269e1883e1cb449ad72d6214e210663df90aa03664b'}
material='SEED_natural_brown_wood_estimate'
old=[0.4099999964237213,0.23499999940395355,0.10499999672174454,1]
new=[0.2665,0.15275,0.06825,1]
prefix=b'"name":"SEED_natural_brown_wood_estimate","pbrMetallicRoughness":{"baseColorFactor":'
old_token=prefix+b'[0.4099999964237213,0.23499999940395355,0.10499999672174454,1]'
new_token=prefix+b'[0.2665,0.15275,0.06825,1]'
def unpack(b):
 assert struct.unpack_from('<4sII',b)==(b'glTF',2,len(b))
 n,t=struct.unpack_from('<I4s',b,12); assert t==b'JSON' and n%4==0
 text=b[20:20+n];size,tag=struct.unpack_from('<I4s',b,20+n)
 assert tag==b'BIN\0' and size%4==0 and 28+n+size==len(b)
 chunk=b[20+n:];return text,json.loads(text),chunk
rows=[];outputs=[]
for lod,tri,draw in [('near',716,4),('mid',588,4),('far',476,3)]:
 f=A/('aichi-seed180s-naturalbrown-closed-empty-reference-'+lod+'.glb')
 assert f.is_file() and not f.is_symlink()
 a=f.read_bytes();assert sha(a)==expected[lod]
 rr=next(x for x in r['rows'] if x['lod']==lod)
 assert rr['sha256']==sha(a) and rr['triangles']==tri and rr['draws']==draw and len(rr['boxes'])==14
 jt,j,binchunk=unpack(a);assert len(j['materials'])==draw and not j.get('images') and not j.get('textures')
 found=[i for i,x in enumerate(j['materials']) if x['name']==material];assert len(found)==1
 i=found[0];m=j['materials'][i];assert m['pbrMetallicRoughness']['baseColorFactor']==old and m['pbrMetallicRoughness']['metallicFactor']==0
 users=[n['name'] for n in j['nodes'] if any(p.get('material')==i for p in j['meshes'][n['mesh']]['primitives'])]
 assert users==['SEED_closed_cabinet_and_panels']
 assert jt.count(old_token)==1 and new_token not in jt
 # Preserve every existing JSON source byte other than one literal and required
 # trailing GLB JSON alignment spaces. BIN length+tag+payload preserved exactly.
 core=jt.rstrip(b' ');assert jt[len(core):]==b' '*(len(jt)-len(core))
 modified=core.replace(old_token,new_token,1);padded=modified+b' '*((-len(modified))%4)
 assert modified.replace(new_token,old_token,1)==core
 b=struct.pack('<4sII',b'glTF',2,20+len(padded)+len(binchunk))+struct.pack('<I4s',len(padded),b'JSON')+padded+binchunk
 bt,bj,bc=unpack(b);assert bc==binchunk
 want=copy.deepcopy(j);want['materials'][i]['pbrMetallicRoughness']['baseColorFactor']=new
 assert bj==want and len(b)<=1048576
 # All physical geometry and all other material attributes/JSON raw bytes exact.
 assert all(j[k]==bj[k] for k in j if k!='materials')
 outputs.append((f.name,b));rows.append({'lod':lod,'sourceSha256':sha(a),'derivedSha256':sha(b),'trianglesUnchanged':tri,'drawsUnchanged':draw,'boxGeometryUnchanged':14,'allBinChunkByteExact':True,'allJsonExceptOneLiteralByteExact':True,'targetMaterialIndex':i,'users':users,'bytes':len(b)})
# Only after all three sources/payloads verified do we create separate output.
O.mkdir(parents=True)
for name,b in outputs:(O/name).write_bytes(b)
assert all(sha((O/n).read_bytes())==sha(b) for n,b in outputs)
assert all(sha((A/n).read_bytes())==expected[row['lod']] for (n,b),row in zip(outputs,rows))
(O/'receipt.json').write_text(json.dumps({'terminal':'SEED180S_CABINET_ALBEDO_CG_ONLY_BYTE_PRESERVATION_PASS','sourceRawReceiptSha256':sha(rawReceipt),'candidateScriptSha256':sha(pathlib.Path(__file__).read_bytes()),'baseline':'historical original V1, not door V2','manufacturerFinishClass':'natural brown; physical finish and wood species unverified','oldLinearBaseColor':old,'candidateLinearBaseColor':new,'candidateMultiplierFromAuthoredValues':0.65,'measuredAlbedo':False,'changed':'one cabinet material RGB only, no texture/roughness/metallic/alpha or geometry changes','physicalAdmission':False,'nativeAdmission':False,'registration':False,'placement':False,'rows':rows},indent=2)+'\n')
