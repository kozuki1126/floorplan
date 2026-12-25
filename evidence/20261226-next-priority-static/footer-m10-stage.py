"""Conditional M10 footer rebase. Default verifies only; --candidate applies to an existing isolated clone after exact inventory checks. No clone/build/ref creation."""
from pathlib import Path
import argparse,hashlib,json,os
p=argparse.ArgumentParser();p.add_argument('base',type=Path);p.add_argument('--candidate',type=Path);p.add_argument('--receipt',type=Path);a=p.parse_args()
base=a.base.resolve();m=json.loads("{\"scope\":\"Unexecuted narrow global footer level-name containment. No level-tab or disclosure/fitting changes. Existing warning and score criteria, titles, autosave visibility policy unchanged. Numeric and state values untruncated; overflow fallback is diagnostic HOLD if visible essentials do not fit.\",\"base\":\"disclosure-adopted-m10-ceiling-app-static-current\",\"baseBuild\":\"c0748ece32368f9f29bad2bc52a6c35e6e7d1371187d408d7a9fba342210d4ff\",\"paths\":[{\"path\":\"src/App.tsx\",\"pre\":\"73cf6cef39ba17bbff404817513548784aa4f131\",\"post\":\"98611eb6c6f7bdd56d251c4b2a4911e78accd22d\",\"preSha256\":\"72e6953e6968b2144e30cfc8f258abd42d0962a23752ec53f0f14480e927c8e7\",\"postSha256\":\"30328431457b41c87b92999c3bfa96ead3d121f93660a42d1a7e3031e1666b0d\",\"newline\":\"CRLF\",\"replacements\":[{\"old\":\"          <span className=\\\"status-wide\\\">{activeLevel?.name ?? '階'} · 区画 {totalArea.toFixed(1)}㎡ ／ ゾーン計 {zonedArea.toFixed(1)}㎡（{Math.round(zonedRatio * 100)}%）</span>\\n          <span className=\\\"status-compact\\\">{activeLevel?.name ?? '階'} · {totalArea.toFixed(0)}㎡ · {Math.round(zonedRatio * 100)}%</span>\",\"new\":\"          <span className=\\\"status-wide\\\"><span className=\\\"status-level-name\\\" title={activeLevel?.name ?? '階'}>{activeLevel?.name ?? '階'}</span><span className=\\\"status-area-values\\\"> · 区画 {totalArea.toFixed(1)}㎡ ／ ゾーン計 {zonedArea.toFixed(1)}㎡（{Math.round(zonedRatio * 100)}%）</span></span>\\n          <span className=\\\"status-compact\\\"><span className=\\\"status-level-name\\\" title={activeLevel?.name ?? '階'}>{activeLevel?.name ?? '階'}</span><span className=\\\"status-area-values\\\"> · {totalArea.toFixed(0)}㎡ · {Math.round(zonedRatio * 100)}%</span></span>\"},{\"old\":\"          {validationPending ? '検証更新中…' : `計画検証スコア ${validation.score}`} · {scopedAnalysisInput.scope.kind === 'active-level' ? (activeLevel?.name ?? '現在階') : '全館'}\",\"new\":\"          {validationPending ? '検証更新中…' : `計画検証スコア ${validation.score}`} · {scopedAnalysisInput.scope.kind === 'active-level' ? <><span aria-hidden=\\\"true\\\">現在階</span><span className=\\\"sr-only\\\">現在階: {activeLevel?.name ?? '現在階'}</span></> : '全館'}\"}]},{\"path\":\"src/styles.css\",\"pre\":\"8eb69e4c72d25188ea770e5a75ef2232ea6e29c9\",\"post\":\"c69ad06f06c0dd99e12e5b6c0e2aed0755c99869\",\"preSha256\":\"347652927226b94887039af6341d9e712dad402e88e96fa73fd7b121c17f8ea2\",\"postSha256\":\"6e670b4ad19deafff755938221904e0bf38dc258cc38b6d34aaf203cb9a9d3f4\",\"newline\":\"CRLF\",\"replacements\":[{\"old\":\"  color: var(--text-dim);\\n  flex-shrink: 0;\\n}\\n\\n.status-compact {\",\"new\":\"  color: var(--text-dim);\\n  flex-shrink: 0;\\n  min-width: 0;\\n  white-space: nowrap;\\n  overflow-x: auto;\\n}\\n\\n.status-bar .status-area {\\n  min-width: 0;\\n  flex: 0 1 auto;\\n}\\n.status-bar .status-area .status-wide {\\n  display: flex;\\n  align-items: baseline;\\n  min-width: 0;\\n}\\n.status-bar .status-level-name {\\n  flex: 0 1 auto;\\n  min-width: 1em;\\n  max-width: clamp(24px, 14vw, 180px);\\n  white-space: nowrap;\\n  overflow: hidden;\\n  text-overflow: ellipsis;\\n}\\n.status-bar .status-area-values {\\n  flex: 0 0 auto;\\n  white-space: pre;\\n}\\n.status-bar > .score,\\n.status-bar > .workspace-state,\\n.status-bar > .status-counts,\\n.status-bar > .autosave-status {\\n  flex: 0 0 auto;\\n  white-space: nowrap;\\n}\\n\\n.status-compact {\"},{\"old\":\"  .status-bar .status-area,\\n  .status-bar .score,\\n  .status-bar .workspace-state {\\n    min-width: 0;\\n    flex: 0 1 auto;\\n    overflow: hidden;\\n    text-overflow: ellipsis;\\n  }\\n\\n  .status-bar .workspace-state {\",\"new\":\"  .status-bar .status-area .status-compact {\\n    display: flex;\\n    align-items: baseline;\\n    min-width: 0;\\n  }\\n  .status-bar .status-area .status-wide {\\n    display: none;\\n  }\\n\\n  .status-bar .workspace-state {\"},{\"old\":\"    padding-inline: 8px;\\n    overflow: hidden;\\n    white-space: nowrap;\\n    font-size: 10.5px;\",\"new\":\"    padding-inline: 8px;\\n    overflow-x: auto;\\n    white-space: nowrap;\\n    font-size: 10.5px;\"}]}],\"staticProof\":{\"allExactPreimagesUnique\":true,\"inverseRecoversEntireM10SourceBytes\":true,\"evidenceSha256\":\"b796077186cca606d0d5968a6f182a9abbb0ca2370c0b877777193a28748d501\",\"hunks\":5,\"sourceWrites\":false}}")
git=lambda b:hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
assert sha(base/'dist/index.html')==m['baseBuild']
ev='evidence/round14/fixtures/round14-34-zone.floorplan.json';assert sha(base/ev)==m['staticProof']['evidenceSha256']
posts={}
for x in m['paths']:
 b=(base/x['path']).read_bytes();assert git(b)==x['pre'] and b.count(b'\r\n')==b.count(b'\n')
 s=b.decode().replace('\r\n','\n')
 for r in x['replacements']:assert s.count(r['old'])==1;s=s.replace(r['old'],r['new'],1)
 d=s.replace('\n','\r\n').encode();assert git(d)==x['post'];posts[x['path']]=d
 for r in x['replacements'][::-1]:assert s.count(r['new'])==1;s=s.replace(r['new'],r['old'],1)
 assert s.replace('\n','\r\n').encode()==b
