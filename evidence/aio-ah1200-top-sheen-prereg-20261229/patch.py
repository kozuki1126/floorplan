"""Exact JSON numeric token roughness-only derivative, no Blender."""
import json,struct,hashlib,copy,sys
from pathlib import Path
ROOT=Path('/tmp/aio-ah1200-model/actual-NEW')
ASSET='aio-ah1200-serving-table-reference-UNADOPTED'
PINS={'near':('9259061ea57173aeaaf48d517beacedc645c46931c5d6bb1933772de6d3efe20',46700),'mid':('7ac483cad173e462d189304c9629cd95ee01c3989b30a72118e4e53902abb816',34504),'far':('cf6a30dbefeb76f3780708fd1a125cf36bd1e9a23f177ebf3d66730368099e67',29120)}
A=0.3400000035762787;B=.24;old=b'0.3400000035762787';new=b'0.2400000000000000'
assert len(old)==len(new)
def sha(b):return hashlib.sha256(b).hexdigest()
def parse(b):
 magic,v,n=struct.unpack_from('<4sII',b);assert magic==b'glTF' and v==2 and n==len(b)
 l,k=struct.unpack_from('<I4s',b,12);assert k==b'JSON'
 j=json.loads(b[20:20+l]);q,k=struct.unpack_from('<I4s',b,20+l);assert k==b'BIN\0' and 28+l+q==len(b)
 return j,b[20:20+l],b[20+l:]
def patch(a,lod):
 assert (sha(a),len(a))==PINS[lod]
 j,jraw,bin=parse(a);d=copy.deepcopy(j)
 mats=[m for m in d['materials']if m['name']=='top'];assert len(mats)==1
 p=mats[0]['pbrMetallicRoughness'];assert p['roughnessFactor']==A
 p['roughnessFactor']=B
 assert jraw.count(old)==1
 off=20+jraw.index(old);out=a[:off]+new+a[off+len(old):]
 reread,jraw2,bin2=parse(out);assert reread==d and bin==bin2
 assert jraw2.replace(new,old,1)==jraw and out[:off]+old+out[off+len(old):]==a
 changed=[i for i,(x,y)in enumerate(zip(a,out))if x!=y];assert changed and all(off<=i<off+len(old)for i in changed)
 return out,{'lod':lod,'A_sha256':sha(a),'B_candidateSha256':sha(out),'A_bytes':len(a),'B_bytes':len(out),'BIN_chunkSHA256':sha(bin),'BIN_chunkByteExact':True,'allNonTargetJSONBytesExact':True,'allNonTargetParsedJsonExact':True,'onlyTopRoughnessChanged':True,'roughnessA':A,'roughnessB':B,'changedByteOffsets':changed,'geometryLODMaterialAssignmentUnchanged':True,'sourceFinishCertified':False}
if __name__=='__main__':
 out=None
 if len(sys.argv)>1:
  assert len(sys.argv)==3 and sys.argv[1]=='--write'
  out=Path(sys.argv[2]);assert not out.exists();out.mkdir(parents=True)
 rows=[]
 for lod in ('near','mid','far'):
  src=ROOT/(ASSET+'-'+lod+'.glb');raw,receipt=patch(src.read_bytes(),lod);rows.append(receipt)
  if out:(out/(ASSET+'-top-sheen-'+lod+'.glb')).write_bytes(raw)
 d={'status':'PASS_TOP_ROUGHNESS_PREFLIGHT'if out is None else'PASS_TOP_ROUGHNESS_CANDIDATE_BYTES','sourceProducer':'One exact JSON numeric token; all BIN bytes unchanged','officialFinishCalibrated':False,'candidateScope':'inferred polished/satin reflection reference, no brush or exact surface certification','writtenModels':bool(out),'rows':rows,'nativeAdmission':False,'visualAdmission':False}
 if out:(out/'material-derivative-receipt.json').write_text(json.dumps(d,indent=2)+'\n')
 print(json.dumps(d,indent=2))
