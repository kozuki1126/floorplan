"""Root-only restore exact five W5 reference qualification proofs and manifest from existing Git evidence."""
from pathlib import Path as P
import hashlib,json,subprocess,sys
H=lambda b:hashlib.sha256(b).hexdigest()
G=lambda b:hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()
D=P('/workspace/scratch/ccdb7c42ce26/floorplan-restored/docs/audit-evidence')
R=P('/tmp/w5-v4-orchestration-v1/restored')
O=P('/tmp/w5-private-presentation-reference-gate-v1-positive-fixture')
assert sys.argv[1:]==['root-authorized-w5-private-presentation-reference-positive-v1'] and not O.exists()
pins={'archive':'4731388b5216fdbea6ecd4a4b6afc2e5ccc48efc6c9e7953c5bd1e3b94ee83d7','native':'fbc1456089b1e93a2f6d0e686b2786abb4cb2ca394bd461a0540d9433307845b','originalSidecar':'81a7b8c26ba5b27dfb5e5417809b80ce6e13de28bc2efa7abd05a93a4db2a877','worker':'2fefca6159cd8e8e41d88b6f46ae39a2bf852d06d409c8d1e15cb6f8af23d7c3','supervisor':'8a929647b9042d90f65e889d784fed783c27df40383d8312553714a6c8c6a5d5'}
inputs={k:str(R/k)for k in pins};assert all(P(p).is_file()and not P(p).is_symlink()and H(P(p).read_bytes())==pins[k]for k,p in inputs.items())
job=P('/tmp/w5-v4-existing-preflight-inspect.json').read_bytes();assert H(job)=='10d9403100f5402ad7d67d2954a054551df6577edd8ab4e3993087dd680e0554'
j=json.loads(job);assert j['terminal']=='PASS_PRIVATE_V4_JOB_FRAME_IDENTITY_ONLY_RENDER_BLOCKED'and j['jobFingerprintSha256']=='be74d646267d295da4d061410413b301d676fa14a8a7892b0332583aa48ff5fd'and j['frameManifestSha256']=='37db3985894b88eee0c1b15fea0fdaea192dccf515aa721af3499737e500190c'and j['job']['archiveSha256']==pins['archive']
settings={'profile':'planned-private-v4-cycles-not-admitted','width':1280,'height':720,'samples':96,'seed':17};assert j['job']['settings']==settings
def archive(d,manifest_git):
 mraw=(d/'manifest.json').read_bytes();assert G(mraw)==manifest_git;m=json.loads(mraw);parts=[]
 for row in m['parts']:
  p=d/row['path'];b=p.read_bytes();assert len(b)==row['bytes']and H(b)==row['sha256']and G(b)==row['git']and row['offset']==sum(map(len,parts));parts.append(b)
 b=b''.join(parts);assert len(b)==m['bytes']and H(b)==m['sha256'];return b,m
def member(raw,m,path):
 row=next(x for x in m['files']if x['path']==path)
 b=subprocess.run(['tar','--zstd','-xOf','-',path],input=raw,stdout=subprocess.PIPE,check=True).stdout
 assert len(b)==row['bytes']and H(b)==row['sha256'];return b
p0=D/'2026-12-29-mugi-rimg-dormant-prepass/static-actual.json';static=p0.read_bytes();assert G(static)=='24a4352d402b72b13f8f879069825649ce92adcd'
raw1,m1=archive(D/'2026-12-29-mugi-image-alias-v3-actual','48b691700afe09b08a4b6d708964c1323db4adff')
raw2,m2=archive(D/'2026-12-29-mugi-rimg-actual-pixel','4cdf3e7bd480f27a31d5b319d7fa82e837f58eea')
proof={'static':static,'import':member(raw1,m1,'actual/compare.json'),'external':member(raw1,m1,'actual/external-compare.json'),'fixedStill':member(raw2,m2,'actual/render/joined.json'),'fixedStillArm':member(raw2,m2,'actual/render/B/receipt.json')}
pp={'static':'d900f0210cd5e9a3a099c690e28619efac7c83bd82310be59b35b43ff575cf76','import':'ca75563800cc65457bbac0f99dc18ba036ba911dc789b3d9d29aadbf1b3f0bfc','external':'9ba49201dcce866f9495cc06592e6966e9ebb103c86c2dd4329c60fb03979b77','fixedStill':'865e95747b2a80262590551b995a64cca956bd70b4a278f56a83c8cd3ccaae3a','fixedStillArm':'acb7d8977485432b2beae3dab682987bd374b03d378d5a9e7ffee57b141403eb'}
assert all(H(b)==pp[k]for k,b in proof.items())
O.mkdir()
proofs={}
for k,b in proof.items():
 p=O/(k+'.json');p.write_bytes(b);assert H(p.read_bytes())==pp[k];proofs[k]=str(p)
manifest={'inputs':inputs,'pins':pins,'settings':settings,'proofs':proofs,'expectedJobSha':j['jobFingerprintSha256'],'expectedFrameManifestSha':j['frameManifestSha256']}
raw=(json.dumps(manifest,indent=2)+'\n').encode();p=O/'manifest.json';p.write_bytes(raw);assert p.read_bytes()==raw
receipt={'terminal':'PASS_EXACT_W5_REFERENCE_POSITIVE_FIXTURE_RESTORED_ONLY','manifestSHA':H(raw),'proofSHA':pp,'inputsSHA':pins,'archivedJobSHA':H(job),'archivePartsAndGitExact':True,'noRender':True,'noBranchMove':True}
(O/'restoration.json').write_text(json.dumps(receipt,indent=2)+'\n');print(json.dumps(receipt,indent=2))
