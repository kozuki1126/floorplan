"""Independent source-specific tests for proposed streaming exact verifier.
No app/build invocation. Only disposable test fixture writes; actual completed
output comparison is read-only and requires exact existing gate result.
"""
import argparse, contextlib, hashlib, importlib.util, json, os, pathlib, subprocess, tempfile

P=pathlib.Path
SH=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
HELPER_SHA='26f004a9692491f018ff2f9879788c8da9aa133ab30dcac468e1319f3e6b3c66'
PLAN_SHA='2ca34bdfc0f0eecfd2035fa57c77b336e8036ed3572a4d91dc469898044b6eb6'
VERIFY_SHA='ae5c235bc2fa69d557c5d8dfb60b0b58490d6a188e187207eaff070d78c60c25'
BASE=[1454,'f5539da9f43cefa0823fe4b8ae2f0a3213b54e74d769ce00b461ee134a7b3b8f']
CAND=[1458,'8f5a7a07bc2c4026b908744c3b9306d71822c6b241717ee5edface897f9511d2']
def module(p):
    assert SH(p)==HELPER_SHA
    spec=importlib.util.spec_from_file_location('streaming_pair',p)
    m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m);return m
def independent_blob(p):
    b=p.read_bytes()
    git=subprocess.check_output(['git','hash-object','--',str(p)],text=True).strip()
    return {'bytes':len(b),'sha256':hashlib.sha256(b).hexdigest(),'git':git}
def fails(f,label):
    try:f()
    except (AssertionError,ValueError,OSError):return label
    raise AssertionError('negative not fail closed '+label)
def fixtures(root):
    a=root/'a';b=root/'b';a.mkdir();b.mkdir()
    for d in (a,b):
        (d/'a.bin').write_bytes(bytes(range(256))*4097+b'\x00')
        (d/'z.txt').write_bytes(b'last\n')
        (d/'empty').write_bytes(b'')
    expected={k:independent_blob(a/k)for k in ('a.bin','z.txt','empty')}
    return a,b,expected
def synthetic(m,parent):
    checks={}
    with tempfile.TemporaryDirectory(prefix='streaming-pair-unit-',dir=parent) as td:
        rt=P(td);counter=0
        def case():
            nonlocal counter
            counter+=1;p=rt/str(counter);p.mkdir()
            return fixtures(p)
        a,b,e=case();r=m.compare_tree(a,b,e)
        checks['sameAllDirectAndIndependentSHAAndGit']=all(r['directByteEqual'].values())and r['oldManifest']==e and r['newManifest']==e
        (b/'z.txt').write_bytes(b'LAST\n')
        checks['unlistedSameSizeContentMismatch']=fails(lambda:m.compare_tree(a,b,e),'mismatch')=='mismatch'
        x=m.compare_tree(a,b,e,['z.txt'])
        checks['listedIntentionalDifferenceStillReadsBothDigests']=not x['directByteEqual']['z.txt']and x['newManifest']['z.txt']==independent_blob(b/'z.txt')and x['oldManifest']['z.txt']==e['z.txt']
        a,b,e=case();checks['declaredDifferenceCannotBeEqual']=fails(lambda:m.compare_tree(a,b,e,['z.txt']),'equal')=='equal'
        a,b,e=case();(b/'z.txt').write_bytes(b'longer than expected')
        checks['byteSizeMismatchFailClosed']=fails(lambda:m.compare_tree(a,b,e),'size')=='size'
        a,b,e=case();(a/'z.txt').write_bytes(b'changed both bytes');(b/'z.txt').write_bytes(b'changed both bytes')
        checks['historicManifestMismatchEvenIfBothChanged']=fails(lambda:m.compare_tree(a,b,e),'prior')=='prior'
        a,b,e=case();(b/'extra').write_bytes(b'unknown')
        checks['unexpectedFileFailClosed']=fails(lambda:m.compare_tree(a,b,e),'extra')=='extra'
        a,b,e=case();(b/'z.txt').unlink();(b/'z.txt').symlink_to(a/'z.txt')
        checks['childSymlinkFailClosed']=fails(lambda:m.compare_tree(a,b,e),'symlink')=='symlink'
        a,b,e=case();(b/'directory').symlink_to(a,target_is_directory=True)
        checks['childDirectorySymlinkFailClosed']=fails(lambda:m.compare_tree(a,b,e),'dirLink')=='dirLink'
        a,b,e=case();p=a/'z.txt';was=m.digest_pair_stream
        def changed_mtime(aa,bb,sa,sb,chunk=m.CHUNK):
            x=was(aa,bb,sa,sb,chunk)
            st=os.fstat(aa.fileno())
            if st.st_ino==p.stat().st_ino and st.st_dev==p.stat().st_dev:
                os.utime(p,ns=(st.st_atime_ns,st.st_mtime_ns+1_000_000_000))
            return x
        m.digest_pair_stream=changed_mtime
        try:checks['mtimeChangeDuringReadFailClosed']=fails(lambda:m.compare_tree(a,b,e),'mtime')=='mtime'
        finally:m.digest_pair_stream=was
        a,b,e=case();late=a/'a.bin';was=m.checked_file
        def late_mutated_file(p,sig):
            if p==a/'z.txt':
                v=late.read_bytes();late.write_bytes(bytes([v[0]^1])+v[1:])
            return was(p,sig)
        m.checked_file=late_mutated_file
        try:checks['lateMutationAfterThatPairWasCompared']=fails(lambda:m.compare_tree(a,b,e),'late')=='late'
        finally:m.checked_file=was
        a,b,e=case();was=m.checked_file
        def late_extra_file(p,sig):
            if p==a/'z.txt':(a/'extra-late').write_bytes(b'late')
            return was(p,sig)
        m.checked_file=late_extra_file
        try:checks['lateFileSetChangeFailClosed']=fails(lambda:m.compare_tree(a,b,e),'lateSet')=='lateSet'
        finally:m.checked_file=was
        a,b,e=case();alias=rt/'existing-authorized-root-link';alias.symlink_to(a,target_is_directory=True)
        checks['rootRelocationLinkStillComparesRealBytes']=all(m.compare_tree(alias,b,e)['directByteEqual'].values())
    assert len(checks)==13 and all(checks.values())
    return checks
