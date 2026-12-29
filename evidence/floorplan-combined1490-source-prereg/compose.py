from pathlib import Path as P
import json,hashlib,shutil,re,itertools
D=P(__file__).resolve().parent;OUT=D/'payload'
B=P('/workspace/scratch/ccdb7c42ce26/hibiki-h1-private-export-v1-1490-work/candidate')
CW=P('/tmp/inspector-wall-gap-disclosure1490-requal')
TC=P('/tmp/tenant-handoff-coverage-private-v1-1490-payload');TW=P('/tmp/tenant-handoff-coverage-private-v1-1495-work/candidate')
BC=P('/tmp/bl031-v3-private-seam-source');BW=P('/tmp/bl031-v3-private-seam-1495-work/candidate')
def H(b):return hashlib.sha256(b).hexdigest()
def meta(p):
 b=p.read_bytes();return {'bytes':len(b),'sha256':H(b),'git':hashlib.sha1(f'blob {len(b)}\0'.encode()+b).hexdigest()}
def inv(r,sub):
 return {p.relative_to(r).as_posix():[p.stat().st_size,H(p.read_bytes())]for p in (r/sub).rglob('*')if p.is_file()and not p.is_symlink()and '__pycache__'not in p.parts}
def fp(d):return [len(d),H(''.join(k+'\0'+str(n)+'\0'+h+'\n'for k,(n,h)in sorted(d.items())).encode())]
def txt(p):return p.read_bytes().decode()
def apply(s,rows):
 t=s
 for a,b in rows:assert t.count(a)==1 and b not in t,(a[:100],t.count(a));t=t.replace(a,b,1)
 return t
def inverse(t,rows):
 for a,b in reversed(rows):assert t.count(b)==1;t=t.replace(b,a,1)
 return t
base=inv(B,'src');baseSource=fp(base);scripts=fp(inv(B,'scripts'))
assert baseSource==[1490,'ea17acde35c89824d353ea64f852ba20e5059807c33d40ca2f989f2c9678ba0c']and scripts==[76,'600e39c5c1518ff6e9074ce458be8bb94b91c707801cbab1d4e71c212c15bb8c']
cp=json.loads((CW/'source-proof.json').read_text());tp=json.loads((TC/'prereg.json').read_text());bp=json.loads((BC/'prereg-receipt.json').read_text())
L={'compact':(CW/'payload',{k:v['new']for k,v in cp['sourceEntries'].items()if k.startswith('src/')},cp['candidateSource'],P('/tmp/inspector-wall-gap-disclosure1494-initial-actual/candidate')),
 'tenant':(TW,tp['sourceDelta'],tp['privateCandidateSource'],TW),
 'bl031':(BC,bp['delta'],bp['candidateSource'],BW)}
sourceEntries={};laneSources={}
for lane,(payload,delta,expected,actual)in L.items():
 assert not set(delta)&set(base)and not set(delta)&set(sourceEntries)
 a=inv(actual,'src');assert fp(a)==expected and all(a[k]==v for k,v in base.items())and set(a)-set(base)==set(delta)
 for k,v in delta.items():
  m=meta(payload/k);assert all(m[x]==y for x,y in v.items()) and meta(actual/k)==m
  p=OUT/k;p.parent.mkdir(parents=True,exist_ok=True);shutil.copy2(payload/k,p);sourceEntries[k]={'lane':lane,'old':None,'new':meta(p)}
 laneSources[lane]=expected
