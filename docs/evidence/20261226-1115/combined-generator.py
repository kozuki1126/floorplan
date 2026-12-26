"""Source-only stage creation after independent full four-width A0/B receipts PASS.
No build, browser, Git ref changes, or shared source edits. Fail closed while B running.
"""
from pathlib import Path
import ast,hashlib,json,os,shutil
W=Path('/workspace/scratch/ccdb7c42ce26')
O=W/'spf-ui-compact-combined-static'
B=W/'utility-price-adopted-spf-current'
D=W/'spf-utility-dark-reference-actions-current'
G=W/'spf-utility-model-asset-library-compact-current'
S=W/'spf-utility-dark-glb-combined-current'
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
src=lambda r:{p.relative_to(r).as_posix():sha(p)for p in (r/'src').rglob('*')if p.is_file()}
build='e2669c14f23261bfb4c2908bf2e3bca6b08b2c71d600396ea8488aa48d9e1171'
assert sha(B/'dist/index.html')==build
dm=W/'m11-dark-reference-actions-static/spf-utility-rebase-manifest.json'
gm=W/'model-asset-library-compact-design/spf-utility-library-compact-manifest.json'
dark=json.loads(dm.read_text());glb=json.loads(gm.read_text())
assert dark['base']==glb['base']==str(B) and Path(dark['stage'])==D and Path(glb['stage'])==G
# The immutable local stage receipts are validated even if run directories exist.
receipts={
 'darkA0':W/'dark-spf-proof/actual/A0/receipt.json',
 'darkB':W/'dark-spf-proof/actual/B/receipt.json',
 'glbA0':W/'spf-utility-glb-compact-actual-proof/A0/receipt.json',
 'glbB':W/'spf-utility-glb-compact-actual-proof/B/receipt.json',
}
proof={}
for k,p in receipts.items():
 raw=p.read_bytes();d=json.loads(raw);isDark=k.startswith('dark');isB=k.endswith('B')
 expectedCount=28 if isDark else 8
 passed=d['pass'] is True if isDark else d['outcome']=='PASS'
 assert passed and len(d['runs'])==expectedCount and set(d['widths'])=={1440,1281,390,320},('independent proof not yet PASS',k,len(d['runs']),d.get('pass',d.get('outcome')))
 assert all(not v['errors'] and v['checks'] and all(v['checks'].values())for v in d['runs'].values())
 expectedBuild=sha((D if isDark else G)/'dist/index.html') if isB else build
 assert d['buildSha' if isDark else 'build']==expectedBuild
 assert d['mode' if isDark else 'lane']==('candidate' if isDark and isB else 'baseline' if isDark else 'B' if isB else 'A0')
 # All original case checks and exact source pins must survive; no reuse of partial receipts.
 for q,h in d['sourcePins'].items():
  root=(D if isDark else G)if isB else B;f=root/q
  assert (not f.exists() and not f.is_symlink()) if h is None else f.is_file()and sha(f)==h,(k,q)
 proof[k]={'path':str(p),'sha256':hashlib.sha256(raw).hexdigest(),'build':expectedBuild,'runs':expectedCount,'checks':sum(len(v['checks'])for v in d['runs'].values())}
# Independent actual B must explicitly have cross-build parity, not merely local proof.
for p in [receipts['darkB'],receipts['glbB']]:
 d=json.loads(p.read_text())
 assert all(any('baseline bytes exact ' in k or 'cross build exact ' in k for k in r['checks'])for r in d['runs'].values()),str(p)
# Exact disjoint source delta checks before writing a stage.
base=src(B);ds=src(D);gs=src(G)
dd={x['path']:x for x in dark['paths']};gd={x['path']:x for x in glb['paths']}
assert len(base)==942 and len(dd)==2 and len(gd)==5 and not set(dd)&set(gd)
for other,delta in [(ds,dd),(gs,gd)]:
 assert {k:v for k,v in other.items()if base.get(k)!=v}=={k:x['postSha256'] for k,x in delta.items()} and not set(base)-set(other)
 assert all(base.get(k)==x['preSha256']for k,x in delta.items())
assert sum(x['preSha256'] is None for x in gd.values())==3
assert not S.exists(),S
S.mkdir()
for f in B.iterdir():
 if f.name in ('dist','floorplan-a3-audit.svg'):continue
 if f.is_symlink():(S/f.name).symlink_to(f.resolve(),target_is_directory=f.resolve().is_dir())
 elif f.is_dir():assert f.name=='src';shutil.copytree(f,S/f.name,copy_function=os.link,symlinks=True)
 else:os.link(f,S/f.name)
