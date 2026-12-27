from pathlib import Path
import hashlib,json,subprocess,difflib
R=Path('/workspace/scratch/ccdb7c42ce26/floorplan-recovered-repo')
M=Path('/tmp/mugi-front-authority-W4a-source')
P=Path('/tmp/cg-passive-ceiling-W4a-source')
D=Path('/tmp/cg-passive-ceiling-prereg')
sha=lambda b:hashlib.sha256(b).hexdigest()
def inv(r):return {str(p.relative_to(r)):sha(p.read_bytes()) for p in (r/'src').rglob('*') if p.is_file()}
def dig(m):return sha(json.dumps(m,sort_keys=True,separators=(',',':')).encode())
r,m,p=map(inv,(R,M,P))
assert (len(r),dig(r))==(1186,'0b95533eb0f879491de1af2197a00f4ff76b8e3ae6973a82f11756554c2217fc')
assert (len(m),dig(m))==(1188,'89b40b90257bb62e54a5a7dc3648151fdfa89d15803eac79dc72d207e18a6819')
assert (len(p),dig(p))==(1187,'45494d4cf39c8a83f75fd35af58ed21b1dbbbe43cc54168c62b6bf647fa3c3d9')
md={k for k in m.keys()|r.keys() if m.get(k)!=r.get(k)}
pd={k for k in p.keys()|r.keys() if p.get(k)!=r.get(k)}
assert md&pd=={'src/types.ts','src/components/ThreePreview.tsx'}
def merge(x,base,y):
    q=subprocess.run(['git','merge-file','-p',str(x),str(base),str(y)],capture_output=True)
    assert q.returncode==0,q.stderr.decode();return q.stdout
new=dict(m);delta={};patch='';overlap={}
for k in sorted(pd):
    before=(M/k).read_bytes() if (M/k).exists() else b''
    if k in md:
        after=merge(M/k,R/k,P/k)
        assert after==merge(P/k,R/k,M/k),'noncommutative conflict'
        overlap[k]={'mugiBefore':m[k],'passiveBefore':p[k],'mergedBothDirections':sha(after),'mergeExit':0}
    else:
        assert m.get(k)==r.get(k)
        after=(P/k).read_bytes()
    delta[k]={'before':m.get(k),'after':sha(after)};new[k]=sha(after)
    patch+=''.join(difflib.unified_diff(before.decode().splitlines(True),after.decode().splitlines(True),fromfile='a/'+k if before else '/dev/null',tofile='b/'+k))
# MUGI's 3 exclusive files untouched, all non-MUGI/non-passive source exact W4a.
assert all(new[k]==m[k] for k in md-pd)
assert all(new[k]==r[k] for k in r.keys()-(md|pd))
assert all(new[k]==p[k] for k in pd-md)
assert not any(k=='src/App.tsx' for k in md|pd)
assert len(new)==1189
proof={'status':'CONDITIONAL_SOURCE_ONLY_NOT_ADOPTED','baseA':{'count':len(m),'sha256':dig(m)},'candidateB':{'count':len(new),'sha256':dig(new)},'historicalW4A':{'count':len(r),'sha256':dig(r)},'historicalPassive':{'count':len(p),'sha256':dig(p)},'mugiDelta':{k:{'before':r.get(k),'after':m.get(k)}for k in sorted(md)},'passiveRebasedDelta':delta,'overlapCommutativeThreeWay':overlap,'rootAndBothOriginalStagesUnchanged':inv(R)==r and inv(M)==m and inv(P)==p,'build':False,'targetTests':False,'browser':False,'render':False}
(D/'passive-ceiling-MUGI-conditional.patch').write_text(patch)
(D/'MUGI-conditional-manifest.json').write_text(json.dumps(proof,indent=2)+'\n')
print(json.dumps(proof,indent=2))