assert len(sourceEntries)==14
# Each Vite lane is insertion-only and exactly independently reversible.
v=txt(B/'vite.config.ts');assert meta(B/'vite.config.ts')['git']=='261fe0e35d44ae911cd508f891f18d8a4c368ace'
def line(marker):found=[x for x in v.splitlines()if marker in x];assert len(found)==1,(marker,found);return found[0]
def before(a,b):return(a,b+'\n'+a)
def after(a,b):return(a,a+'\n'+b)
importcompact=line("from './src/lib/floorPointCompactTouchPrivateBuildV1'")
compacthook=line('if(path===floorPointKeyboardControlsPath)return {code:transformFloorPointCompactControlsV1')
c=[after(importcompact,"import {transformInspectorCompactWallGapV1} from './src/lib/inspectorCompactWallGapBuildV1';"),after(compacthook," if(path===floorPointInspectorPath)return {code:transformInspectorCompactWallGapV1(code,createHash('sha256').update(code,'utf8').digest('hex'),floorPointExtended),map:null};")]
tv=txt(TC/'vite.config.ts');tplugin=re.search(r"const tenantHandoffCoveragePlugin:Plugin=.*?\n}};",tv,re.S)[0]
t=[before(line("from './src/lib/hibikiHierarchyReferencePrivateBuildV1'"),"import {resolveTenantHandoffCoveragePrivateBuildV1,transformTenantHandoffCoveragePrivateAppV1} from './src/lib/tenantHandoffCoveragePrivateBuildV1';"),before(line('const hibikiHierarchyReferencePrivate='),'const tenantHandoffCoveragePrivate=resolveTenantHandoffCoveragePrivateBuildV1(process.env);'),after(line('const openingPairAppPath='),tplugin),('  plugins: [...(openingPairPrivate?', '  plugins: [...(tenantHandoffCoveragePrivate?[tenantHandoffCoveragePlugin]:[]),...(openingPairPrivate?')]
bv=txt(BC/'vite.config.ts');legacyPath=re.search(r'^const archiveBL031LegacyPanelPath=.*?;$',bv,re.M)[0];legacyHook=re.search(r'^  if\(archiveGeneratedV3Private&&path===archiveBL031LegacyPanelPath\).*?;$',bv,re.M)[0]
b=[after(line("from './src/lib/archiveGeneratedPrivateBuildTransformV3'"),"import {transformArchiveBL031PrivateLegacyV1} from './src/lib/archiveBL031PrivateLegacyTransformV1';"),before(line('const archiveGeneratedPrivatePlugin:Plugin='),legacyPath),before(line('return path===openingPairAppPath?{code:(archiveGeneratedV3Private?'),legacyHook)]
veds={'compact':c,'tenant':t,'bl031':b}
standalone={'compact':CW/'payload/vite.config.ts','tenant':TC/'vite.config.ts','bl031':BC/'vite.config.ts'}
for k,rows in veds.items():
 own=apply(v,rows);assert own==txt(standalone[k]) and inverse(own,rows)==v
# Commutativity check all six lane orders; any anchor collision blocks combination.
merged=None
for order in itertools.permutations(veds):
 current=v
 for lane in order:current=apply(current,veds[lane])
 if merged is None:merged=current
 else:assert current==merged
 for lane in reversed(order):current=inverse(current,veds[lane])
 assert current==v
(OUT/'vite.config.ts').write_bytes(merged.encode());sourceEntries['vite.config.ts']={'lane':'combined-9-insertions','old':meta(B/'vite.config.ts'),'new':meta(OUT/'vite.config.ts')}
assert len(sourceEntries)==15
h1lines=[x for x in v.splitlines()if 'hibikiHierarchyReferencePrivate' in x or 'hibikiHierarchyReferencePrivateBuildV1' in x];assert len(h1lines)==5 and all(merged.count(x)==v.count(x)for x in h1lines)
cand={**base,**{k:[r['new']['bytes'],r['new']['sha256']]for k,r in sourceEntries.items()if k.startswith('src/')}}
source=fp(cand);assert source[0]==1504
# Physical transform profiles remain individually disjoint. Tenant and V3 both App,
# but tenant resolver DENIES simultaneous flags before any transforms.
def transform(s,rows):
 t=apply(s,rows);assert inverse(t,rows)==s;return t
def data_edits(module,key):
 return [(x['before'],x['after'])for x in json.loads(re.search(r'(?:export )?const '+key+r'=(\[.*?\]) as const;',txt(module),re.S)[1])]
profiles={}
cPlan=json.loads((CW/'tsc-plan.json').read_text())
for mode,p in cPlan['profiles'].items():
 texts={}
 for row in p['steps']:
  file=row['file'];mod=OUT/row['module'] if (OUT/row['module']).exists()else B/row['module'];assert meta(mod)==row['moduleMeta']
  s=texts.get(file,txt(B/file));assert H(s.encode())==row['inputSHA']
  pairs=data_edits(mod,row['edits']);assert len(pairs)==row['count'];t=transform(s,pairs);assert H(t.encode())==row['outputSHA'];texts[file]=t
 changes={k:[len(t.encode()),H(t.encode())]for k,t in texts.items()};assert changes==p['changedFiles']
 profiles[mode]={'source':fp({**cand,**changes}),'changedFiles':changes,'stepsFrom':'exact prior compact1494 physical TSC plan','priorPhysicalSource':p['transformedSource']}
