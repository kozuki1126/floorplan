"""W2 raw GLB material/UV inventory before Blender importer mapping.
Usage after W0 full raw gate: python -B pbr_inventory.py GLB RAW_RECEIPT
Optional --reference-only prints an explicitly old HOLD reference, never render authorization.
Read-only stdout JSON. No import/render/model edits.
"""
import sys,struct,json,hashlib
from pathlib import Path
from collections import Counter,defaultdict
g=Path(sys.argv[1]);receipt=Path(sys.argv[2]);ref='--reference-only' in sys.argv[3:]
H=lambda v:hashlib.sha256(v).hexdigest()
def need(v,m):
 if not v:raise RuntimeError('W2 HOLD: '+m)
raw=g.read_bytes();sha=H(raw);r=json.loads(receipt.read_text())
need(r.get('glbSha256',r.get('glbSHA'))==sha,'exact GLB raw receipt')
old='802450db1befdf8448bcc8f0aafab6ca4656645f9ef926f43c7e00f8159f05f6'
if not ref:need(sha!=old and r['terminal']=='RAW_DETAILED_EXPORT_FIXTURE_AND_AUTHORED_OPENING_PASS_ONLY' and r['fixtureCount']==30 and r['allNativeNear'],'corrected W0 full raw gate')
magic,version,length=struct.unpack_from('<4sII',raw,0);need(magic==b'glTF' and version==2 and length==len(raw),'GLB header')
chunks={};pos=12
while pos<len(raw):
 n,tag=struct.unpack_from('<I4s',raw,pos);pos+=8;need(tag not in chunks and pos+n<=len(raw),'chunk layout');chunks[tag]=raw[pos:pos+n];pos+=n
need(pos==len(raw) and b'JSON' in chunks and b'BIN\x00' in chunks,'GLB JSON/BIN')
j=json.loads(chunks[b'JSON']);binary=chunks[b'BIN\x00'];views=j['bufferViews'];images=j.get('images',[]);textures=j.get('textures',[]);materials=j.get('materials',[]);nodes=j['nodes'];meshes=j['meshes']
need(len(j.get('buffers',[]))==1 and 'uri' not in j['buffers'][0],'embedded buffer only')
imgrec=[]
for i,a in enumerate(images):
 need('bufferView' in a and 'uri' not in a,'embedded image')
 v=views[a['bufferView']];off=v.get('byteOffset',0);n=v['byteLength'];need(v['buffer']==0 and 0<=off<=off+n<=len(binary),'image view')
 imgrec.append({'index':i,'bufferView':a['bufferView'],'mimeType':a.get('mimeType'),'bytes':n,'sha256':H(binary[off:off+n])})
colors={'baseColorTexture','emissiveTexture','specularColorTexture','sheenColorTexture'}
def texture_refs(obj,path=''):
 result=[]
 if not isinstance(obj,dict):return result
 for k,v in obj.items():
  q=path+'.'+k if path else k
  if k.endswith('Texture') and isinstance(v,dict) and 'index' in v:
   idx=v['index'];need(0<=idx<len(textures),'texture index')
   t=textures[idx];need('source' in t and 0<=t['source']<len(imgrec),'unknown alternate texture source')
   transf=v.get('extensions',{}).get('KHR_texture_transform',{});uv=transf.get('texCoord',v.get('texCoord',0))
   result.append({'role':q,'textureIndex':idx,'sampler':t.get('sampler'),'image':imgrec[t['source']], 'expectedColorData':'sRGB' if k in colors else 'Non-Color','texCoord':uv,'transform':transf or None,'strength':v.get('scale',v.get('strength'))})
  elif isinstance(v,dict):result.extend(texture_refs(v,q))
 return result
matrec=[]
for i,a in enumerate(materials):
 refs=texture_refs(a);sig=H(json.dumps(a,sort_keys=True,separators=(',',':'),ensure_ascii=False).encode())
 matrec.append({'index':i,'name':a.get('name'),'signature':sig,'alphaMode':a.get('alphaMode','OPAQUE'),'doubleSided':a.get('doubleSided',False),'pbr':a.get('pbrMetallicRoughness',{}),'extensions':a.get('extensions',{}),'emissiveFactor':a.get('emissiveFactor'),'textures':refs,'vertexColorDependent':False})
