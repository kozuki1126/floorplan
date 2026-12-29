from pathlib import Path as P
import json,hashlib,tarfile,re
D=P(__file__).resolve().parent
A=P('/tmp/hibiki-h1-private-export-v1-1490-full-matrix-archive')
RAW=P('/tmp/hibiki-h1-private-export-v1-1490-inherited-raw-archive')
ROOTPLAN=P('/tmp/hibiki-h1-private-export-v1-1490-safe-matrix/plan.json')
def H(b):return hashlib.sha256(b).hexdigest()
def meta(p):
 b=p.read_bytes();return {'bytes':len(b),'sha256':H(b),'git':hashlib.sha1(f'blob {len(b)}\0'.encode()+b).hexdigest()}
s=json.loads((D/'source-proof.json').read_text());prior=json.loads((A/'manifest.json').read_text());audit=json.loads((A/'independent-matrix.json').read_text());r=json.loads((RAW/'independent-raw-audit.json').read_text());p=json.loads(ROOTPLAN.read_text())
assert s['baseSource']==audit['source']==r['source']==prior['source'] and audit['planSHA256']==meta(ROOTPLAN)['sha256'] and audit['positive27']and audit['negative77ExactMessageNoDist']and r['all76RawCurrentByteExactToPrior']and meta(A/'matrix-actual.tar.gz')==prior['pack']
v=(D/'payload/vite.config.ts').read_text();tenant=(D/'payload/src/lib/tenantHandoffCoveragePrivateBuildV1.ts').read_text()
flag=re.search(r"TENANT_HANDOFF_COVERAGE_PRIVATE_FLAG_V1='([^']+)'",tenant)[1]
other=json.loads(re.search(r'TENANT_HANDOFF_COVERAGE_OTHER_FLAGS_V1=(\[.*?\]) as const;',tenant,re.S)[1]);assert len(other)==len(set(other))==23
assert set(other)==set().union(*(set(x)for x in p['modes'].values()))
assert v.index('const tenantHandoffCoveragePrivate=')<v.index('const hibikiHierarchyReferencePrivate=')<v.index('const floorPointPilot=')
assert "if(on&&TENANT_HANDOFF_COVERAGE_OTHER_FLAGS_V1.some(k=>env[k]==='1'))throw Error('Private tenant handoff coverage cannot combine with another private pilot.')" in tenant
error='Private tenant handoff coverage cannot combine with another private pilot.'
changed={'compact':'inspector-compact-wall-gap-disclosure','compact-extended':'inspector-compact-wall-gap-disclosure','archive-v3':'archive-bl031-plan-comparison-v1'}
modes={};priorPos=[]
with tarfile.open(A/'matrix-actual.tar.gz',mode='r:gz')as t:
 for mode,flags in p['modes'].items():
  name=mode+'-manifest.json';blob=t.extractfile(name).read();assert H(blob)==prior['entries'][name]['sha256']
  x=json.loads(blob);assert x['source']==s['baseSource']and x['flags']==flags
  if x['positive']:
   priorPos.append(mode);assert x['actualOutputInventory'];expect='index-only'if mode in changed else'all-exact'
   row={'flags':flags,'expected':expect,'priorMode':mode,'priorManifestSHA':H(blob),'archivedInventory':x['actualOutputInventory']}
   if mode in changed:row['newMarker']=changed[mode]
   if mode.startswith('compact'):row['existingMarker']='floor-point-compact-tray'
  else:
   assert x['noDist'] and x['expectedExactError']==p['expectedNegativeExactText'][mode]
   row={'flags':flags,'expected':'exact-reject-no-dist','priorMode':mode,'priorManifestSHA':H(blob),'expectedExactError':x['expectedExactError']}
  modes[mode]=row
assert len(modes)==104 and len(priorPos)==27
modes['tenant']={'flags':{flag:'1'},'expected':'index-only','priorMode':'off','priorManifestSHA':modes['off']['priorManifestSHA'],'archivedInventory':modes['off']['archivedInventory'],'newMarker':'tenant-handoff-coverage','holdMarker':'tenant-handoff-coverage-hold','newOptIn':True}
for mode in priorPos:
 if mode=='off':continue
 assert flag not in modes[mode]['flags']
 modes['tenant-conflict-'+mode]={'flags':{flag:'1',**modes[mode]['flags']},'expected':'exact-reject-no-dist','expectedExactError':error,'newExpectedConflictAgainstPriorPositive':mode}
