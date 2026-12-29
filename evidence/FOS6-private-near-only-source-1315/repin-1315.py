"""Read-only exact current adopted 1315 plus four candidate additions; optional fresh candidate stage validation. No writes."""
import hashlib,pathlib,json,sys
P=pathlib.Path;B=P('/tmp/combined-dirty-idb-1315-private');D=P('/tmp/fos-double-private-near-source');M=json.loads((D/'SOURCE-PINS.json').read_bytes());h=lambda p:hashlib.file_digest(p.open('rb'),'sha256').hexdigest()
def inv(root,directory='src'):
 result={}
 for f in (root/directory).rglob('*'):
  assert not f.is_symlink(),f
  if f.is_file():result[f.relative_to(root).as_posix()]=(f.stat().st_size,h(f))
 return result
def fp(x):return [len(x),hashlib.sha256(''.join(f'{k}\0{n}\0{v}\n'for k,(n,v)in sorted(x.items())).encode()).hexdigest()]
r=inv(B);assert fp(r)==[1315,'c01b962b22f2072d2ec10016ba40e9bd8f771bd1fa6e41a350565e9b92a3c1ad']
actualDeps={f:{'actual':h(B/f),'sameAsHistorical':h(B/f)==v}for f,v in M['historicalDependencies'].items()}
assert {f for f,v in actualDeps.items()if not v['sameAsHistorical']}=={'src/App.tsx','src/components/ThreePreview.tsx'}
assert actualDeps['src/App.tsx']['actual']=='cd8da255c69ba9b52154ab36572d6972724e5e61ba2eac42a0bface2bcc37601'
assert actualDeps['src/components/ThreePreview.tsx']['actual']=='b49951800164db0e76879e3b89bce0d8e46b1e9ae5195c75eac5237ab4056154'
a=dict(r)
for x in M['newFiles']:
 f=x['path'];assert f not in a and h(D/f)==x['sha256'] and (D/f).stat().st_size==x['bytes'];a[f]=(x['bytes'],x['sha256'])
assert fp(a)==[1319,'8b7436c99d3ade4e3ecac2bfa416b99ec9af4d4feea1293a922c50e258d9cd73']
# New module imported by its new test only; normal graph is untouched because every old source path and byte is equal.
if len(sys.argv)>1:
 stage=P(sys.argv[1]);assert stage!=B and inv(stage)==a
 for f in M['newFiles']:assert not (stage/f['path']).is_symlink()
else:stage=None
art=P('/tmp/combined-dirty-idb-1315-dist-combined-off');baseline=inv(art,'.');ref=json.loads(P('/tmp/combined-dirty-idb-1315-build-combined-off.json').read_bytes());assert len(baseline)==8 and all(list(v)==ref['artifacts'][k]for k,v in baseline.items())
print(json.dumps({'terminal':'FOS_PRIVATE_NEAR_1315_EXACT_READONLY_PREP_ONLY','currentAdoptedBase':fp(r),'baseCommit':'c5115491ae553656e3a093a03183fd5f33b8b6c0','proposedSourceInventory':fp(a),'verifiedCandidateStage':str(stage)if stage else None,'existingChangedPaths':0,'newFiles':M['newFiles'],'dependencyCurrentSHA':actualDeps,'ordinaryBaselineActual8':baseline,'ordinaryCandidateBuildRun':False,'actualTargetRun':False,'nativeAdmission':False,'wholeVisualAdmission':False},indent=2,sort_keys=True))
