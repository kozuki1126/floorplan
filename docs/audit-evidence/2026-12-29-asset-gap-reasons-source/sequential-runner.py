"""Independent 1290 then 1289 source-only target harness; root grant only.
No production changes, no build/browser/full suite. Fresh stage/logs, strict pins and one worker."""
from pathlib import Path as P
import argparse,hashlib,json,os,re,shutil,subprocess,sys
BASE=P('/tmp/offline-cg-source-package-combined-final-1287')
BASE_SHA='cb5735dc4843102efa78d20a476dae45be90b6575db68f209afe230944688012'
PLANS=json.loads("{\"1289\":{\"manifest\":{\"terminal\":\"SOURCE_ONLY_SURFACE_QUICK_ROTATION_INTENT_V1\",\"base\":[1287,\"cb5735dc4843102efa78d20a476dae45be90b6575db68f209afe230944688012\"],\"candidate\":[1289,\"b32ef5b4b527d0c989a4fc69b57c7260a7a5c3c9e16caa9e6c8befde2b6d1692\"],\"paths\":[{\"path\":\"src/components/Inspector.tsx\",\"pre\":[213298,\"3f5bb606b87151a48689c69529deff40de4f34dceefcd65268dc86f3c30d7b47\"],\"post\":[211667,\"ed93c86b6a139ab9aad7d835876ad92a81d415b33ff128d75744de54cec51077\"],\"git\":\"7d73c2edab64d9df453d1325128d90f6a0143c1d\"},{\"path\":\"src/components/InspectorFloorPointPilot.tsx\",\"pre\":[214844,\"7cb74f9533874b078287e7105ea9b98b126bdb344d40d7c22b86495563fb8ee1\"],\"post\":[213213,\"46dbd248ce32ed5ab816689f40d5acd5f34a5f78ff78a95a2992e4c815a668a3\"],\"git\":\"5b350b65815216ffac99329f1943ae759889b85e\"},{\"path\":\"src/components/SurfaceQuickRotationControls.test.tsx\",\"pre\":null,\"post\":[4717,\"2fc63efaf33fe61836df991f6eb327de97883254418e3a4df7a784bd12a13ca0\"],\"git\":\"f9efe6c005db05d120f4d35da9888331b361535d\"},{\"path\":\"src/components/SurfaceQuickRotationControls.tsx\",\"pre\":null,\"post\":[3323,\"aa42d31bce3986b706204ed5040084c81baefb234517d5b23c882060d6b59350\"],\"git\":\"ddba49873bd8be8d3aa1d0a7e4794b153591ebb9\"}],\"actual\":false},\"gen\":\"/tmp/surface-quick-rotation-1289-gen.py\",\"genGit\":\"a53031a202ac52b68524c8965bbca54d9b54f541\",\"genSha\":\"409db7f4c2bb9b49d3b3eb0ebaff0062607462b757e6c74c9d3bcfeedfc87cfa\",\"stage\":\"/tmp/offline-cg-source-package-surface-quick-rotation-1289\",\"tests\":[\"src/components/SurfaceQuickRotationControls.test.tsx\",\"src/components/Inspector.test.tsx\",\"src/components/InspectorBasicPlacementOrder.test.tsx\",\"src/lib/fixturePlacement.test.ts\",\"src/lib/floorPointPlacementIntentV1.test.ts\"]},\"1290\":{\"manifest\":{\"terminal\":\"SOURCE_ONLY_PLANNING_ASSET_CAUSE_READOUT_V1\",\"base\":[1287,\"cb5735dc4843102efa78d20a476dae45be90b6575db68f209afe230944688012\"],\"candidate\":[1290,\"947b83ebe3a7478bf7ecdf36ebe7691c717cf1dd6b713219bfb1cb6704695ebf\"],\"paths\":[{\"path\":\"src/components/PlanningAssetCauseReadout.test.tsx\",\"pre\":null,\"post\":[4555,\"e39d8dd2f64102f8534a91e1db6a4837a0e06937e52cbac1224bd8cd3af580e6\"],\"git\":\"991b9b29759a1bc8c126d5f97ceda47423739c70\"},{\"path\":\"src/components/PlanningAssetCauseReadout.tsx\",\"pre\":null,\"post\":[2162,\"eb8e3ba54a8bee88b7281a91a8c1f0c3e55533e1ada94851298d87d63ef9cc44\"],\"git\":\"0dca2eb794ff8bf67f3e109fc403367a9ce182bb\"},{\"path\":\"src/components/PlanningReservationReference.tsx\",\"pre\":[20792,\"8a25dafdef271682aa5c6efae9b2abdd6ba1abd13662822c74b6aac20a522c99\"],\"post\":[21197,\"7c59bff6056651cbd9df3112b7050b475ed0c3f36a1f29682b3f7f1927e3add6\"],\"git\":\"1d6a00bc90fd69cc69c0579aa0f655d2903e23ae\"},{\"path\":\"src/lib/planningAssetCauseReadoutV1.ts\",\"pre\":null,\"post\":[5899,\"4adddc1c54ac031827f591423ca74af44191aa172ab108e8b0a69328481dc8bd\"],\"git\":\"0a39d8c4969695cd139a0d678080ee290349f5d8\"}],\"ledgerAudit\":[{\"id\":\"BL-005\",\"status\":\"integrated_development\",\"archive\":\"assets/pilots/BL005-61-830-18-1-v0.1.0-candidate.zip\",\"archiveSha\":\"f1989fe8eb5f317e4bb6fd021affed9735d1858c0b5d365f1e66d0c6cd2d312f\",\"presetId\":\"storeexpress-61-830-18-1-white-smalltop-open-h1100\"},{\"id\":\"BL-006\",\"status\":\"integrated_development\",\"archive\":\"assets/pilots/BL006-storeexpress-61-838-6-1-v0.1.2-candidate.zip\",\"archiveSha\":\"e09ba0ea80fae5a06b912280b1d8270cc849e8f0ab9509d53a969e7df98c072c\",\"presetId\":\"storeexpress-61-838-6-1-black-flat-open-h910-reference\"},{\"id\":\"BL-010\",\"status\":\"integrated_development\",\"archive\":\"assets/pilots/BL010-rts90std-v0.1.2-candidate.zip\",\"archiveSha\":\"58f1e6603ff0625d09b79ac7b14e46e8fa44629ee24b52ceef2def20dc47141f\",\"presetId\":\"hoshizaki-rts90std-front459\"},{\"id\":\"BL-014\",\"status\":\"integrated_development\",\"archive\":\"assets/pilots/BL014-rt150mncj-v0.1.1-candidate.zip\",\"archiveSha\":\"b0d2af6e1fbdd7b1ceed889e458409265f43d2faea1df43574dbac664d8dc4c8\",\"presetId\":\"hoshizaki-rt150mncj-handle626\"},{\"id\":\"BL-022\",\"status\":\"integrated_development\",\"archive\":\"assets/pilots/maruzen-mrycl06-fixed-lift1190-v0.1.0-candidate.zip\",\"archiveSha\":\"134c8e9e36e0bfc594b57fc0df657e853959f86ef512c02bc7cbffc1a10d69d7\",\"presetId\":\"maruzen-mrycl06-fixed-lift1190\"},{\"id\":\"BL-026\",\"status\":\"blender_candidate\",\"archive\":\"assets/pilots/santa-spf120-d700-h850-unmachined-reference-v0.1.0-candidate.zip\",\"archiveSha\":\"5bb9b345dfc5e178f14b1001f71e92e10b23eaa130970e7b5e9df22e8e3004f0\",\"presetId\":null},{\"id\":\"BL-031\",\"status\":\"blender_candidate_visual_hold\",\"archive\":\"assets/pilots/sdrs-tsr-b090xb-rear-slide-closed-reference-v0.1.0-visual-HOLD.zip\",\"archiveSha\":\"8a389a16f900e5b46675635758cbd36aab58067df2c584e5dd5e0d0bf0e50379\",\"presetId\":null},{\"id\":\"BL-032\",\"status\":\"blender_candidate_visual_hold\",\"archive\":\"assets/pilots/cleansui-mp02-2-external-reference-v0.1.2-visual-HOLD.zip\",\"archiveSha\":\"827e7b128cf6fdae6ca94b7944d10b0944f2456f039743fca621815f13d299de\",\"presetId\":null},{\"id\":\"BL-033\",\"status\":\"support_review\",\"archive\":null,\"archiveSha\":null,\"presetId\":null},{\"id\":\"BL-035\",\"status\":\"integrated_development\",\"archive\":\"evidence/aaa-20261225-1752/vtb20-v011-static-reference-four-view-and-ab.zip\",\"archiveSha\":\"3ca9c5ddf4f77172316c3c1957aa9fdf0979398a738748345a91937b0582ae69\",\"presetId\":\"glory-vtb20-closed-ticket-reference-d360-estimated\"},{\"id\":\"BL-036\",\"status\":\"integrated_development\",\"archive\":\"assets/pilots/maruzen-mihl10-back1325-reference-v0.1.0-candidate.zip\",\"archiveSha\":\"23f4deda9d7e2d524faa9101361ea268e666f4c854a16ae6d4514d3db6b849a3\",\"presetId\":\"maruzen-mihl10-back1325-reference\"},{\"id\":\"BL-042\",\"status\":\"pending_source\",\"archive\":null,\"archiveSha\":null,\"presetId\":null}],\"actual\":false},\"gen\":\"/tmp/planning-asset-cause-1290-gen.py\",\"genGit\":\"1aac1bbcfaf66be23697aad02a9f0d01bee7849f\",\"genSha\":\"898c5fd07c8c67b1414e2dcb379a6194dd7e04720317c88818159cb17c264df7\",\"stage\":\"/tmp/offline-cg-source-package-planning-asset-cause-1290\",\"tests\":[\"src/components/PlanningAssetCauseReadout.test.tsx\",\"src/components/PlanningReservationReference.test.tsx\",\"src/lib/planningReservationReference.test.ts\",\"src/lib/floorPointPlacementIntentV1.test.ts\",\"src/lib/fixtureModelStatus.test.ts\",\"src/lib/businessSampleDocument.test.ts\"]}}")
H=lambda b:hashlib.sha256(b).hexdigest()
def sig(b):return [len(b),H(b)]
def git(b):return hashlib.sha1(f'blob {len(b)}\0'.encode()+b).hexdigest()
def inventory(root):
 d={}
 for p in (root/'src').rglob('*'):
  assert not p.is_symlink()
  if p.is_file():d[str(p.relative_to(root))]=sig(p.read_bytes())
 return d
