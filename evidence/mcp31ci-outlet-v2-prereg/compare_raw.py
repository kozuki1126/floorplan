"""Independently compare all actual V2 vs old raw oriented triangles, normals, material roles.
Usage: python -B compare_raw.py OLD_ACTUAL NEW_ACTUAL
"""
import sys,hashlib,json,struct,collections,math
from pathlib import Path
OLD='star-mcprint3-MCP31CI-BK-JP-CLOSED-OFF-REFERENCE-UNADOPTED'
NEW='star-mcprint3-MCP31CI-BK-JP-CLOSED-OFF-OUTLET-ROLE-V2-UNADOPTED'
PINS={'near':'acbe742ac6710e0e8a79e2c147ccac205daa2ad612631bbb0117c9fec10c4aec','mid':'3efff97b0dafa3cdf8994a4c6baed7ecd1ce51d0b60b79305e3e2e7c0d26a8fa','far':'30f2ca8090a340d886646865081bd0b5de4ccd62e89618bfa0424b87c4c2d25c'}
N={'near':1392,'mid':816,'far':472};M={'near':38,'mid':22,'far':14}
sha=lambda b:hashlib.sha256(b).hexdigest()
def read(p):
 b=p.read_bytes();assert b[:4]==b'glTF'and struct.unpack_from('<II',b,4)==(2,len(b))
 n,t=struct.unpack_from('<II',b,12);assert t==0x4e4f534a;d=json.loads(b[20:20+n]);m,t=struct.unpack_from('<II',b,20+n);assert t==0x004e4942 and 28+n+m==len(b);data=b[28+n:]
 def acc(i):
  a=d['accessors'][i];v=d['bufferViews'][a['bufferView']];assert not a.get('sparse')
  f='<'+{5126:'f',5123:'H',5125:'I',5121:'B'}[a['componentType']]*{'SCALAR':1,'VEC3':3}[a['type']];sz=struct.calcsize(f);stride=v.get('byteStride',sz);o=v.get('byteOffset',0)+a.get('byteOffset',0)
  return [struct.unpack_from(f,data,o+k*stride)for k in range(a['count'])]
 T={}
 for node in d['nodes']:
  assert node.get('translation',[0,0,0])==[0,0,0] and node.get('rotation',[0,0,0,1])==[0,0,0,1] and node.get('scale',[1,1,1])==[1,1,1]and 'matrix'not in node
  if 'mesh'not in node:continue
  for p in d['meshes'][node['mesh']]['primitives']:
   v=acc(p['attributes']['POSITION']);n=acc(p['attributes']['NORMAL']);ix=[i[0]for i in acc(p['indices'])];mat=d['materials'][p['material']]['name']
   for i in range(0,len(ix),3):
    tr=tuple((v[k],n[k])for k in ix[i:i+3]);key=min(tr[i:]+tr[:i]for i in range(3));assert key not in T;T[key]=mat
 mat={m['name']:m for m in d['materials']}
 return T,mat,sha(b)
a,b=map(Path,sys.argv[1:]);r=[]
oldr=json.loads((a/'raw-receipt.json').read_text());newr=json.loads((b/'raw-receipt.json').read_text())
assert oldr['terminal']=='PASS_RAW_MCP31CI_CLOSED_OFF_REFERENCE_ONLY_NOT_VISUAL_OR_ADOPTED' and newr['terminal']=='PASS_RAW_MCP31CI_OUTLET_ROLE_V2_NOT_VISUAL_OR_ADOPTED'
for lod in N:
 T,mat,sa=read(a/(OLD+'-'+lod+'.glb'));U,mb,sb=read(b/(NEW+'-'+lod+'.glb'));assert sa==PINS[lod]and len(T)==len(U)==N[lod]and T.keys()==U.keys() and mat==mb
 changed=[k for k in T if T[k]!=U[k]];assert len(changed)==M[lod]
 for k in changed:
  assert T[k]=='black_panel_recess'and U[k]=='charcoal_moulded_housing'
  vs=[(p[0]*1000,-p[2]*1000,p[1]*1000)for p,_ in k]
  assert all(abs(p[2]-100.7)<.001 or abs(p[2]-105.1)<.001 for p in vs)
  assert min(p[2]for p in vs)<101 and max(p[2]for p in vs)>105 and not all(abs(p[1]+61.5)<.001 for p in vs)
 x=next(z for z in oldr['records']if z['lod']==lod);y=next(z for z in newr['records']if z['lod']==lod)
 assert x['referenceRays']==y['referenceRays'] and x['actualRays']==y['actualRays'] and x['actualDraws']==y['actualDraws']==5 and x['actualGLBSHA']==sa and y['actualGLBSHA']==sb
 r.append(dict(lod=lod,oldSHA=sa,newSHA=sb,triangles=N[lod],changedMaterialTriangles=M[lod],unchangedMaterialTriangles=N[lod]-M[lod],allRawFloatPositionsNormalsExact=True,allPbrExact=True,allRaysExact=True))
print(json.dumps(dict(terminal='PASS_RAW_MCP31CI_OUTLET_ROLE_ONLY_MATERIAL_SCOPE',records=r,scope='Correct exterior vertical outlet-layer facets only; unchanged source geometry, controls, front outlet wall material, other facets and raw normals. Not visual/operation/adoption.'),indent=2))
