import hashlib,json,tarfile,struct,base64,io
from pathlib import Path
R=Path('.').resolve();L=R.parent.parent
def sh(b):return hashlib.sha256(b).hexdigest()
m=json.loads((R/'manifest.json').read_bytes());c=json.loads((R/'connected-paths.json').read_text());parts=[]
for p in m['chunks']:
 b=(R/p['path']).read_bytes();assert sh(b)==p['sha256'] and len(b)==p['bytes'];parts.append(b)
arc=base64.b64decode(b''.join(parts),validate=True);assert len(arc)==m['bytes'] and sh(arc)==m['sha256'] and arc==(R.parent/'generated-HOLD-exact.tar.gz').read_bytes()
rows=[];glbs=[];meta=[];blend=None
with tarfile.open(fileobj=io.BytesIO(arc),mode='r:gz')as t:
 entries=[x for x in t.getmembers()if x.isfile()]
 assert len(entries)==len(m['members'])==10 and len(set(x.name for x in entries))==10
 for x,y in zip(entries,m['members']):
  assert x.name==y['path'];b=t.extractfile(x).read();assert sh(b)==y['sha256'] and len(b)==y['bytes'] and b==(L/x.name).read_bytes();rows.append({**y,'connectedByteExact':True})
  if x.name.endswith('.glb'):
   magic,ver,size=struct.unpack_from('<4sII',b);n,k=struct.unpack_from('<I4s',b,12);bn,bt=struct.unpack_from('<I4s',b,20+n);j=json.loads(b[20:20+n]);assert magic==b'glTF' and ver==2 and size==len(b) and k==b'JSON'and bt==b'BIN\0' and 28+n+bn==size and len(j['meshes'])==4 and len(j['nodes'])==5;glbs.append({'path':x.name,'sha256':sh(b),'glbHeaderValid':True,'fourMeshes':True,'assetId':j['nodes'][-1]['extras']['assetId'],'lod':j['nodes'][-1]['extras']['lod']})
  if x.name.endswith('.json') and x.name.startswith('actual-NEW/'):
   q=json.loads(b);assert q['sku']=='S-202A/BW1' and q['nominalMm']==[560,460,630] and not q['nativeAdmission'] and not q['functionalDrainage'];meta.append({'path':x.name,'sha256':sh(b),'lod':q['lod'],'nominalMm':q['nominalMm']})
  if x.name.endswith('.blend'):
   assert b[:7]==b'BLENDER';blend={'path':x.name,'sha256':sh(b),'header':b[:12].decode('ascii')}
  if x.name=='continuation-prereg/run-verify-only.py':assert b==(R/'run-verify-only.py').read_bytes()
  if x.name=='actual-run/run-receipt.json':assert b==(R/'run-receipt.json').read_bytes()
assert set(x['lod']for x in glbs)==set(x['lod']for x in meta)=={'near','mid','far'} and blend
receipt=json.loads((R/'run-receipt.json').read_bytes());assert receipt['status']=='HOLD' and receipt['rows'][0]['actualExit']==0 and receipt['rows'][1]['status']=='HOLD_RESOURCE_PRE_GATE' and receipt['rows'][1]['initialMemAvailableKiB']==4979128
q={'status':'PASS_REMOTE_ARCHIVE_ROUNDTRIP_GENERATED_RAW_NOT_RUN','commit':c['commit'],'connected7PathRows':c['rows'],'archiveSHA256':sh(arc),'archiveBytes':len(arc),'members':rows,'GLBHeaderAuditOnly':glbs,'metadata':meta,'blend':blend,'generationExit':0,'independentRawValidation':'HOLD_RESOURCE_PRE_GATE_NOT_EXECUTED','actualVerifierPreGateKiB':4979128,'minimumRequiredKiB':5000000,'visualAdmission':False,'nativeAdmission':False,'physicalSupport':False}
(R/'postcommit-receipt.json').write_text(json.dumps(q,indent=2)+'\n')
print(q['status'],len(rows),sh(arc),blend)