def invsha(d):return H(''.join(f'{k}\0{n}\0{h}\n' for k,(n,h) in sorted(d.items())).encode())
def fresh(p):assert not os.path.lexists(p),str(p)
def memory():
 m=int(re.search(r'^MemAvailable:\s+(\d+) kB$',P('/proc/meminfo').read_text(),re.M).group(1))
 assert m>=4194304,('resource HOLD before execution',m)
def pre():
 a=inventory(BASE);assert len(a)==1287 and invsha(a)==BASE_SHA
 overlays=[]
 for plan in PLANS.values():
  rows=plan['manifest']['paths'];o={}
  for r in rows:
   assert a.get(r['path'])==r['pre'];o[r['path']]=r['post']
  d={**a,**o};assert [len(d),invsha(d)]==plan['manifest']['candidate'];overlays.append(o)
 assert not set(overlays[0])&set(overlays[1])
 d={**a,**overlays[0],**overlays[1]}
 return {"terminal":"INDEPENDENT_STAGE_VIRTUAL_EXACT","base":[len(a),invsha(a)],"candidate1290":PLANS['1290']['manifest']['candidate'],"candidate1289":PLANS['1289']['manifest']['candidate'],"overlap":[],"combinedVirtualOnly":[len(d),invsha(d)]}
