"""Read-only inventory and geometric alternate comparison; no project mutation."""
import hashlib,json,zipfile,re,subprocess
from pathlib import Path
R=Path('/workspace/scratch/ccdb7c42ce26/floorplan-restored');N=R/'assets/samples/fictional-projects/hibiki-original.floorplan.json'
b=N.read_bytes();assert hashlib.sha256(b).hexdigest()=='1b7fec7027a4beaf35c559b470f0f95e8a6090404cdaffeedb02930ed58a7ddd'
p=json.loads(b);assert len(p['fixtures'])==28
assert '専用袋詰台' in p['project']['notes'] and '袋詰め～出口 1200mm' in p['project']['notes']
z=next(z for z in p['zones'] if z['kind']=='service'); Z=[round(z[k]*1000) for k in ('x','y','width','depth')];assert Z==[900,14200,2800,1600]
ex=next(z for z in p['zones'] if z['kind']=='circulation'); E=[round(ex[k]*1000) for k in ('x','y','width','depth')];assert E==[3700,15000,1800,1150]
def rect(f):
 x,y,w,d=[round(f[k]*1000,6) for k in ('x','y','width','depth')];a=f.get('rotation',0)%360
 if a in (90,270):return [x+(w-d)/2,y+(d-w)/2,d,w]
 assert a in (0,180)
 return[x,y,w,d]
def area(a,b):
 return round(max(0,min(a[0]+a[2],b[0]+b[2])-max(a[0],b[0]))*max(0,min(a[1]+a[3],b[1]+b[3])-max(a[1],b[1])),5)
mobile=[f['id'] for f in p['fixtures'] if f.get('assetPresetId') and f.get('model')=='61-809-53-2'];assert len(mobile)==2
rows=[]
for sku,w in [('RCS-512N',1525),('RCS-612N',1825)]:
 r=[900,14200,w,600]
 coll=[{'id':f['id'],'areaMm2':area(r,rect(f))} for f in p['fixtures'] if area(r,rect(f))>0]
 others=[x for x in coll if x['id'] not in mobile]
 assert not others
 residual=3700-(r[0]+w)
 rows.append({'sku':sku,'trialRectMm':r,'nominalWDH':[w,600,1200],'currentNativeCollisions':coll,'overlapsAfterTwoMobileCountersHypotheticallyRemoved':others,'eastResidualToServiceZoneBoundaryMm':residual,'differenceFromAuthored1200RouteTargetMm':residual-1200,'southResidualToZoneBoundaryMm':1600-600,'directExitZoneOverlapMm2':area(r,E),'actualCirculationCertified':False,'placement':False})
tree=subprocess.check_output(['git','ls-tree','-r','--name-only','HEAD'],cwd=R,text=True).splitlines()
pat=re.compile(r'rcs[\W_]*512[\W_]*n',re.I)
paths=[x for x in tree if pat.search(x)]
content=[]
for d in [R/'assets/catalog',R/'src/data']:
 for f in d.rglob('*'):
  if f.is_file() and f.suffix in {'.json','.csv','.ts','.md','.tsx'}:
   try:t=f.read_text()
   except:continue
   if pat.search(t):content.append(str(f.relative_to(R)))
zips=[f for f in (R/'assets/pilots').glob('*.zip') if f.is_file()]
unreadable=[];entries=[]
for f in zips:
 try:
  with zipfile.ZipFile(f) as z:
   for n in z.namelist():
    if pat.search(n): entries.append([str(f.relative_to(R)),n])
 except Exception:unreadable.append(str(f.relative_to(R)))
assert not paths and not content and not entries
print(json.dumps({'status':'PASS_BOUNDED_DEDUP_AND_HYPOTHETICAL_COMPARISON_ONLY','nativeSourceSHA256':hashlib.sha256(b).hexdigest(),'sourceNativeGit':'17b61029a56ad74f28dd3b4ba02adfa8dd1997da','fixtures':len(p['fixtures']),'explicitBaggingRequirement':True,'serviceZoneMm':Z,'exitZoneMm':E,'existingMobileCounterIds':mobile,'rows':rows,'boundedDedup':{'gitPathCount':len(tree),'pathMatches':paths,'runtimeCatalogTextMatches':content,'localPilotZipCount':len(zips),'localPilotZipUnreadable':unreadable,'memberNameMatches':entries,'universalAbsenceNotClaimed':True}},ensure_ascii=False,indent=2))