def actual(m,plan,verify,work,mode):
    assert SH(plan)==PLAN_SHA and SH(verify)==VERIFY_SHA
    p=json.loads(plan.read_text());assert p['baseSource']==BASE and p['candidateSource']==CAND
    assert mode in p['priorBuildDirs'] and mode in p['priorBuildFiles'] and p['priorBuildSource'][mode]==BASE
    stage=json.loads((work/'stage.json').read_text());assert stage['source']==CAND and stage['terminal']=='SOURCE_EXACT_STAGE_ONLY'
    raw=json.loads((work/('build-'+mode+'.json')).read_text())
    ind=json.loads((work/('build-'+mode+'-independent.json')).read_text())
    assert raw['actualExit']==0 and raw['source']==CAND and raw['logSHA']==SH(work/('build-'+mode+'.log'))
    assert ind['terminal']=='PASS_BUILD_BOUNDARY_ONLY' and ind['mode']==mode and ind['source']==CAND and ind['allPriorByteExact'] and ind['priorModeSource']==BASE
    old=P(p['priorBuildDirs'][mode]);new=work/('dist-'+mode);expected=p['priorBuildFiles'][mode]
    def reference_dir(r):
        return {x.relative_to(r).as_posix():independent_blob(x)for x in r.rglob('*')if x.is_file()and not x.is_symlink()}
    # Original semantics independently repeated using read_bytes and native git.
    a=reference_dir(old);b=reference_dir(new)
    direct={k:(old/k).read_bytes()==(new/k).read_bytes()for k in expected}
    assert a==b==expected and all(direct.values())
    c=m.compare_tree(old,new,expected)
    assert c['oldManifest']==a and c['newManifest']==b and c['directByteEqual']==direct
    return {'mode':mode,'existingPriorAndCandidateActualBuilds':True,
            'sameActualAllFiles':len(a),'directByteEqualAll':True,'exactSha256GitAll':True,
            'pairLogicalBytesRead':c['logicalBytesRead'],'noNewBuildRun':True,'noTimingClaim':True}
if __name__=='__main__':
    q=argparse.ArgumentParser();q.add_argument('--helper',required=True,type=P);q.add_argument('--fixture-parent',type=P,required=True)
    q.add_argument('--actual',action='store_true');q.add_argument('--plan',type=P);q.add_argument('--verify',type=P);q.add_argument('--work',type=P);q.add_argument('--mode',default='off')
    a=q.parse_args();m=module(a.helper);checks=synthetic(m,a.fixture_parent)
    report={'terminal':'STREAMING_EXACT_PAIR_HELPER_VALIDATION_ONLY','synthetic':checks,'actual':actual(m,a.plan,a.verify,a.work,a.mode)if a.actual else None,'runtimeAdoption':False,'buildGateSkipped':False,'speedClaim':False}
    print(json.dumps(report,indent=2,sort_keys=True))
