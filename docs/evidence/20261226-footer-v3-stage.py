"""Low-space selection-v3-adopted footer stage (execute only after parent adoption); source-only hardlink clone, detach exactly changed files. No build/browser/ref."""
from pathlib import Path
import argparse,hashlib,json,os,shutil
p=argparse.ArgumentParser();p.add_argument('base',type=Path);p.add_argument('candidate',type=Path);p.add_argument('receipt',type=Path);a=p.parse_args()
base=a.base.resolve();c=a.candidate.resolve();assert base.is_dir()and not c.exists()and not a.receipt.exists()and c!=base and not(base in c.parents or c in base.parents)
m=json.loads("{\"scope\":\"Unexecuted narrow global footer level-name containment. No level-tab or disclosure/fitting changes. Existing warning and score criteria, titles, autosave visibility policy unchanged. Numeric and state values untruncated; overflow fallback is diagnostic HOLD if visible essentials do not fit.\",\"base\":\"planning-selection-first-disposable-mobile-v3\",\"baseBuild\":\"d1f522c72bb04a43b81a15df57c1dec2f167f5ca8e1a2c8aab77636748947e94\",\"paths\":[{\"path\":\"src/App.tsx\",\"pre\":\"6ea9067a6c5c264a3eb443ffe94a789782840c20\",\"post\":\"0bafa2f19ab91f906dbf2bed677adf1422547576\",\"preSha256\":\"8ebc8431167217923136bf6b08c45d7682adf5e6728d09460b101d41760833d5\",\"postSha256\":\"25f535b9d02c351a20779f620fc304e534cdd9404d592ac81609154a461ff923\",\"newline\":\"CRLF\",\"replacements\":[{\"old\":\"          <span className=\\\"status-wide\\\">{activeLevel?.name ?? '階'} · 区画 {totalArea.toFixed(1)}㎡ ／ ゾーン計 {zonedArea.toFixed(1)}㎡（{Math.round(zonedRatio * 100)}%）</span>\\n          <span className=\\\"status-compact\\\">{activeLevel?.name ?? '階'} · {totalArea.toFixed(0)}㎡ · {Math.round(zonedRatio * 100)}%</span>\",\"new\":\"          <span className=\\\"status-wide\\\"><span className=\\\"status-level-name\\\" title={activeLevel?.name ?? '階'}>{activeLevel?.name ?? '階'}</span><span className=\\\"status-area-values\\\"> · 区画 {totalArea.toFixed(1)}㎡ ／ ゾーン計 {zonedArea.toFixed(1)}㎡（{Math.round(zonedRatio * 100)}%）</span></span>\\n          <span className=\\\"status-compact\\\"><span className=\\\"status-level-name\\\" title={activeLevel?.name ?? '階'}>{activeLevel?.name ?? '階'}</span><span className=\\\"status-area-values\\\"> · {totalArea.toFixed(0)}㎡ · {Math.round(zonedRatio * 100)}%</span></span>\"},{\"old\":\"          {validationPending ? '検証更新中…' : `計画検証スコア ${validation.score}`} · {scopedAnalysisInput.scope.kind === 'active-level' ? (activeLevel?.name ?? '現在階') : '全館'}\",\"new\":\"          {validationPending ? '検証更新中…' : `計画検証スコア ${validation.score}`} · {scopedAnalysisInput.scope.kind === 'active-level' ? <><span aria-hidden=\\\"true\\\">現在階</span><span className=\\\"sr-only\\\">現在階: {activeLevel?.name ?? '現在階'}</span></> : '全館'}\"}]},{\"path\":\"src/styles.css\",\"pre\":\"08069e333fb93193f1d6244931e11df9b743ff6d\",\"post\":\"c853bcc5f1ba3e7483efef93cc31fdd48e151849\",\"preSha256\":\"f331bd6428a00f7feab0cfa7fc15b802bdffbbd516060b18785f25b98ee8fac2\",\"postSha256\":\"6428962dee6894f16be7b94461d5101927888e9b0b023c88e19ece75e898ec90\",\"newline\":\"CRLF\",\"replacements\":[{\"old\":\"  color: var(--text-dim);\\n  flex-shrink: 0;\\n}\\n\\n.status-compact {\",\"new\":\"  color: var(--text-dim);\\n  flex-shrink: 0;\\n  min-width: 0;\\n  white-space: nowrap;\\n  overflow-x: auto;\\n}\\n\\n.status-bar .status-area {\\n  min-width: 0;\\n  flex: 0 1 auto;\\n}\\n.status-bar .status-area .status-wide {\\n  display: flex;\\n  align-items: baseline;\\n  min-width: 0;\\n}\\n.status-bar .status-level-name {\\n  flex: 0 1 auto;\\n  min-width: 1em;\\n  max-width: clamp(24px, 14vw, 180px);\\n  white-space: nowrap;\\n  overflow: hidden;\\n  text-overflow: ellipsis;\\n}\\n.status-bar .status-area-values {\\n  flex: 0 0 auto;\\n  white-space: pre;\\n}\\n.status-bar > .score,\\n.status-bar > .workspace-state,\\n.status-bar > .status-counts,\\n.status-bar > .autosave-status {\\n  flex: 0 0 auto;\\n  white-space: nowrap;\\n}\\n\\n.status-compact {\"},{\"old\":\"  .status-bar .status-area,\\n  .status-bar .score,\\n  .status-bar .workspace-state {\\n    min-width: 0;\\n    flex: 0 1 auto;\\n    overflow: hidden;\\n    text-overflow: ellipsis;\\n  }\\n\\n  .status-bar .workspace-state {\",\"new\":\"  .status-bar .status-area .status-compact {\\n    display: flex;\\n    align-items: baseline;\\n    min-width: 0;\\n  }\\n  .status-bar .status-area .status-wide {\\n    display: none;\\n  }\\n\\n  .status-bar .workspace-state {\"},{\"old\":\"    padding-inline: 8px;\\n    overflow: hidden;\\n    white-space: nowrap;\\n    font-size: 10.5px;\",\"new\":\"    padding-inline: 8px;\\n    overflow-x: auto;\\n    white-space: nowrap;\\n    font-size: 10.5px;\"}]}],\"staticProof\":{\"allExactPreimagesUnique\":true,\"inverseRecoversEntireSelectionV3SourceBytes\":true,\"evidenceSha256\":\"b796077186cca606d0d5968a6f182a9abbb0ca2370c0b877777193a28748d501\",\"hunks\":5,\"sourceWrites\":false,\"adoptionPrerequisite\":\"Parent must adopt selection v3 before use\",\"rightDrawerLast1024BlockExact\":true,\"rightDrawerLast1024BlockLfSha256\":\"51f73855acd3f795350981877704bc58995a0ad0b4c3875c6514e8d6c06d5408\",\"media1024CountBeforeAfter\":2}}")
git=lambda b:hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
assert sha(base/'dist/index.html')==m['baseBuild']
ev='evidence/round14/fixtures/round14-34-zone.floorplan.json';assert sha(base/ev)==m['staticProof']['evidenceSha256']
posts={}
for x in m['paths']:
 q=base/x['path'];b=q.read_bytes();assert not q.is_symlink()and git(b)==x['pre']and b.count(b'\r\n')==b.count(b'\n')
 s=b.decode().replace('\r\n','\n')
 for r in x['replacements']:assert s.count(r['old'])==1;s=s.replace(r['old'],r['new'],1)
 d=s.replace('\n','\r\n').encode();assert git(d)==x['post'];posts[x['path']]=d
 if x['path']=='src/styles.css':
  def mobile(z):
   st=z.rindex('@media (max-width: 1024px) {');en=z.index('@media (max-width: 680px)',st);return z[st:en]
  first=b.decode().replace('\r\n','\n')
  assert first.count('@media (max-width: 1024px) {')==s.count('@media (max-width: 1024px) {')==2
  assert mobile(first)==mobile(s) and hashlib.sha256(mobile(s).encode()).hexdigest()==m['staticProof']['rightDrawerLast1024BlockLfSha256']
 for r in x['replacements'][::-1]:assert s.count(r['new'])==1;s=s.replace(r['new'],r['old'],1)
 assert s.replace('\n','\r\n').encode()==b