for root,delta in [(D,dd),(G,gd)]:
 for k,x in delta.items():
  if (S/k).exists():(S/k).unlink()
  shutil.copy2(root/k,S/k)
after=src(S);union=dd|gd
assert len(after)==945 and {k:v for k,v in after.items()if base.get(k)!=v}=={k:x['postSha256']for k,x in union.items()} and not set(base)-set(after)
assert all(os.stat(B/k).st_ino==os.stat(S/k).st_ino for k in base if k not in union)
for key in ['spfFourPreserved','utilityFourPreserved','priceFourPreserved','blackLgSixUnchangedPlusSpfPanelSuccessor','detailFourUnchangedPins','sectionThreeUnchanged','appRendererStyleUnchanged']:
 for m in [dark,glb]:
  for k,h in m.get(key,{}).items():
   if k not in union:assert after[k]==h
# Complete source inventory digest as additional immutable identity.
digest=lambda d:hashlib.sha256(json.dumps(d,sort_keys=True,separators=(',',':')).encode()).hexdigest()
manifest={'scope':'both independent full actual proofs PASS; exact source union only, combined runtime untested, existing independent evidence preserved','base':str(B),'baseDistSha256':build,'stage':str(S),'baseSourceCount':len(base),'candidateSourceCount':len(after),'unchangedHardlinkedSourceCount':sum(k not in union for k in base),'baseInventorySha256':digest(base),'combinedInventorySha256':digest(after),'paths':list(union.values()),'darkPaths':list(dd),'glbPaths':list(gd),'independentProofs':proof,'sourceManifests':{str(dm):sha(dm),str(gm):sha(gm)},'preserved':{k:after[k] for k in sorted(set(dark['spfFourPreserved'])|set(dark['utilityFourPreserved'])|set(dark['priceFourPreserved'])|set(dark['blackLgSixUnchangedPlusSpfPanelSuccessor'])|{'src/App.tsx','src/components/ThreePreview.tsx','src/styles.css'})},'status':'SOURCE_UNION_EXACT_NOT_TESTED'}
mp=O/'combined-manifest.json';mp.write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n');mh=sha(mp)
# Candidate-only runners: extra source pins and baseline receipt exact identity.
# All old original checks, action order, baseline source oracle, fixture and thresholds remain.
dsrc=W/'m11-dark-reference-actions-static/run-dark-reference-actions-spf-utility-v2-drawer.py';s=dsrc.read_text()
anchor="expected={k:v[int(candidate)]for k,v in pins.items()}|common";assert s.count(anchor)==1
extra={k:x['postSha256']for k,x in gd.items()}
s=s.replace(anchor,anchor+"\nassert candidate and a.baseline_receipt_sha=="+repr(proof['darkA0']['sha256'])+"\nassert sha(Path("+repr(str(mp))+"))=="+repr(mh)+"\nassert a.source_root.resolve()==Path("+repr(str(S))+").resolve()\nexpected=expected|"+repr(extra))
# Original old baseline sourcePins comparison uses original pins+common and remains exact.
ast.parse(s);(O/'run-combined-dark-B.py').write_text(s)
gsrc=W/'model-asset-library-compact-design/run-glb-library-actual-spf.py';s=gsrc.read_text()
anchor="pins.update({x['path']:x['postSha256'] if candidate else x['preSha256'] for x in manifest['paths']})";assert s.count(anchor)==1
extra={k:x['postSha256']for k,x in dd.items()}
s=s.replace(anchor,anchor+"\nassert candidate and a.baseline_receipt_sha=="+repr(proof['glbA0']['sha256'])+"\nassert sha(Path("+repr(str(mp))+"))=="+repr(mh)+"\nassert a.source_root.resolve()==Path("+repr(str(S))+").resolve()\noriginalBaselinePins={**pins,**{x['path']:x['preSha256']for x in manifest['paths']}}\npins.update("+repr(extra)+")")
anchor="expectedBase={**pins,**{x['path']:x['preSha256']for x in manifest['paths']}};";assert s.count(anchor)==1;s=s.replace(anchor,"expectedBase=originalBaselinePins;")
ast.parse(s);(O/'run-combined-glb-B.py').write_text(s)
print(json.dumps({'stage':str(S),'manifestSha256':mh,'sourceCount':len(after),'changedPaths':list(union),'independentProofs':proof,'runnerDarkSha256':sha(O/'run-combined-dark-B.py'),'runnerGlbSha256':sha(O/'run-combined-glb-B.py')},indent=2))
