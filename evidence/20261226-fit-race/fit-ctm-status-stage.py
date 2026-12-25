"""Independent CTM+compact B status stage. Static source only; no build/test/ref."""
from pathlib import Path
import argparse,hashlib,json,shutil
a=argparse.ArgumentParser();a.add_argument('m9',type=Path);a.add_argument('ctm',type=Path);a.add_argument('candidate',type=Path);a.add_argument('proof',type=Path);args=a.parse_args()
m9,base,candidate,proof=[getattr(args,k).resolve()for k in ('m9','ctm','candidate','proof')]
assert m9.is_dir() and base.is_dir() and not candidate.exists()and not proof.exists()
assert not any(x==candidate or x in candidate.parents or candidate in x.parents for x in (m9,base))
manifest=json.loads("{\"scope\":\"only visible desktop guidance during editable B mode; non-B and mobile statuses unchanged; underlying controls, status/notice and warnings untouched\",\"base\":\"CTM candidate; not adopted\",\"paths\":[{\"path\":\"src/components/Editor2D.tsx\",\"pre\":\"827f1b7da45297a9e894d2555b55b2779d4c7bcc\",\"post\":\"2fa96116495523825faa208053fab5fe0f84cbd3\",\"newline\":\"CRLF\",\"replacements\":[{\"old\":\"          <span className=\\\"dim editor2d-status-desktop\\\">｜ズーム {Math.round(scale)}px/m｜{readOnly ? 'ドラッグ:範囲選択 / Alt・Space:パン' : 'ドラッグ:選択 / 右→左:交差選択 / Alt・Space:パン'}</span>\",\"new\":\"          <span className=\\\"dim editor2d-status-desktop\\\">{shellEditMode && !readOnly ? `｜${Math.round(scale)}px/m｜Alt・Space:パン｜B:終了` : <>｜ズーム {Math.round(scale)}px/m｜{readOnly ? 'ドラッグ:範囲選択 / Alt・Space:パン' : 'ドラッグ:選択 / 右→左:交差選択 / Alt・Space:パン'}</>}</span>\"}]}]}")
def gitsha(b):return hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()
def sh256(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def inventory(root):
 paths=[]
 for folder in ['src','assets']:paths.extend(x for x in (root/folder).rglob('*')if x.is_file()and not x.is_symlink())
 paths.extend(root/name for name in ['index.html','package.json','tsconfig.app.json','tsconfig.json','tsconfig.node.json','vite.config.ts'])
 return {str(p.relative_to(root)):gitsha(p.read_bytes())for p in paths}
assert sh256(m9/'dist/index.html')=='77924218667049b45a4b6d9b681620e32939817046c1a18557f8c624c964a8ff'
assert sh256(base/'dist/index.html')=='fcf4a621529c831284bda4eae477bde0df2994a3fa98ac3931261cd995e4b575'
ev='evidence/round14/fixtures/round14-34-zone.floorplan.json';evsha='b796077186cca606d0d5968a6f182a9abbb0ca2370c0b877777193a28748d501';assert sh256(base/ev)==sh256(m9/ev)==evsha
orig=inventory(m9);before=inventory(base)
p=manifest['paths'][0];path=p['path'];test='src/components/Editor2D.test.tsx'
assert orig[path]=='7f6c3b1115e51931020867f2dba5496b93f66533' and orig[test]=='5c3d3ee70f18d29da7db11fae20028a423a5f10e'
assert before=={**orig,path:p['pre'],test:'add02cb318be5a9ed108cf242a46af50d28d3e74'}
b=(base/path).read_bytes();assert gitsha(b)==p['pre'] and b.count(b'\r\n')==b.count(b'\n')
r=p['replacements'][0];old,new=[r[k].encode()for k in ('old','new')];assert b.count(old)==1
post=b.replace(old,new,1);assert gitsha(post)==p['post']
shutil.copytree(base,candidate,symlinks=True,ignore=shutil.ignore_patterns('dist','floorplan-a3-audit.svg','actual-proof'))
assert inventory(candidate)==before and not(candidate/path).is_symlink()
(candidate/path).write_bytes(post)
after=inventory(candidate);assert after=={**before,path:p['post']} and inventory(base)==before and inventory(m9)==orig and sh256(candidate/ev)==evsha
proof.mkdir(parents=True);(proof/'manifest.json').write_text(json.dumps(manifest,indent=2,ensure_ascii=False))
receipt={'m9':str(m9),'ctm':str(base),'candidate':str(candidate),'staticOnly':True,'sourceInventoryExact':True,'sourcePathsBefore':len(before),'sourcePathsAfter':len(after),'deltaFromCTM':{path:{'pre':before[path],'post':after[path]}},'deltaFromM9':{k:{'pre':orig[k],'post':after[k]}for k in (path,test)},'sourceHunksFromCTM':1,'sourceHunksFromM9':5,'baseUnchanged':True,'evidenceFixtureSha256':evsha,'existingThreeWidthRunnerBlob':'a29013712eae869d3c6fe16054ccfcc3a9401167','additional1281RunnerBlob':'933f1ae90c014f3022d899a8cc69ac7ee0e30ec3'}
(proof/'stage-receipt.json').write_text(json.dumps(receipt,indent=2,ensure_ascii=False));print(json.dumps(receipt,ensure_ascii=False))
