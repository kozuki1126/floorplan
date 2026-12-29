"""Read-only direct original GLB BIN accessor/material vs all actual import proof files."""
from pathlib import Path
import struct,json,hashlib
D=Path(__file__).parent
W=Path('/workspace/scratch/ccdb7c42ce26/floorplan-builtin-external-delivery-v1-rebased1427-work')
V=W/'raw-v5-transport-only'
def h(b):return hashlib.sha256(b).hexdigest()
p=json.loads((D/'glb-reference-pin-v2.json').read_text());raw=(W/'candidate-private/src/assets/builtin'/p['file']).read_bytes()
assert len(raw)==p['bytes'] and h(raw)==p['sha256']
magic,version,total,n,kind=struct.unpack_from('<5I',raw,0);assert [magic,version,total,kind]==[0x46546c67,2,len(raw),0x4e4f534a]
j=json.loads(raw[20:20+n]);bl,bkind=struct.unpack_from('<2I',raw,20+n);assert bkind==0x004e4942;bin=raw[28+n:28+n+bl]
assert len(j['meshes'])==len(j['materials'])==4 and not j.get('textures') and not j.get('images')
sizes={5126:(4,'Float32Array'),5123:(2,'Uint16Array'),5125:(4,'Uint32Array'),5121:(1,'Uint8Array')}; arity={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}
def accessor(i):
 a=j['accessors'][i];v=j['bufferViews'][a['bufferView']]; sz,component=sizes[a['componentType']]; item=arity[a['type']];assert not a.get('sparse') and v.get('byteStride',sz*item)==sz*item
 start=v.get('byteOffset',0)+a.get('byteOffset',0);end=start+sz*item*a['count'];assert end<=v.get('byteOffset',0)+v['byteLength']
 return {'count':a['count'],'component':component,'sha256':h(bin[start:end])},item,a.get('normalized',False)
paths=[V/('glb-'+m)/'import-proof.json'for m in ['A0','B','A1']]
b=[f.read_bytes()for f in paths];assert b[0]==b[1]==b[2]
q=json.loads(b[0]);assert q['source']==p['sha256'] and q['sourcePreset']==p['presetId'] and q['sourceLOD']=='near' and q['sourceBytes']==len(raw)
r=[json.loads((x.parent/'receipt.json').read_text())for x in paths];assert [x['injectedExternalFetches']for x in r]==[0,1,0] and all(x['actualModelReads']==1 and x['nativeDataUnchanged'] and x['proofSHA']==h(b[0])for x in r)
actual={m['name']:m for m in q['meshRows']};checks=[];tri=0
for node in j['nodes']:
 if 'mesh'not in node:continue
 key=node['name'].replace(' ','_');m=actual[key];pr=j['meshes'][node['mesh']]['primitives'];assert len(pr)==1;pr=pr[0]
 attrs={a['name']:a for a in m['attributes']};assert set(attrs)=={x.lower()for x in pr['attributes']}
 for k,i in pr['attributes'].items():
  x,item,norm=accessor(i);assert attrs[k.lower()]=={'name':k.lower(),'itemSize':item,'normalized':norm,**x};checks.append([key,k,x['sha256']])
 ix,item,norm=accessor(pr['indices']);assert item==1 and not norm and m['index']==ix;tri+=ix['count']//3;checks.append([key,'INDEX',ix['sha256']])
 material=j['materials'][pr['material']];s=material['pbrMetallicRoughness'];a=m['materials'];assert len(a)==1;a=a[0];assert a['name']==material['name'] and a['rgba']==s['baseColorFactor'] and a['metalness']==s['metallicFactor'] and a['roughness']==s['roughnessFactor'] and a['side']==(2 if material.get('doubleSided')else 0)
assert len(checks)==12 and tri==q['triangleCount']==1308
assert q['ownerIdentity']['importedAssetVerifiedSha256']==p['sha256'] and q['ownerIdentity']['importedAssetVerifiedPresetId']==p['presetId'] and q['ownerIdentity']['importedAssetReferenceSlatPanelGapMm']==1.2 and q['ownerIdentity']['importedAssetReferenceSlatPanelVisualWidthsMm']==[348.8,348.8] and q['ownerIdentity']['importedAssetReferenceWorktopSheetThicknessMm']==1.2
out={'terminal':'INDEPENDENT_V5_RAW_SOURCE_BIN_AND_ACTUAL_IMPORT_ABA_EXACT','proofSHA':h(b[0]),'originalRawSHA':h(raw),'originalRawBytes':len(raw),'decodedAccessorBytesExact':len(checks),'exactAccessorHashRows':checks,'decodedMaterialsScalarExact':4,'decodedTriangles':tri,'assetOwnerFractionalMetadataPreserved':True,'injectedExternalFetches':[0,1,0],'nativeDataUnchanged':True,'actualBrowser':False,'actualNetwork':False,'fixtureOnlyGlb':'HOLD_GENERIC_ARTIFACT_AUDIT','wholeTexturedSceneGlb':'HOLD_CANVAS_UNAVAILABLE'}
o=D/'independent-v5-source-import-actual.json';assert not o.exists();o.write_text(json.dumps(out,indent=2)+'\n');print(json.dumps(out))
