import csv,json,re,pathlib,zipfile,hashlib,subprocess
C=pathlib.Path('/workspace/scratch/ccdb7c42ce26/hibiki-linked-primary-reference-v4-floor1401-work/candidate-private');G=pathlib.Path('/workspace/scratch/ccdb7c42ce26/floorplan-restored')
phi=re.compile(r'(?<![A-Za-z0-9])AH[-_ ]?(?:1200|1500)(?![A-Za-z0-9])|aio[-_].*(?:haizen|serving)',re.I)
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
led=list(csv.DictReader((C/'assets/catalog/asset-ledger.csv').open()));back=list(csv.DictReader((C/'assets/catalog/business-asset-backlog.csv').open()))
paths=subprocess.check_output(['git','-C',str(G),'ls-tree','-r','--name-only','HEAD'],text=True).splitlines()
pm=[x for x in paths if phi.search(x)];lm=[x for x in led+back if phi.search(str(x))]
sm=[str(p.relative_to(C))for d in [C/'src/data',C/'src/lib']for p in d.rglob('*')if p.is_file()and p.suffix in ['.ts','.tsx','.mjs','.json']and phi.search(p.read_text(errors='ignore'))]
members=[];count=0;errors=[]
for p in (C/'assets/pilots').glob('*.zip'):
 try:
  with zipfile.ZipFile(p)as z:
   count+=1;members.extend([[p.name,n]for n in z.namelist()if phi.search(n)])
 except Exception:errors.append(p.name)
assert not (pm or lm or sm or members)
p=C/'assets/samples/fictional-projects/east-court.floorplan.json';native=json.loads(p.read_bytes());assert len(native['fixtures'])==34 and '受取参考台は食品用提供カウンターと同一ではない' in native['project']['notes']
f=next(x for x in native['fixtures']if x['id']=='fixture-fictional-cafe-morning-light-pickup-table-reference');assert f['model']=='TRE-WT-150NB'
R=lambda x:[round(x[k]*1000,6)for k in ['x','y','width','depth']]
def rect(x):
 r=R(x);a=x.get('rotation',0)%360
 if a in (90,270):return [r[0]+(r[2]-r[3])/2,r[1]+(r[3]-r[2])/2,r[3],r[2]]
 assert a in (0,180);return r
def area(a,b):return max(0,min(a[0]+a[2],b[0]+b[2])-max(a[0],b[0]))*max(0,min(a[1]+a[3],b[1]+b[3])-max(a[1],b[1]))
old=rect(f);assert old==[5900,3450,1500,600]and f['height']==.85
z=R(next(x for x in native['zones']if x['kind']=='service'));assert z==[5650,3250,1900,900]
proposal=[5900,3450,1200,600];hits=[{'id':x['id'],'overlapMm2':area(proposal,rect(x))}for x in native['fixtures']if area(proposal,rect(x))>0];assert hits==[{'id':f['id'],'overlapMm2':720000}]
def margins(R):return [R[0]-z[0],R[1]-z[1],z[0]+z[2]-R[0]-R[2],z[1]+z[3]-R[1]-R[3]]
r={'status':'PASS_BOUNDED_SOURCE_INVENTORY_AND_DIMENSION_ONLY','currentStageSHA256':sha(C.parent/'evidence-stage.json'),'gitPaths':len(paths),'ledgerRows':len(led),'backlogRows':len(back),'readablePilotArchives':count,'unreadable':errors,'exactSKUArchiveMatches':members,'exactGitPathMatches':pm,'exactSourceMatches':sm,'exactLedgerBacklogMatches':lm,'boundedAbsenceOnly':True,'nativeSHA256':sha(p),'nativeFixtureCount':34,'currentGenericPickup':{'id':f['id'],'model':f['model'],'rectMm':old,'sourceH':850,'marginsLeftNorthRightSouthMm':margins(old)},'actualSourceRequirement':'food-serving pickup separate from generic reception reference; no current demand fulfilled','AH1200':{'sourceWDH':[1200,600,800],'sourceAdjustmentSpanMm':30,'sourceAdjustmentBaselineEndpoints':None,'hypotheticalRectMm':proposal,'currentCollisions':hits,'otherCurrentCollisionCount':0,'excludedOldOnlyInHypotheticalComparison':f['id'],'marginsLeftNorthRightSouthMm':margins(proposal),'widthDeltaVsCurrentMm':-300,'heightDeltaVsCurrentMm':-50,'adjustmentCannotBeInferredToMatch850':True,'actualFit':None,'actualPlacement':None,'operationAndSupport':None,'nativeAdmission':False},'AH1500SourceAlternateOnly':{'sourceWDH':[1500,600,800],'individualWidthDrawingShown':1200,'geometry':None},'allAuthorityFalse':True}
print(json.dumps(r,ensure_ascii=False,indent=2))