def inventory(root):
 ps=[]
 for f in ('src','assets'):ps.extend(x for x in (root/f).rglob('*')if x.is_file()and not x.is_symlink())
 ps.extend(root/n for n in ('index.html','package.json','tsconfig.app.json','tsconfig.json','tsconfig.node.json','vite.config.ts'))
 return {str(x.relative_to(root)):git(x.read_bytes())for x in ps}
def links(root):return {x.name:os.readlink(x)for x in root.iterdir()if x.is_symlink()}
before=inventory(base);ln=links(base)
assert 'assets'in ln and 'node_modules'in ln and 'public'in ln and 'evidence'in ln
shutil.copytree(base,c,symlinks=True,copy_function=os.link,ignore=shutil.ignore_patterns('dist','__pycache__','floorplan-a3-audit.svg','*.tsbuildinfo','*.log'))
assert inventory(c)==before and links(c)==ln and sha(c/ev)==sha(base/ev)
for f,data in posts.items():
 q=c/f;assert q.stat().st_ino==(base/f).stat().st_ino and not q.is_symlink()
 t=q.with_name(q.name+'.footer-stage-tmp');assert not t.exists();t.write_bytes(data);os.replace(t,q)
 assert q.stat().st_ino!=(base/f).stat().st_ino
after=inventory(c);assert after=={**before,**{x['path']:x['post']for x in m['paths']}}and inventory(base)==before and links(c)==links(base)==ln and sha(c/ev)==sha(base/ev)
assert not (c/'dist').exists()and not(c/'floorplan-a3-audit.svg').exists()
receipt={'base':str(base),'candidate':str(c),'build':m['baseBuild'],'staticOnly':True,'sourceInventoryExact':True,'sourcePathsBefore':len(before),'sourcePathsAfter':len(after),'symlinksExact':True,'baseUnchanged':True,'changedPaths':[{k:x[k]for k in ('path','pre','post','preSha256','postSha256')}for x in m['paths']],'sourceHunks':5,'detachedChangedPaths':list(posts),'generatedFilesExcluded':True,'round14':sha(c/ev),'runnerBlob':'14cc507d328ce3d4f040460ed3bfe2b15e57ee77','manifestBlob':'d70e853c176a242991b97b29e75b8b2805fb6125'}
a.receipt.write_text(json.dumps(receipt,ensure_ascii=False,indent=2));print(json.dumps(receipt,ensure_ascii=False))