# Tenant exact App only.
app='src/App.tsx';s=txt(B/app);assert H(s.encode())==tp['originalAppSHA256']
tenant=transform(s,data_edits(OUT/'src/lib/tenantHandoffCoveragePrivateBuildV1.ts','TENANT_HANDOFF_COVERAGE_APP_EDITS_V1'))
assert H(tenant.encode())==tp['transformedAppSHA256']and tenant==txt(P('/tmp/tenant-handoff-coverage-private-v1-1495-work/transformed')/app)
changes={app:[len(tenant.encode()),H(tenant.encode())]}
profiles['tenant']={'source':fp({**cand,**changes}),'changedFiles':changes,'priorPhysicalSource':tp['privateTransformedSource']}
# Archive V3 App existing chain + V3-only legacy seam, exact prior physical source.
v1=data_edits(B/'src/lib/archiveGeneratedPrivateBuildTransformV1.ts','ARCHIVE_GENERATED_PRIVATE_APP_EDITS_V1')
a=transform(s,v1)
for n,m in [(1,2),(2,3)]:
 pairs=[(f"import {{ArchiveGeneratedReferencePanelV{n}}} from './components/ArchiveGeneratedReferencePanelV{n}';",f"import {{ArchiveGeneratedReferencePanelV{m}}} from './components/ArchiveGeneratedReferencePanelV{m}';"),(f'<ArchiveGeneratedReferencePanelV{n} scope={{archivePrivateReferenceScope}} readScope={{readArchivePrivateReferenceScope}}/>',f'<ArchiveGeneratedReferencePanelV{m} scope={{archivePrivateReferenceScope}} readScope={{readArchivePrivateReferenceScope}}/>')]
 a=transform(a,pairs)
assert H(a.encode())==bp['transformedAppSHA256']and a==txt(BC/'transformed-v3-App.tsx')
panel='src/components/ArchiveGeneratedReferencePanelV1.tsx';original=txt(B/panel);assert H(original.encode())==bp['baseV1PanelSHA256']
pairs=[("import {loadPrivateGeneratedArchiveReference} from '../lib/archiveGeneratedPrivateLoaderV1';","import {loadPrivateGeneratedArchiveReference} from '../lib/archiveGeneratedPrivateLoaderV1';\nimport {ArchiveBL031PlanComparisonCardV1} from './ArchiveBL031PlanComparisonCardV1';"),('    <span style={{fontSize:12}}>{v.receipt.support}</span>',"    <span style={{fontSize:12}}>{v.receipt.support}</span>\n    {v.lease&&v.receipt.reservation==='BL031'&&<ArchiveBL031PlanComparisonCardV1 scope={scope} readScope={readScope} lease={v.lease}/>}")]
z=transform(original,pairs);assert H(z.encode())==bp['transformedPanelSHA256']and z==txt(BC/'transformed-v1-panel.tsx')
changes={app:[len(a.encode()),H(a.encode())],panel:[len(z.encode()),H(z.encode())]}
profiles['archive-v3']={'source':fp({**cand,**changes}),'changedFiles':changes,'priorPhysicalSource':bp['transformedSource']}
result={'terminal':'SOURCE_ONLY_COMBINED1490_3_LANES_EXACT','baseCommit':'0f4076bd9673c22459366ba7c28fa31f3b5e690a','baseSource':baseSource,'candidateSource':source,'scripts':scripts,'laneCandidateSource':laneSources,'sourceEntries':sourceEntries,'viteLaneEdits':{k:[{'before':a,'after':b}for a,b in v]for k,v in veds.items()},'viteCommutativeAllSixOrders':True,'vitaInverseExact':True,'h1RoutingExact':h1lines,'allInheritedSourceBytesUnchanged':True,'physicalProfiles':profiles,'tenantAndArchiveAppBothTransformSameFileButMutuallyExclusive':True,'tenantNewFlagOnly':True,'noNewCompactOrV3Flag':True,'noStageOrActual':True,'noBrowserOrAdoption':True}
(D/'source-proof.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
print('candidate',source,'Vite',meta(OUT/'vite.config.ts'),'profiles',{k:v['source']for k,v in profiles.items()})