def verify(plan):
 stage=P(plan['stage']);a=inventory(BASE);b=inventory(stage);assert [len(a),invsha(a)]==[1287,BASE_SHA]
 assert [len(b),invsha(b)]==plan['manifest']['candidate']
 assert {k for k in a.keys()|b.keys() if a.get(k)!=b.get(k)}=={r['path'] for r in plan['manifest']['paths']}
 for p in (stage/'src').rglob('*'):
  if p.is_file():assert p.stat().st_nlink==1 and not p.is_symlink(),str(p)
 for name in ['vite.config.ts','package.json','package-lock.json','tsconfig.app.json','tsconfig.node.json','tsconfig.json','index.html']:
  assert (stage/name).is_file() and not (stage/name).is_symlink() and (stage/name).read_bytes()==(BASE/name).read_bytes()
 for path in plan['tests']:assert (stage/path).is_file()
 return stage
def stage_candidate(plan):
 pre();g=P(plan['gen']);assert sig(g.read_bytes())[1]==plan['genSha'] and git(g.read_bytes())==plan['genGit']
 stage=P(plan['stage']);payload=P(str(stage)+'-payload');receipt=P(str(stage)+'-stage.json')
 for p in [stage,payload,receipt]:fresh(p)
 assert shutil.disk_usage(stage.parent).free>=100*1024*1024
 out=subprocess.check_output([sys.executable,'-B',str(g),'--base',str(BASE),'--payload',str(payload)],text=True)
 actual=json.loads(out);assert actual==plan['manifest']
 stage.mkdir()
 for name in ['src','assets','scripts']:
  shutil.copytree(BASE/name,stage/name,symlinks=True,copy_function=shutil.copy2)
 for name in ['vite.config.ts','package.json','package-lock.json','tsconfig.app.json','tsconfig.node.json','tsconfig.json','index.html','README.md']:
  shutil.copy2(BASE/name,stage/name)
 for name in ['node_modules','public','docs','artifacts','evidence']:
  p=BASE/name;assert p.is_symlink();(stage/name).symlink_to(p.resolve(strict=True),target_is_directory=True)
 for row in plan['manifest']['paths']:
  path=row['path'];src=payload/path;dst=stage/path
  b=src.read_bytes();assert sig(b)==row['post'] and git(b)==row['git']
  assert (sig(dst.read_bytes()) if dst.exists() else None)==row['pre']
  dst.parent.mkdir(parents=True,exist_ok=True)
  # Source copies have private inodes, never mutate the base.
  tmp=dst.with_name(dst.name+'.source-candidate-tmp');fresh(tmp);tmp.write_bytes(b);os.replace(tmp,dst)
 verify(plan)
 receipt.write_text(json.dumps({"terminal":"SOURCE_ONLY_PRIVATE_STAGE_EXACT","stage":str(stage),"generator":str(g),"generatorGit":plan['genGit'],"candidate":plan['manifest']['candidate'],"sourceNonTargetExact":True,"sourcePrivateInodes":True,"baseUnchanged":True},indent=2)+'\n')
 print(receipt.read_text(),flush=True)
