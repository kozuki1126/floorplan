"""Source-only helper candidate: exact pair comparison with one-pass content digests.
Never launches a build, changes project files, or authorizes a skipped gate.
All source and mode admission checks in existing runner remain separate.
"""
from pathlib import Path
import os, stat, hashlib

CHUNK=1024*1024

def sig(st):
    return (st.st_dev,st.st_ino,st.st_mode,st.st_size,st.st_mtime_ns,st.st_ctime_ns)

def scan(root):
    root=Path(root).resolve(strict=True)
    dirs=[root]; out={}
    while dirs:
        d=dirs.pop()
        for p in d.iterdir():
            st=p.lstat()
            if stat.S_ISDIR(st.st_mode):
                dirs.append(p)
            elif stat.S_ISREG(st.st_mode):
                key=p.relative_to(root).as_posix()
                assert key not in out
                out[key]=sig(st)
            else:
                raise ValueError("unexpected symlink/special object in exact output tree")
    return root,out

def digest_pair_stream(a,b,size_a,size_b,chunk=CHUNK):
    assert chunk>0 and size_a>=0 and size_b>=0
    ga=hashlib.sha1(b'blob '+str(size_a).encode()+b'\0')
    gb=hashlib.sha1(b'blob '+str(size_b).encode()+b'\0')
    ha=hashlib.sha256(); hb=hashlib.sha256()
    na=nb=0; direct_equal=True
    while True:
        aa=a.read(chunk); bb=b.read(chunk)
        if not aa and not bb:break
        na+=len(aa);nb+=len(bb)
        ha.update(aa);hb.update(bb);ga.update(aa);gb.update(bb)
        if aa!=bb:direct_equal=False
    assert (na,nb)==(size_a,size_b)
    return ({"bytes":na,"sha256":ha.hexdigest(),"git":ga.hexdigest()},
            {"bytes":nb,"sha256":hb.hexdigest(),"git":gb.hexdigest()},direct_equal)

def checked_file(p,s):
    flags=os.O_RDONLY|os.O_NOFOLLOW
    fd=os.open(p,flags)
    try:
        assert sig(os.fstat(fd))==s
        return os.fdopen(fd,'rb')
    except BaseException:
        os.close(fd);raise

def compare_tree(old_root,new_root,expected_old,expected_intentional_differences=()):
    # All paths must be exact. Root directory itself may be a previously
    # authorized relocation symlink; no child output symlink accepted.
    oa,a=scan(old_root);ob,b=scan(new_root)
    assert set(a)==set(b)==set(expected_old)
    differences=set(expected_intentional_differences)
    assert differences<=set(a)
    old_manifest={};new_manifest={};direct={}
    for k in sorted(a):
        pa=oa/k;pb=ob/k
        with checked_file(pa,a[k]) as fa,checked_file(pb,b[k]) as fb:
            da,db,eq=digest_pair_stream(fa,fb,a[k][3],b[k][3])
            assert sig(os.fstat(fa.fileno()))==a[k] and sig(os.fstat(fb.fileno()))==b[k]
        assert sig(pa.lstat())==a[k] and sig(pb.lstat())==b[k]
        assert da==expected_old[k],k
        assert eq==(k not in differences),k
        if eq:assert da==db,k
        old_manifest[k]=da;new_manifest[k]=db;direct[k]=eq
    # Recheck path sets and metadata to fail on normal concurrent mutation.
    assert scan(oa)==(oa,a) and scan(ob)==(ob,b)
    return {"oldManifest":old_manifest,"newManifest":new_manifest,
            "directByteEqual":direct,"intentionalDifferences":sorted(differences),
            "comparedPaths":len(a),"logicalBytesRead":sum(x[3]for x in a.values())+sum(x[3]for x in b.values())}

def source_only_memory_selftest():
    from io import BytesIO
    cases=[(b'',b''),(b'a'*17,b'a'*17),(b'abcdEFGH',b'abcdEFGI'),(b'abc',b'abcde'),(b'aaaaa',b'aaaab'),(b'\0\xff',b'\0\xff')]
    for a,b in cases:
        da,db,eq=digest_pair_stream(BytesIO(a),BytesIO(b),len(a),len(b),chunk=4)
        assert eq==(a==b)
        for x,d in ((a,da),(b,db)):
            expected={"bytes":len(x),"sha256":hashlib.sha256(x).hexdigest(),"git":hashlib.sha1(b'blob '+str(len(x)).encode()+b'\0'+x).hexdigest()}
            assert d==expected
    try:
        digest_pair_stream(BytesIO(b'abc'),BytesIO(b'abc'),2,3,chunk=2)
    except AssertionError:pass
    else:raise AssertionError('declared size mismatch must fail')
    return {"terminal":"SOURCE_MEMORY_HELPER_SELFTEST_PASS_ONLY","streamCases":len(cases),"mismatchSizeNegative":True,"filesystemPairActual":False}