seen=set();primitive_records=[];semantic_roots={};overlay=[];unmapped=[]
def walk(i,anc,fixture=None):
 need(i not in seen,'duplicate/cyclic scene node');seen.add(i);n=nodes[i];e=n.get('extras',{});name=n.get('name','')
 if e.get('selectableType')=='fixture' and e.get('selectableId'):
  fixture=e['selectableId'];need(fixture not in semantic_roots,'duplicate fixture semantic root')
  semantic_roots[fixture]={'nodeIndex':i,'name':name,'sourceAssetId':e.get('importedAssetId'),'sourceSHA':e.get('importedAssetVerifiedSha256'),'LOD':e.get('importedAssetVerifiedLod'),'scaleMicrounits':e.get('importedAssetUniformScaleMicrounits')}
 if e.get('selectableType')=='zone' and e.get('zoneId'):
  overlay.append({'nodeIndex':i,'name':name,'zoneId':e['zoneId'],'areaSqm':e.get('areaSqm'),'presentationSurface':e.get('presentationSurface',False),'class':'finish-proposal' if e.get('presentationSurface') else 'planning-overlay' if 'areaSqm' in e and name.startswith('Zone_') else 'unclassified'})
 if 'mesh' in n:
  mi=n['mesh']
  for pi,p in enumerate(meshes[mi]['primitives']):
   a=p.get('attributes',{});mat=p.get('material');need(mat is not None and 0<=mat<len(matrec),'unmapped material index')
   ref=matrec[mat];uvs=sorted({v['texCoord'] for v in ref['textures']})
   for uv in uvs:
    if 'TEXCOORD_'+str(uv) not in a:unmapped.append({'nodeIndex':i,'mesh':mi,'primitive':pi,'material':mat,'missing':'TEXCOORD_'+str(uv)})
   if 'COLOR_0' in a:ref['vertexColorDependent']=True
   primitive_records.append({'nodeIndex':i,'name':name,'parentIndices':anc,'fixtureId':fixture,'meshIndex':mi,'primitive':pi,'materialIndex':mat,'attributes':sorted(a.keys()),'requiredUV':uvs,'sourceOpeningId':e.get('sourceOpeningId'),'sourceWallId':e.get('sourceWallId'),'facadeRole':e.get('facadeRole')})
 for child in n.get('children',[]):walk(child,anc+[i],fixture)
for root in j['scenes'][j.get('scene',0)]['nodes']:walk(root,[])
need(len(seen)==len(nodes),'unreachable GLB nodes; source mapping requires explicit review')
need(len(semantic_roots)==30,'exact fixture semantic count')
groups=defaultdict(list)
for a in imgrec:groups[a['sha256']].append(a['index'])
result={'profile':'W2 raw shader mapping inventory only','scope':'old reference HOLD only' if ref else 'corrected W0 raw verified source inventory, no imported mapping or visual proof','glbSHA':sha,'rawReceiptSHA':H(receipt.read_bytes()),'extensionsUsed':j.get('extensionsUsed',[]),'extensionsRequired':j.get('extensionsRequired',[]),'nodeCount':len(nodes),'meshCount':len(meshes),'materials':matrec,'imageReferences':imgrec,'uniqueImageHashes':dict(groups),'textureCount':len(textures),'primitiveMappings':primitive_records,'fixtureRoots':semantic_roots,'zoneVisibilityCandidates':overlay,'missingRequiredUV':unmapped,'terminal':'HOLD_MISSING_REQUIRED_UV' if unmapped else 'RAW_PBR_INVENTORY_ONLY_NOT_IMPORTED_OR_VISUAL_PASS'}
print(json.dumps(result,ensure_ascii=False,separators=(',',':')))
sys.exit(2 if unmapped else 0)