def env():
 e=os.environ.copy();e.pop('VITE_FLOOR_POINT_PLACEMENT_PILOT',None);e.pop('VITE_FICTIONAL_PROJECT_CATALOG_CANDIDATE',None);return e
def execute(plan,task):
 stage=verify(plan);memory()
 if task=='target':cmd=['./node_modules/.bin/vitest','run','--maxWorkers=1','--exclude','evidence/**',*plan['tests']]
 else:
  witness=P(str(stage)+'-target.json');data=json.loads(witness.read_bytes())
  assert data['terminal']=='TARGET_PASS_ONLY' and data['source']==plan['manifest']['candidate']
  assert H(P(str(stage)+'-target.log').read_bytes())==data['logSha256']
  cmd=['./node_modules/.bin/tsc','--noEmit','-p','tsconfig.app.json']
 log=P(str(stage)+'-'+task+'.log');receipt=P(str(stage)+'-'+task+'.json')
 fresh(log);fresh(receipt)
 with log.open('xb')as f:result=subprocess.run(cmd,cwd=stage,env=env(),stdout=f,stderr=subprocess.STDOUT)
 # Preserve failure even if source guard subsequently fails.
 raw=log.read_bytes();checks={}
 try:verify(plan);checks['sourceExact']=True
 except Exception as e:checks={'sourceExact':False,'sourceError':str(e)}
 if task=='target':
  m=re.search(rb'Test Files\s+(\d+) passed \((\d+)\)',raw);n=re.search(rb'Tests\s+(\d+) passed \((\d+)\)',raw)
  checks['targetFilesExact']=bool(m and int(m[1])==int(m[2])==len(plan['tests']))
  checks['testsAllPass']=bool(n and int(n[1])==int(n[2]) and int(n[1])>0)
  checks['testCount']=int(n[1]) if n else None
 ok=result.returncode==0 and checks['sourceExact'] and (task!='target' or checks['targetFilesExact'] and checks['testsAllPass'])
 terminal=('TARGET_PASS_ONLY' if task=='target' else 'APP_TSC_PASS_ONLY') if ok else 'HOLD'
 receipt.write_text(json.dumps({"terminal":terminal,"task":task,"source":plan['manifest']['candidate'],"argv":cmd,"returncode":result.returncode,"logSha256":H(raw),"logBytes":len(raw),**checks},indent=2)+'\n');print(receipt.read_text(),flush=True)
 if not ok:sys.exit(result.returncode or 2)
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('candidate',choices=['1290','1289','both']);p.add_argument('action',choices=['pre','stage','target','tsc','run']);a=p.parse_args()
 if a.action=='pre':print(json.dumps(pre(),indent=2));sys.exit(0)
 assert a.candidate!='both';plan=PLANS[a.candidate]
 if a.action=='stage':stage_candidate(plan)
 elif a.action=='run':execute(plan,'target');execute(plan,'tsc')
 else:execute(plan,a.action)
