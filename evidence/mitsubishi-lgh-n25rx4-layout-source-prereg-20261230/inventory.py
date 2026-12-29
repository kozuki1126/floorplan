from pathlib import Path
import csv,re,zipfile,hashlib,json
R=Path('/workspace/scratch/ccdb7c42ce26/floorplan-builtin-external-delivery-v1-rebased1427-work/candidate-private')
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
L=R/'assets/catalog/asset-ledger.csv';B=R/'assets/catalog/business-asset-backlog.csv';G=R/'assets/catalog/business-gap-matrix.csv'
l=list(csv.DictReader(L.open()));b=list(csv.DictReader(B.open()));g=list(csv.DictReader(G.open()))
assert len(l)==157 and len(b)==64
pattern=re.compile(r'lgh[-_ ]?n?25rx4|lossnay|ロスナイ',re.I)
assert not any(pattern.search(r['preset_id']+' '+r['preset_model']+' '+r['preset_manufacturer'])for r in l)
s=[];nc=0
for p in (R/'src/data').rglob('*'):
 if p.is_file() and p.suffix in ('.ts','.tsx','.json'):
  nc+=1
  if pattern.search(p.read_text()):s.append(str(p.relative_to(R)))
assert not s
z=[];n=0
for p in (R/'assets/pilots').glob('*.zip'):
 try:
  with zipfile.ZipFile(p)as a:
   n+=1
   for f in a.namelist():
    if pattern.search(f):z.append([p.name,f])
 except zipfile.BadZipFile:continue
assert not z
native={}
for name in ['cafe-original','yoru-original','mugi-original','mugi-ceil1','hibiki-original','localmart-original','localmart-ceil1','atelier-original']:
 p=R/'assets/samples/fictional-projects'/f'{name}.floorplan.json';a=json.loads(p.read_text());fs=a['fixtures']
 matches=[{'id':f['id'],'model':f.get('model')}for f in fs if pattern.search(str(f.get('model',''))+' '+str(f.get('name','')))]
 assert not matches
 native[name]={'sha':sha(p),'fixtureCount':len(fs),'exactFamilyMatches':matches,'ceilingCount':len(a['ceilings']),'ceilingServiceVolumeVerified':False}
row=next(r for r in b if r['backlog_id']=='BL-026');assert row['candidate_model']=='SPF-120'
gaps=[{k:q[k]for k in ('scene_id','gap_key','label','backlog_ids','placement_state','reserved_rect_mm')}for q in g if 'BL-026' in q['backlog_ids']]
assert any(q['gap_key']=='hood'and q['placement_state']=='unplaced' for q in gaps)
adjacent=[{k:r[k]for k in ('preset_id','preset_model','preset_width_mm','preset_depth_mm','preset_height_mm')}for r in l if any(q in r['preset_id']for q in ['daikin','mitsubishi-pl','mitsubishi-gk','fujitsu-as','panasonic-cs'])]
print(json.dumps({'status':'SOURCE_GAP_AND_SKU_DEDUP_REFERENCE_ONLY','ledgerRows':len(l),'ledgerSHA':sha(L),'backlogRows':len(b),'backlogSHA':sha(B),'gapSHA':sha(G),'sourceDataFilesChecked':nc,'sourceHits':s,'pilotZipListsChecked':n,'pilotMemberHits':z,'native':native,'BL026':{'existingCandidate':row['candidate_model'],'modelStatus':row['model_status'],'sourceRequirements':gaps},'adjacentHVACRegistered':adjacent,'generalRoomVentilationCandidateDistinctFromCookingGreaseExhaust':True,'quantity':None,'nativeMutation':False,'physicalAdmission':False,'nativeAdmission':False},ensure_ascii=False,indent=2))