receipt={'base':str(base),'build':m['baseBuild'],'staticExact':True,'changedPaths':[{k:x[k]for k in ('path','pre','post','preSha256','postSha256')}for x in m['paths']],'sourceHunks':5,'inverseSourceExact':True,'applied':False,'runnerBlob':'b7d5b7186f61aa1d4c9a2396c9018b6736bab736'}
def inventory(root):
 ps=[]
 for f in ('src','assets'):ps.extend(x for x in (root/f).rglob('*')if x.is_file()and not x.is_symlink())
 ps.extend(root/n for n in ('index.html','package.json','tsconfig.app.json','tsconfig.json','tsconfig.node.json','vite.config.ts'))
 return {str(x.relative_to(root)):git(x.read_bytes())for x in ps}
if a.candidate:
 assert a.receipt and not a.receipt.exists()
 c=a.candidate.resolve();assert c.is_dir()and c!=base and not(base in c.parents or c in base.parents)
 before=inventory(base);assert inventory(c)==before and sha(c/ev)==sha(base/ev)
 temp={}
 for f,data in posts.items():
  q=c/f;assert not q.is_symlink()and git(q.read_bytes())==next(x['pre']for x in m['paths']if x['path']==f)
  t=q.with_name(q.name+'.footer-stage-tmp');assert not t.exists();t.write_bytes(data);temp[q]=t
 for q,t in temp.items():os.replace(t,q)
 after=inventory(c);assert after=={**before,**{x['path']:x['post']for x in m['paths']}}and inventory(base)==before and sha(c/ev)==sha(base/ev)
 receipt.update(applied=True,candidate=str(c),sourceInventoryExact=True,baseUnchanged=True,sourcePathsBefore=len(before),sourcePathsAfter=len(after))
 a.receipt.write_text(json.dumps(receipt,ensure_ascii=False,indent=2))
print(json.dumps(receipt,ensure_ascii=False))
