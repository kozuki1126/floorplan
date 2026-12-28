"""Source-only test-only historical reservation wording V2; full failure terminal must be verified before actual run."""
from pathlib import Path
import argparse,hashlib,json,os
BASE=Path('/tmp/offline-cg-source-package-w5-normal-asset-cause-rotation-1301')
OLD='02c4a3ceaee07684840346838303fb757c45f0d4ed3fac51579728fa6d28458b'
F='src/components/NoodlePlanningComparisonPanel.test.tsx'
PRE=(6906,'63177f99bd4327364e0a7914ec3f95c9a53767d9cdb5f7dcd1235862f328d1e1')
H=lambda b:hashlib.sha256(b).hexdigest()
def sig(b):return len(b),H(b)
def git(b):return hashlib.sha1(f'blob {len(b)}\0'.encode()+b).hexdigest()
def inventory(root):
 d={}
 for p in (root/'src').rglob('*'):
  assert not p.is_symlink()
  if p.is_file():d[str(p.relative_to(root))]=sig(p.read_bytes())
 return d
def invsha(d):return H(''.join(f'{k}\0{n}\0{h}\n' for k,(n,h) in sorted(d.items())).encode())
# Preserve exact underlying source identity and all original arithmetic/geometry/authority assertions.
REPLACEMENTS=[
 ("expect(planningReferenceStatus(doc)).toBe('original-layout');expect(gap.rectMm).toEqual([1550,250,900,650]);",
  "expect(planningReferenceStatus(doc)).toBe('original-layout');expect(gap.state).toBe('unplaced-reference');expect(gap.rectMm).toEqual([1550,250,900,650]);"),
 ("expect(markup).toContain('P0　麺ゆで機・未配置');",
  "expect(markup).toContain('P0　麺ゆで機・元未配置予約');"),
 ("if(id!=='ramen-quick')expect(markup).toContain('参考候補：MREY参考・未登録（登録・配置なし）');",
  "if(id!=='ramen-quick'){expect(gap.candidateReference?.state).toBe('unregistered-reference');expect(markup).toContain('参考候補：MREY参考・未登録（元記録：登録・配置なし）');}")
]
def make(root):
 base=inventory(root);assert len(base)==1301 and invsha(base)==OLD and base[F]==PRE
 p=root/F;s=p.read_bytes().decode();assert git(p.read_bytes())=='b7cb4a0e5ceff30e0f105b60a19f5fdf46abd366'
 out=s
 for old,new in REPLACEMENTS:
  assert out.count(old)==1;out=out.replace(old,new,1)
 reverse=out
 for old,new in reversed(REPLACEMENTS):
  assert reverse.count(new)==1;reverse=reverse.replace(new,old,1)
 assert reverse==s
 b=out.encode();candidate={**base,F:sig(b)}
 return b,{'terminal':'SOURCE_ONLY_HISTORICAL_RESERVATION_LABEL_TEST_V2','base':[len(base),invsha(base)],'candidate':[len(candidate),invsha(candidate)],'paths':[{'path':F,'pre':PRE,'post':sig(b),'git':git(b)}],'runtimeSourceUnchanged':True,'originalExpectationsExceptTwoExactIntendedLabelsUnchanged':True,'additionalUnderlyingSourceAssertions':['gap.state===unplaced-reference','non-ramen-quick candidateReference.state===unregistered-reference'],'sourceInverseExact':True,'actual':False,'requiresFirstFullTerminalProof':True}
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('--base',type=Path,default=BASE);p.add_argument('--payload',type=Path);a=p.parse_args()
 b,m=make(a.base)
 if a.payload:
  assert not os.path.lexists(a.payload);q=a.payload/F;q.parent.mkdir(parents=True);q.write_bytes(b)
 print(json.dumps(m,ensure_ascii=False,indent=2))
