"""Pure CG-only coverage-semantic derivative: two native window panes only. No native/ordinary export."""
import json,hashlib,pathlib,struct,argparse,copy
P=pathlib.Path;H=lambda b:hashlib.sha256(b).hexdigest()
SRC='88ba7c09f2f5820cac7f1ffb84ff758eb904099a9132c6bcd7a6124c9d8defc0'
T={168:179,170:187}
def parse(b):
 assert struct.unpack_from('<4sII',b)==(b'glTF',2,len(b));i=12;cs={}
 while i<len(b):
  n,k=struct.unpack_from('<I4s',b,i);i+=8;assert k not in cs and n%4==0 and i+n<=len(b);cs[k]=b[i:i+n];i+=n
 assert i==len(b) and set(cs)=={b'JSON',b'BIN\0'}
 return json.loads(cs[b'JSON']),cs[b'BIN\0']
def emit(j,b):
 x=json.dumps(j,separators=(',',':'),ensure_ascii=False).encode();x+=b' '*(-len(x)%4);assert len(b)%4==0
 return struct.pack('<4sII',b'glTF',2,28+len(x)+len(b))+struct.pack('<I4s',len(x),b'JSON')+x+struct.pack('<I4s',len(b),b'BIN\0')+b
def derivative(raw):
 assert H(raw)==SRC
 j,BIN=parse(raw);q=copy.deepcopy(j);rows=[]
 for i,node in T.items():
  a=j['materials'][i];v=q['materials'][i];assert a['name']=='透明ガラス' and a['extras']['materialDefinitionId']=='mat_glass_clear'and a['alphaMode']=='BLEND'
  p=a['pbrMetallicRoughness'];assert p['baseColorFactor']==[.5209955731953768,.8069522576650873,.85499260812105,.28]and p['metallicFactor']==0 and p['roughnessFactor']==.12 and 'baseColorTexture'not in p
  assert a['extensions']['KHR_materials_transmission']['transmissionFactor']==.9047999999999999 and a['extensions']['KHR_materials_volume']==dict(thicknessFactor=.025,attenuationDistance=3.2,attenuationColor=[.48514994004665124,.7304607400847158,.6938717612856897])
  owners=[k for k,n in enumerate(j['nodes'])if 'mesh'in n and any(p.get('material')==i for p in j['meshes'][n['mesh']]['primitives'])];assert owners==[node]
  mesh=j['meshes'][j['nodes'][node]['mesh']];assert len(mesh['primitives'])==1 and j['accessors'][mesh['primitives'][0]['indices']]['count']==36
  v['alphaMode']='OPAQUE';v['pbrMetallicRoughness']['baseColorFactor'][3]=1
  rows.append(dict(materialIndex=i,nodeIndex=node,coverageModeBefore='BLEND',coverageModeAfter='OPAQUE',alphaBefore=.28,alphaAfter=1,transmissionUnchanged=.9047999999999999,roughnessUnchanged=.12,volumeThicknessUnchanged=.025,role='native opening glazing only'))
 b=emit(q,BIN);d,b2=parse(b);assert b2==BIN and d==q
 for i,node in T.items():
  d['materials'][i]['alphaMode']='BLEND';d['materials'][i]['pbrMetallicRoughness']['baseColorFactor'][3]=.28
 assert d==j
 return b,dict(terminal='PASS_PURE_CG_GLASS_FULL_COVERAGE_DERIVATIVE_SOURCE_ONLY',scope='CG-only comparison derivative of original design preview coverage semantics; no actual Blender import/render/physical glass calibration, optical or construction approval. Door/pane geometry/native/ordinary export/lighting unchanged; prior visual HOLD.',sourceRawSHA256=SRC,candidateSHA256=H(b),sourceBytes=len(raw),candidateBytes=len(b),rawBinSHA256=H(BIN),rawBinSame=True,allOtherFieldsExact=True,materialChanges=rows,sourceCoverageRationale='Khronos KHR_materials_transmission separates optical transmission from alpha-as-coverage; whole-pane solid geometry has no cutout/alpha image; full coverage represents alternative CG semantics, not actual glass specification.',sourceSpecUrl='https://github.com/KhronosGroup/glTF/blob/main/extensions/2.0/Khronos/KHR_materials_transmission/README.md',rendered=False)
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('--raw',type=P,required=True);p.add_argument('--output',type=P);p.add_argument('--explicit-cg-only',action='store_true');a=p.parse_args()
 b,r=derivative(a.raw.read_bytes())
 if a.output:
  assert a.explicit_cg_only and not a.output.exists() and a.output.resolve()!=a.raw.resolve();a.output.write_bytes(b);assert H(a.output.read_bytes())==r['candidateSHA256']
 print(json.dumps(r,ensure_ascii=False,indent=2))