assert len(modes)==131 and sum(x['expected']=='all-exact'for x in modes.values())==24 and sum(x['expected']=='index-only'for x in modes.values())==4 and sum(x['expected']=='exact-reject-no-dist'for x in modes.values())==103
single={next(iter(modes[k]['flags'])) for k in priorPos if len(modes[k]['flags'])==1};assert len(single)==14
extra={}
for n,k in enumerate(sorted(set(other)-single)):
 extra['tenant-literal-extra-%02d'%n]={'flags':{flag:'1',k:'1'},'expected':'exact-reject-no-dist','expectedExactError':error,'why':'Single modifier flag not a standalone valid historical positive mode; unit resolver tests all23 regardless.'}
assert len(extra)==9
targetDefault=['src/components/InspectorCompactWallGapDisclosureV1.test.tsx','src/lib/inspectorCompactWallGapBuildV1.test.tsx','src/lib/tenantHandoffCoverageV1.test.tsx','src/lib/tenantHandoffCoveragePrivateBuildV1.test.ts','src/lib/archiveBL031PlanComparisonV1.test.tsx','src/components/ArchiveGeneratedReferencePanelV1.test.tsx','src/lib/archiveBL031PrivateLegacyTransformV1.test.tsx']
assert all((D/'payload'/k).exists()or k=='src/components/ArchiveGeneratedReferencePanelV1.test.tsx'for k in targetDefault)
# Current previous actual target counts explicitly verified from logs; no new test run.
parentActual={'compactInitial':'1f64903306f83ac1a0c315684e2998f5e6b840bc','compactTSC':'8f6241d3598a9ceeaf80fc2813ce301df5938222','tenantSource':'66510326dea4864c7a6500d14afbb0d2eacd307b','tenantActual':'8fea808bba0a43f35fde98a8adff37c907047612','bl031Source':'c52e800b509430e7b1f83c1ad9ad70ff90fefd38','bl031Actual':'27a2ff84c767eac2af2032994e4d4377e4bc446f'}
out={'terminal':'SOURCE_ONLY_COMBINED1504_TARGET_AND_131_STATIC_PLAN','source':s['candidateSource'],'baseSource':s['baseSource'],'sourceProof':meta(D/'source-proof.json'),'priorActual':parentActual,'prior1490Archive':meta(A/'matrix-actual.tar.gz'),'priorStaticIndependent':meta(A/'independent-matrix.json'),'priorRaw76Independent':meta(RAW/'independent-raw-audit.json'),'priorRaw76Archive':meta(RAW/'actual.tar.gz'),'priorSafePlan':meta(ROOTPLAN),'tenantFlag':flag,'all23LiteralFlagsCoveredByExistingResolverUnitTest':other,'resolverBeforeAllOtherPrivateModes':True,'historicalNonoffModes':sorted(set(priorPos)-{'off'}),'literalActualInHistoricalCombinations':sorted(single),'optionalNineStandaloneModifierViteNegatives':extra,'primaryMatrix131':{'positive28':True,'negative103':True,'old27Positive':True,'old77Negative':True,'changedOldIndexOnly3':list(changed),'newTenantIndexOnlyVsOff':True,'oldAllExact24':True,'newHistoricalCompositeConflict26':True},'modes':modes,'targetPlan':{'default':{'files':targetDefault,'expectedFiles':7,'expectedTests':27},'compact':{'files':targetDefault[:2],'expectedFiles':2,'expectedTests':6},'compact-extended':{'files':targetDefault[:2],'expectedFiles':2,'expectedTests':6},'optionalTenantFlagSame2Files8Tests':targetDefault[2:4],'tenantLiteral23UnitLoopIncluded':True,'bl031Focused13DefaultIncluded':True,'doNotSetOldBL031CardSSRPath':True},'physicalTscPlan':{'defaultConfigs':['tsconfig.app.json','tsconfig.node.json'],'privateFourProfiles':s['physicalProfiles'],'eachPrivateConfig':'tsconfig.app.json','totalSixTsc':True,'noCompatibleCombinedTransformsAcrossPrivateFlags':True},'smallFirstStatic':['off','compact','compact-extended','archive-v3','tenant','h1','tenant-conflict-archive-v3','tenant-conflict-compact','tenant-conflict-h1'],'laterFull131AndInheritedRaw76AndTenantAndH1FreshSeparate':True,'resourceGates':{'memKiB':4194304,'workspaceBytes':419430400,'tmpPreStageBytes':471859200,'tmpAfterStageBytes':419430400,'cpu1':True,'oneGeneratedDistAtATime':True,'deleteOnlyOwnedCurrentGeneratedDistAfterExactReceipts':True},'noStageOrActual':True,'noBrowser':True,'noAdoption':True}
(D/'combined-test-plan.json').write_text(json.dumps(out,ensure_ascii=False,indent=2)+'\n')
print('modes',len(modes),'candidate',s['candidateSource'],'plan',meta(D/'combined-test-plan.json'))
