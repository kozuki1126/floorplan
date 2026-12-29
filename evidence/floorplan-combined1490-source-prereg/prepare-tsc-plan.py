from pathlib import Path as P
import hashlib,json,re
D=P(__file__).resolve().parent;I=P('/tmp/floorplan-combined1504-initial-actual');C=I/'candidate';OLD=P('/tmp/inspector-wall-gap-disclosure1490-requal/tsc-plan.json')
def H(b):return hashlib.sha256(b).hexdigest()
def meta(p):
 b=p.read_bytes();return {'bytes':len(b),'sha256':H(b),'git':hashlib.sha1(f'blob {len(b)}\0'.encode()+b).hexdigest()}
def inv(r,sub):return {p.relative_to(r).as_posix():[p.stat().st_size,H(p.read_bytes())]for p in(r/sub).rglob('*')if p.is_file()and not p.is_symlink()}
def fp(d):return[len(d),H(''.join(k+'\0'+str(n)+'\0'+h+'\n'for k,(n,h)in sorted(d.items())).encode())]
s=json.loads((D/'source-proof.json').read_text());src=inv(C,'src');assert fp(src)==s['candidateSource'] and fp(inv(C,'scripts'))==s['scripts']
assert meta(I/'initial-final.json')['git']=='8d5c4935520dd6bac9a8a8043eb72edc1f5f4419'
def data(module,key):
 return json.loads(re.search(r'(?:export )?const '+key+r'=(\[.*?\]) as const;', (C/module).read_text(),re.S)[1])
old=json.loads(OLD.read_text())
specs={}
for mode,p in old['profiles'].items():
 specs[mode]=[{'file':r['file'],'module':r['module'],'edits':data(r['module'],r['edits']),'expectedInputSHA':r['inputSHA'],'expectedOutputSHA':r['outputSHA']}for r in p['steps']]
tenantModule='src/lib/tenantHandoffCoveragePrivateBuildV1.ts';app='src/App.tsx';panel='src/components/ArchiveGeneratedReferencePanelV1.tsx'
specs['tenant']=[{'file':app,'module':tenantModule,'edits':data(tenantModule,'TENANT_HANDOFF_COVERAGE_APP_EDITS_V1')}]
defs=[]
module='src/lib/archiveGeneratedPrivateBuildTransformV1.ts';defs.append({'file':app,'module':module,'edits':data(module,'ARCHIVE_GENERATED_PRIVATE_APP_EDITS_V1')})
for n,m in [(1,2),(2,3)]:
 module=f'src/lib/archiveGeneratedPrivateBuildTransformV{m}.ts';pairs=[(f"import {{ArchiveGeneratedReferencePanelV{n}}} from './components/ArchiveGeneratedReferencePanelV{n}';",f"import {{ArchiveGeneratedReferencePanelV{m}}} from './components/ArchiveGeneratedReferencePanelV{m}';"),(f'<ArchiveGeneratedReferencePanelV{n} scope={{archivePrivateReferenceScope}} readScope={{readArchivePrivateReferenceScope}}/>',f'<ArchiveGeneratedReferencePanelV{m} scope={{archivePrivateReferenceScope}} readScope={{readArchivePrivateReferenceScope}}/>')]
 text=(C/module).read_text();assert all(a in text and b in text for a,b in pairs);defs.append({'file':app,'module':module,'edits':[{'before':a,'after':b}for a,b in pairs]})
pairs=[("import {loadPrivateGeneratedArchiveReference} from '../lib/archiveGeneratedPrivateLoaderV1';","import {loadPrivateGeneratedArchiveReference} from '../lib/archiveGeneratedPrivateLoaderV1';\nimport {ArchiveBL031PlanComparisonCardV1} from './ArchiveBL031PlanComparisonCardV1';"),('    <span style={{fontSize:12}}>{v.receipt.support}</span>',"    <span style={{fontSize:12}}>{v.receipt.support}</span>\n    {v.lease&&v.receipt.reservation==='BL031'&&<ArchiveBL031PlanComparisonCardV1 scope={scope} readScope={readScope} lease={v.lease}/>}")]
defs.append({'file':panel,'module':'src/lib/archiveBL031PrivateLegacyTransformV1.ts','edits':[{'before':a,'after':b}for a,b in pairs]})
specs['archive-v3']=defs
profiles={}
for mode,steps in specs.items():
 texts={};rows=[]
 for row in steps:
  f=row['file'];a=texts.get(f,(C/f).read_bytes().decode());h=H(a.encode())
  if 'expectedInputSHA'in row:assert h==row['expectedInputSHA']
  t=a
  for e in row['edits']:assert t.count(e['before'])==1 and e['after']not in t;t=t.replace(e['before'],e['after'],1)
  r=t
  for e in reversed(row['edits']):assert r.count(e['after'])==1;r=r.replace(e['after'],e['before'],1)
  assert r==a;hout=H(t.encode())
  if 'expectedOutputSHA'in row:assert hout==row['expectedOutputSHA']
  texts[f]=t;rows.append({'file':f,'module':row['module'],'moduleMeta':meta(C/row['module']),'inputSHA':h,'outputSHA':hout,'edits':row['edits']})
 changes={k:[len(t.encode()),H(t.encode())]for k,t in texts.items()}
 assert changes==s['physicalProfiles'][mode]['changedFiles'] and fp({**src,**changes})==s['physicalProfiles'][mode]['source']
 profiles[mode]={'steps':rows,'changedFiles':changes,'transformedSource':s['physicalProfiles'][mode]['source']}
out={'terminal':'SOURCE_ONLY_COMBINED1504_SIX_TSC_PLAN','source':s['candidateSource'],'scripts':s['scripts'],'initialActualManifest':'d84378ead296f97aac7603e41299491d990c0f71','initialFinalReceipt':meta(I/'initial-final.json'),'initialStageReceipt':meta(I/'stage.json'),'rootAuditSvgOriginalUnchanged':json.loads((I/'initial-final.json').read_text())['rootAuditSvgOriginalUnchanged'],'sourceProofSHA':meta(D/'source-proof.json')['sha256'],'initialRunnerSHA':meta(D/'run-initial.py')['sha256'],'profiles':profiles,'expectedDefaultTsc':['app','node'],'expectedTransformedTsc':['compact','compact-extended','tenant','archive-v3'],'noStageOrActual':True,'noBrowser':True,'noAdoption':True}
(D/'tsc-plan.json').write_text(json.dumps(out,ensure_ascii=False,indent=2)+'\n')
print('profiles', {k:v['transformedSource']for k,v in profiles.items()},'plan',meta(D/'tsc-plan.json'))
