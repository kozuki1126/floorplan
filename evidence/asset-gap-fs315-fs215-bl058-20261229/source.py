"""Read-only evidence assembly; no Blender, placement, registration, branch or budget mutation."""
import json,csv,hashlib,zipfile,pathlib
base=pathlib.Path('/tmp/a3-worker-raster-imagebitmap-1316-b')
rec=pathlib.Path('/workspace/scratch/ccdb7c42ce26/floorplan-recovered-repo')
src=pathlib.Path('/tmp/mugi-bl039-link-v1.floorplan.json')
geom=pathlib.Path('/tmp/mugi-bl039-independent-geometry-v2.json')
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def mm(x):return round(x*1000,6)
j=json.loads(src.read_bytes()); g=json.loads(geom.read_bytes()); f={p['id']:p for p in j['fixtures']}
models={'FS-315':{'closedWidthMm':365,'closedDepthMm':376,'closedHeightMm':198,'sealLengthMm':300,'maxBagWidthMm':300,'weightKg':5.8,'voltageV':100,'ratedPowerW':530,'tableMm':[317,180],'officialSpec':'https://fujiimpulse.co.jp/docs/prdcts/fs315/fs315_spec.html','officialUse':'https://fujiimpulse.co.jp/docs/prdcts/fs315/fs315.html'},'FS-215':{'closedWidthMm':286,'closedDepthMm':376,'closedHeightMm':198,'sealLengthMm':200,'maxBagWidthMm':200,'weightKg':5.2,'voltageV':100,'ratedPowerW':390,'tableMm':[218,180],'officialSpec':'https://www.fujiimpulse.co.jp/docs/prdcts/fs215/fs215_spec.html','officialUse':'https://www.fujiimpulse.co.jp/docs/prdcts/fs215/fs215.html'}}
prefix='fixture-fictional-bakery-mugi-20261227-prep-'
hosts=[]
for key in ['large','mid','small']:
 h=f[prefix+key]; W,D=mm(h['width']),mm(h['depth']); cx,cy=mm(h['x']),mm(h['y']); occ=[q for q in f.values() if q.get('supportFixtureId')==h['id']]
 assert h['rotation']==180 and all(q['rotation']==180 for q in occ)
 free=W if not occ else min(mm(q['x'])-mm(q['width'])/2 for q in occ)-(cx-W/2)
 hosts.append({'id':h['id'],'manufacturerModel':h['model'],'centreMm':[cx,cy],'nominalAabbMm':[cx-W/2,cy-D/2,cx+W/2,cy+D/2],'nominalTopFLMm':mm(h['height']),'nativeSupportedFixtures':[q['id'] for q in occ],'nominalLeftFullDepthClearRectangleMm':[free,D],'remainingMmByModel':{model:[free-v['closedWidthMm'],D-v['closedDepthMm']] for model,v in models.items()},'classification':'nominal-rectangle-only; operational and surface survey HOLD'})
assert hosts[0]['nominalLeftFullDepthClearRectangleMm']==[1552,600]
ledger=base/'assets/catalog/asset-ledger.csv'; backlog=base/'assets/catalog/business-asset-backlog.csv'; row=next(r for r in csv.DictReader(backlog.open()) if r['backlog_id']=='BL-058')
p=rec/row['candidate_archive']; assert sha(p)==row['candidate_sha256']
with zipfile.ZipFile(p) as z:
 vr=json.loads(z.read(next(n for n in z.namelist() if n.endswith('raw-verification.json'))))
 glbs={n:{'sha256':hashlib.sha256(z.read(n)).hexdigest(),'bytes':len(z.read(n))} for n in z.namelist() if n.endswith('.glb')}
assert 'SC60L-3' not in ledger.read_text() and 'SC60L3' not in ledger.read_text()
observed=[]
for path in sorted((base/'assets/samples').glob('*.json')):
 d=json.loads(path.read_bytes()); scenes=d.get('scenes',[d])
 for s in scenes:
  for gap in s.get('gaps',[]):
   if gap.get('label')=='カウンターフーズ':
    observed.append({'file':path.name,'sceneId':s.get('id'),'gap':gap,'sha256':sha(path)})
d={'status':'SOURCE_ONLY_REUSE_PRIORITY_NO_ADMISSION','observedJst':'2026-12-29','sourceBaseline':{'sourceCommit':'ea0849372e0b66490639eb006a2dc92b216df449','treeSourceDigest':'08bd8f958902991d05aa199acd2b6a159af6041df92fd82e0a895096a7d5c7b5'},'fs':{'models':models,'officialOperation':'https://www.fujiimpulse.co.jp/docs/spprt/how_to_use/fs/fs-2017_hwt-ope.html','sourceProjectSha256':sha(src),'geometryEvidenceSha256':sha(geom),'fixtureCount':len(f),'hosts':hosts,'existingHostGeometryRayCount':g['hostRayCount'],'existingHostGeometryScope':'existing scale nine ray points only; raw explicit host identity absent, not new FS contact points','existingHostRayTopYM':g['hostRayTopY'],'bagWidth':'unknown','decision':'reuse already generated FS315 only as a static explicit candidate; FS215 not selected solely for width; consider if actual usable width 286–364 and bag width <=200 confirmed, same depth and height','holds':['actual usable counter/packaging allocation','bag dimensions','operator hand and foot stance, table-down stroke and inserted bag','cord and maintenance','counter load and stability','hygiene','electrical/installation','placement','render visual']},'next':{'id':'BL-058','priority':row['priority'],'sourceLink':row['source_url'],'catalogSha256':sha(ledger),'backlogSha256':sha(backlog),'officialChassisMm':[610,456,622],'officialWeightKg':36.5,'officialPowerW':350,'officialVoltageV':100,'officialPriceExTaxYen':398000,'archivePath':row['candidate_archive'],'archiveSha256':sha(p),'glbs':glbs,'rawStatus':vr['status'],'rawRows':vr['rows'],'classification':'generated-but-unregistered, visual HOLD; not merely a render link issue','originalFourSourceDossier':'convenience, convenience-open-chilled-trial, convenience-board-gondola-trial, convenience-mrs060-closed-freezer-trial','allObservedGapRecordsIncludingMirrorAndKzTrial':observed,'requirementsNote':'base linked mirror is not independent; convenience-kz-pilot is another trial record; none includes reservation rectangle. No claim of five independent requirements. Existing BL023 fryer relation is functional mismatch, not substitute. Native current LOCAL MART has no planningReference; requirement not automatically inherited.','nextActions':['reuse v010 GLB digest, not model regeneration; preserve later visual HOLD derivative archive separately','reference-only unplaced comparison with SC60L-3, identify BL023 function mismatch, show static body envelope and unknown fixed cord/tongs','identify actual counter host, support width/depth/loads/FL and staff/customer operation before new placement; no host or source requirement rectangle currently provided','verify optical glass and filled props in presentation-only A/B after support and permission, retain visual HOLD otherwise','no registry, fulfillment, quantity, pricing total, placement, normal export, or branch mutation'],'exclusions':['fixed tong holder and cable protrusions not dimensioned','temperature/heat/ventilation/electrical/cleaning unsupported','sliding door operational envelope','food props not canonical inventory']}}
print(json.dumps(d,ensure_ascii=False,indent=2))
