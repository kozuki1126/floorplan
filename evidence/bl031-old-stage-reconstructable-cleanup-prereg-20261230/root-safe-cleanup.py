"""Root-only disposal of exactly two verified reconstructable old own stage copies. Not run by agent."""
import sys,os,shutil,stat,json,hashlib
from pathlib import Path
D=Path(__file__).resolve().parent
assert sys.argv[1:]==['--root-authorized']
H=lambda b:hashlib.sha256(b).hexdigest()
def sha(p):
 h=hashlib.sha256()
 with p.open('rb')as f:
  for b in iter(lambda:f.read(1<<20),b''):h.update(b)
 return h.hexdigest()
pins={'full-tree-metadata.json':'9fa63a0cc8e1f29745693ea5905361f582aa0769d2dd28f320fc1012b226a00e','read-only-audit.json':'a58584a8a8beae5321123a0f2d823d43fa7ec273b402320865e18b8376629289'}
assert all(sha(D/k)==v for k,v in pins.items())
meta=json.loads((D/'full-tree-metadata.json').read_text());audit=json.loads((D/'read-only-audit.json').read_text());assert audit['status']=='PASS_READ_ONLY_RECONSTRUCTABLE_OLD_STAGE_COPIES_NO_PROCESS_REFERENCE' and not audit['processReferencesObserved'] and not audit['deletePerformed']
for name in ('connected-proof.json','connected-archives.json'):
 q=json.loads((D/name).read_text());assert q['commit']=='0235f06d02b5359d41af41fb498612f6efccd9cd' and len(q['rows'])==4 and q['status'].startswith('PASS_CONNECTED_OLD_STAGE_')
# The exact previously audited functions, no invocation of the original audit writing proof files.
code=(D/'audit.py').read_text().split('stages=[',1)[0]
ns={'__file__':str(D/'audit.py')};exec(code,ns);tree=ns['tree'];identity=ns['identity'];proc_refs=ns['proc_refs']
expected=[Path('/tmp/bl031-v3-card-1493-work/candidate'),Path('/tmp/bl031-v3-card-1493-v2-work/candidate')];newest=Path('/tmp/bl031-v3-private-seam-1495-work/candidate')
assert newest.is_dir()and Path(audit['protectedSSR']).is_file()
rows=[]
for r,C in zip(audit['oldCandidateCopies'],expected):
 m=meta[r['label']];assert Path(r['candidate'])==C==Path(m['candidate']) and C.parent.parent==Path('/tmp') and C.name=='candidate' and C.is_dir()and not C.is_symlink() and C.resolve()==C
 # Compare all captured tree metadata and content exact, including symlink path targets, no symlink traversal.
 actual=tree(C);assert actual==m['paths'];B=Path(m['base']);O=Path(m['overlay']);base=tree(B);overlay={('src/'+k):v for k,v in tree(O/'src').items()if k!='.' and v['kind']=='file'}
 assert len(overlay)==3 and set(base).isdisjoint(overlay) and set(actual)==set(base)|set(overlay) and all(identity(actual[k])==identity(v)for k,v in {**base,**overlay}.items())
 assert {p.name:sha(p)for p in C.parent.iterdir()if p.is_file()}==r['protectedSiblingFilesSHA256']
 rows.append({'candidate':str(C),'regularBytes':r['regularBytes'],'allocatedBytes':r['allocatedBytes512Blocks'],'treeExact':True,'sourceRestorationExact':True,'protectedSiblingFilesSHA256':r['protectedSiblingFilesSHA256']})
refs,denied=proc_refs(expected);assert not refs and not denied
O=D/'cleanup-actual';assert not O.exists();O.mkdir()
def durable(p,q):
 with p.open('x')as f:f.write(json.dumps(q,indent=2)+'\n');f.flush();os.fsync(f.fileno())
 fd=os.open(p.parent,os.O_RDONLY|os.O_DIRECTORY)
 try:os.fsync(fd)
 finally:os.close(fd)
proof={'status':'PASS_EXACT_RECONSTRUCTABLE_OLD_STAGE_PREDELETE','rows':rows,'protectedNewestStage':str(newest),'protectedSSR':audit['protectedSSR'],'processReferences':refs,'metadataSHA256':pins['full-tree-metadata.json'],'connectedProofSHA256':sha(D/'connected-proof.json'),'connectedArchivesSHA256':sha(D/'connected-archives.json')}
durable(O/'predelete.json',proof)
for C,r in zip(expected,rows):
 refs,denied=proc_refs([C]);assert not refs and not denied and C.resolve()==C and C.is_dir()and not C.is_symlink()
 # Immediate same-tree equality after durable proof and process recheck. No symlink following.
 assert tree(C)==next(m['paths']for m in meta.values()if Path(m['candidate'])==C)
 before=shutil.disk_usage('/tmp').free;shutil.rmtree(C);assert not C.exists()
 assert {p.name:sha(p)for p in C.parent.iterdir()if p.is_file()}==r['protectedSiblingFilesSHA256']
 assert newest.is_dir()and Path(audit['protectedSSR']).is_file()
 durable(O/(C.parent.name+'.json'),{'status':'PASS_ONLY_RECONSTRUCTABLE_CANDIDATE_REMOVED','candidate':str(C),'tmpBeforeBytes':before,'tmpAfterBytes':shutil.disk_usage('/tmp').free,'protectedSiblingsExact':True,'protectedNewestAndSSR':True})
durable(O/'terminal.json',{'status':'PASS_TWO_SUPERSEDED_OWN_TMP_COPIES_REMOVED','protectedSourceOverlaysAndBase':True,'protectedPriorLogsAndArchives':True,'protectedNewestStageAndSSR':True})
