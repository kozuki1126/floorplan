"""Exact private raw-JSON derivative, no runtime execution/model/registry change."""
import sys,json,hashlib,pathlib,struct
W=pathlib.Path(sys.argv[1]); O=pathlib.Path(sys.argv[2]); R=W/'floorplan-recovered-repo'
sha=lambda b:hashlib.sha256(b).hexdigest()
git=lambda b:hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()
dump=lambda x:json.dumps(x,ensure_ascii=False,separators=(',',':')).encode()
P=W/'fictional-cafe-ramen-1842/native-output/cafe.floorplan.json'
M=W/'fictional-cafe-ramen-1842/cafe.manifest.json'
a=P.read_bytes(); assert sha(a)=='e95789f17a4b1c99762decba0dc460683cb89130fa88758569343e4a370fd2b7'; d=json.loads(a)
manifest=json.loads(M.read_bytes()); assert sha(M.read_bytes())=='e9e742de3be762887ea969d0b64f4f66e5a58c1a10632079e84b5a44da6df27f'
preset='storeexpress-61-830-18-1-white-smalltop-open-h1100'
sources={}
for lod,h,n in [('near','aa53d4ee19006db63b0d1ab9a1fcb8885e37ad247847f936833ec7d4a878e7f2',85952),('far','0d85e0dea86b59bfcfd596928b7331b99d6ac20b9f6b44c5d2177d99f1f83b7a',24744)]:
 p=R/f'src/assets/builtin/{preset}-v0.1.0-{lod}.glb'; b=p.read_bytes(); assert len(b)==n and sha(b)==h; sources[lod]={'path':str(p.relative_to(R)),'sha256':h,'gitBlob':git(b),'bytes':n}
# Follow createFixtureFromPreset / fixtureTypeFromFixture / builtinAssets record field values, not native run.
for rel,needle in [('src/data/fixtureAssets.ts', "id: '"+preset+"'"),('src/lib/builtinAssets.ts',"record('"+preset+"','near','61-830-18-1（組込・白小天板付H1100静止参考）'"),('src/lib/verifiedImportRegistry.ts',sources['near']['sha256'])]:
 b=(R/rel).read_bytes(); assert needle in b.decode(); sources[rel]={'sha256':sha(b),'gitBlob':git(b)}
assert len(d['fixtures'])==30 and len(d['fixtureTypes'])==30 and len(d['assets'])==12
assert len(d['project']['planningReference']['gaps'])==4
assert all(g['state']=='unplaced-reference' for g in d['project']['planningReference']['gaps'])
assert all(f.get('assetPresetId')!=preset for f in d['fixtures'])
assert all(f['kind']!='pos' for f in d['fixtures'])
fid='fixture-fictional-cafe-morning-light-bl005-reference'
token=preset+'-0.1.0-near-'+sources['near']['sha256'][:12]
name='61-830-18-1 木製レジカウンター 白（小天板・開口収納・閉引出し）'
f={'id':fid,'name':name,'kind':'counter','levelId':'level_ground','assetPresetId':preset,'manufacturer':'ストア・エキスプレス','model':'61-830-18-1','sourceUrl':'https://www.store-express.com/shop/g/g61-830-18-1/','shapeKey':'checkout-smalltop-open-reference','placementMode':'floor','x':2.4,'y':3.45,'width':1.2,'depth':.6,'height':1.1,'rotation':180,'color':'#e6e4df','fixtureTypeId':'type-'+fid,'phase':'new','locked':False}
t={'id':'type-'+fid,'name':name,'manufacturer':f['manufacturer'],'model':f['model'],'width':1.2,'depth':.6,'height':1.1,'assetModelId':'builtin-'+token,'frontClearance':.9,'sideClearance':.1,'utilities':[]}
asset={'id':'builtin-'+token,'name':'61-830-18-1（組込・白小天板付H1100静止参考）','mimeType':'model/gltf-binary','storageKey':'builtin:'+token,'byteLength':85952,'updatedAt':'2026-12-23T00:00:00.000Z'}
assert fid not in [x['id'] for x in d['fixtures']]
assert t['id'] not in [x['id'] for x in d['fixtureTypes']]
assert asset['id'] not in [x['id'] for x in d['assets']]
d['fixtures'].append(f);d['fixtureTypes'].append(t);d['assets'].append(asset)
b=dump(d); original=json.loads(a); reconstructed=json.loads(b)
for k in ['fixtures','fixtureTypes','assets']: reconstructed[k].pop()
assert reconstructed==original
# Hard-check original raw reservation and source geometry; overlap with reserved gap is deliberate and retained.
def area(x,y): return max(0,min(x[0]+x[2],y[0]+y[2])-max(x[0],y[0]))*max(0,min(x[1]+x[3],y[1]+y[3])-max(x[1],y[1]))
r=[2400,3450,1200,600]; rear=[2400,2250,1200,1200]
checks={}
for label,q in [('fixture',r),('staff-reference',rear)]:
 checks[label]={'rectMm':q,'fixtureHits':[(x['key'],area(q,x['rectMm'])) for x in manifest['fixtures'] if area(q,x['rectMm'])], 'routeHits':[(x['key'],area(q,x['rectMm'])) for x in manifest['routes'] if area(q,x['rectMm'])], 'gapHits':[(x['key'],area(q,x['requiredRectMm'])) for x in manifest['gaps'] if x.get('requiredRectMm') and area(q,x['requiredRectMm'])]}
assert checks['fixture']['fixtureHits']==checks['fixture']['routeHits']==[] and checks['fixture']['gapHits']==[('counter',720000)]
assert checks['staff-reference']['fixtureHits']==checks['staff-reference']['routeHits']==[] and checks['staff-reference']['gapHits']==[('counter',60000)]
assert all(g['state']=='unplaced-reference' for g in d['project']['planningReference']['gaps'])
(O/'cafe-A0-original.floorplan.json').write_bytes(a)
(O/'cafe-B-BL005-candidate.floorplan.json').write_bytes(b)
receipt={'status':'STATIC_EDITED_PRIVATE_CANDIDATE_ONLY_NO_ACTUAL_ADOPTION','A0':{'sha256':sha(a),'gitBlob':git(a),'bytes':len(a)},'B':{'sha256':sha(b),'gitBlob':git(b),'bytes':len(b)},'sameAfterRemove3AppendedRecords':True,'unchangedKeys':[k for k in d if k not in ['fixtures','fixtureTypes','assets']], 'counts':{'fixtures':[30,31],'fixtureTypes':[30,31],'assets':[12,13],'gaps':[4,4]},'appended':{'fixture':f,'fixtureType':t,'asset':asset},'sourcePins':sources,'staticAABB':checks,'originalCounterReservationOverlapMm2':720000,'reservationResidualMm2':1620000,'expectedPlanningStatus':'edited-layout','rotationStatus':'candidate180 actual orientation check required','limitations':['Original reservation conflict is preserved; native business sample builder would report occupancy, not admitted as new original layout.','POS unplaced; both BL005 tops are explicitly non-support planes.','Generated partition/door/staff reach and actual orientation/GLB not tested.','No native validate/parse/build/render, no closure of gap or safety/operation.']}
(O/'receipt.json').write_text(json.dumps(receipt,ensure_ascii=False,indent=2)+'\n')
print(json.dumps(receipt,ensure_ascii=False,indent=2))
