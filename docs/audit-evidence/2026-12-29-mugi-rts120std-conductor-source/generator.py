#!/usr/bin/env python3
"""Exact source MUGI RTS-120STD worktop conductor classification CG-only candidate.
No native mutation, no manufacturer photometry, no physical finish certification."""
import argparse,pathlib,struct,json,hashlib,collections
P=pathlib.Path;H=lambda b:hashlib.sha256(b).hexdigest()
SOURCE=P('/tmp/offline-cg-result-mugi-current1255-bl039-cg-link-v1/worker/offline-diagnostic.glb')
PIN='c8c44ef824794604fc908ff4bee1be57892c54fe4307a571ff729ff746cc9b09'
def parse(b):
 assert struct.unpack_from('<4sII',b)==(b'glTF',2,len(b));n,k=struct.unpack_from('<I4s',b,12);assert k==b'JSON' and n%4==0
 j=json.loads(b[20:20+n]);sz,k=struct.unpack_from('<I4s',b,20+n);assert k==b'BIN\0' and 28+n+sz==len(b)
 return j,b[28+n:]
a=SOURCE.read_bytes();assert H(a)==PIN
j,bin=parse(a);nodes=j['nodes'];m=j['materials'][230]
root=nodes[912];top=nodes[919];u=root['extras']
assert u['selectableId']=='fixture-fictional-bakery-mugi-20261227-cold' and u['importedAssetVerifiedSha256']=='3bd7ec16ccb22a82d1ad1f3895ce6d2933549f211ad61bd8daec112424c63e83'
assert u['importedAssetSourceSizeMm']=={'width':1200,'height':800,'depth':450} and u['importedAssetRenderedTriangleCount']==4312
assert nodes[915]['children']==[916,917,918,919]and top['extras']['assetRole']=='worktop' and top['extras']['selectableId']==u['selectableId']
assert m=={'pbrMetallicRoughness':{'baseColorFactor':[0.49000000953674316,0.5299999713897705,0.550000011920929,1],'metallicFactor':0.7799999713897705,'roughnessFactor':0.3499999940395355},'doubleSided':True,'name':'Satin stainless top','extras':{'sharedResource':True}}
uses=[(i,p)for i,o in enumerate(nodes)if 'mesh'in o for p in j['meshes'][o['mesh']]['primitives']if p.get('material')==230]
assert len(uses)==1 and uses[0][0]==919
p=uses[0][1];pos=j['accessors'][p['attributes']['POSITION']];tris=j['accessors'][p['indices']]['count']//3
assert tris==188 and top['mesh']==851 and len(j['meshes'][851]['primitives'])==1
assert pos['min']==[-0.6000000238418579,0.7599999904632568,-0.22499999403953552] and pos['max']==[0.6000000238418579,0.7999999523162842,0.22499999403953552]
assert all(x.get('material')!=230 for o in nodes[916:919]for x in j['meshes'][o['mesh']]['primitives'])
# Stainless plate is modeled as a conductor. Only class interpretation changes,
# not measured finish, color, roughness, optical constants, source geometry or light.
m['pbrMetallicRoughness']['metallicFactor']=1
jb=json.dumps(j,separators=(',',':'),ensure_ascii=False,allow_nan=False).encode();jb+=b' '*(-len(jb)%4)
payload=struct.pack('<I4s',len(jb),b'JSON')+jb+struct.pack('<I4s',len(bin),b'BIN\0')+bin
b=struct.pack('<4sII',b'glTF',2,12+len(payload))+payload
q,b2=parse(b);assert b2==bin and q==j
q['materials'][230]['pbrMetallicRoughness']['metallicFactor']=0.7799999713897705
assert q==parse(a)[0]
r=dict(terminal='PASS_STATIC_RTS120STD_WORKTOP_CONDUCTOR_CLASS_ONLY',sourceSHA=PIN,candidateSHA=H(b),sourceBytes=len(a),candidateBytes=len(b),owner=u['selectableId'],assetSHA=u['importedAssetVerifiedSha256'],materialIndex=230,nodeIndex=919,meshIndex=851,role='worktop',targetTriangles=tris,delta={'metallicFactor':[0.7799999713897705,1]},BINExact=True,otherJSONExact=True,sourceGeometryExact=True,sourceAppearanceUnverified=True,manufacturerFinishUnverified=True,rendererAdmission=False,nativeAdmission=False,scope='CG-only idealized uncoated stainless conductor interpretation. Manufacturer material class confirmed, no measured BRDF/finish/optical constants.')
ap=argparse.ArgumentParser();ap.add_argument('--write-dir',type=P);o=ap.parse_args().write_dir
if o:
 assert str(o).startswith('/tmp/') and not o.exists();o.mkdir()
 (o/'private-rts120std-conductor.glb').write_bytes(b);(o/'receipt.json').write_text(json.dumps(r,indent=2)+'\n')
print(json.dumps(r,indent=2))
