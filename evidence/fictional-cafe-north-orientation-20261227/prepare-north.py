"""Source-only six distinct north-row orientation fixes, not actual validation."""
import json,pathlib,hashlib,sys,zipfile
W=pathlib.Path(sys.argv[1]); O=pathlib.Path(sys.argv[2]); R=W/'floorplan-recovered-repo'; sha=lambda b:hashlib.sha256(b).hexdigest(); git=lambda b:hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()
P=W/'fictional-cafe-ramen-1842/native-output/cafe.floorplan.json'; A=P.read_bytes(); assert sha(A)=='e95789f17a4b1c99762decba0dc460683cb89130fa88758569343e4a370fd2b7'
M=W/'fictional-cafe-ramen-1842/cafe.manifest.json'; assert sha(M.read_bytes())=='e9e742de3be762887ea969d0b64f4f66e5a58c1a10632079e84b5a44da6df27f'
m=json.loads(M.read_bytes()); d=json.loads(A)
roles={
'fridge':('hoshizaki-hr75bt3','hr75bt3-v0.1.0','assets/blender/generate_hr75bt3.py','24–32','door/gasket/handle at Blender -Y; native aligned to -planY','high; closed body only, exact opening PDF inaccessible'),
'sink':('maruzen-bs2-126n','maruzen-bs2-126n-v0.1.1-candidate','generate_bs2126n.py','39–46,71–77','drain offset +25 and overflow +Y rear, front/rear fascia visually symmetric; official approval rear 100/front40; source bowl centered approximation','moderate; rear overflow evidence, no faucet/hoses modeled'),
'dish':('hoshizaki-jwe400tuc','hoshizaki-jwe400tuc-v0.1.2-candidate','generate_jwe400tuc.py','26–27,44–67','control/door/pull/service -Y, actual rear pipe/cable unknown','high; official opening depth 991 including 391 projection'),
'wash':('maruzen-bshd064h','maruzen-bshd064h-v0.1.2-candidate','generate_bshd064h.py','26–27,45–46,65–77','raised backguard +Y, faucet/dispenser face toward -Y, dry bowl','high; no wall/pipe host inferred'),
'cold-table-reference':('hoshizaki-rt120mncgml','hoshizaki-rt120mncgml-v0.1.2-candidate','generate_rt120mncgml.py','26–54,63–69','two grips/front doors, left machine front -Y; rear vent +Y','high; official open depth1007/body600 and closed handle26'),
'display':('hoshizaki-ssb48dt','ssb48dt-v0.1.0','assets/blender/generate_ssb48dt.py','43–70','sliding glass/pulls/grille -Y, insulated liner +Y','high; maker confirms slide type, no swing inference, exact opening PDF unavailable')
}
rows=[]; restore={}
for key,(preset,archive,script,lines,role,confidence) in roles.items():
 f=next(x for x in d['fixtures'] if x['id']=='fixture-fictional-cafe-morning-light-'+key); s=next(x for x in m['fixtures'] if x['key']==key); assert f['assetPresetId']==preset==s['presetId'] and f['rotation']==0 and s['rotationDeg']==0 and f['placementMode']=='floor'
 assert f['y']==.25 and [round(f[k]*1000) for k in ['x','y','width','depth']]==s['rectMm']
 z=R/'assets/pilots'/f'{archive}.zip'; zbytes=z.read_bytes()
 with zipfile.ZipFile(z) as zp: src=zp.read(script)
 restore[f['id']]=f['rotation']; f['rotation']=180; rect=s['rectMm']; front=rect[1]+rect[3]
 rows.append({'key':key,'id':f['id'],'preset':preset,'rectMm':rect,'heightMm':s['nominalMm'][2],'rotation':[0,180],'sourceArchive':str(z.relative_to(R)),'sourceArchiveSha256':sha(zbytes),'sourceArchiveGit':git(zbytes),'sourceScript':script,'sourceScriptSha256':sha(src),'sourceLines':lines,'nativeRole':role,'confidence':confidence,'rearToPlanBoundaryMm':250,'closedFrontToStaffStripMm':1000-front})
assert len(restore)==6 and len(d['fixtures'])==30 and len(d['assets'])==12 and len(d['project']['planningReference']['gaps'])==4
assert all(g['state']=='unplaced-reference' for g in d['project']['planningReference']['gaps'])
b=json.dumps(d,ensure_ascii=False,separators=(',',':')).encode()
for f in d['fixtures']:
 if f['id'] in restore: f['rotation']=restore[f['id']]
assert d==json.loads(A)
(O/'cafe-N180-orientation-only.floorplan.json').write_bytes(b)
src=(R/'src/components/ThreePreview.tsx').read_bytes(); assert b'frontAlignment.rotation.y=Math.PI' in src
rec={'status':'STATIC_N180_ORIENTATION_ONLY_CANDIDATE_NO_ACTUAL_NO_ADOPTION','A0':{'sha256':sha(A),'gitBlob':git(A)},'N180':{'sha256':sha(b),'gitBlob':git(b),'bytes':len(b)},'restoreSixRotationsExactA0':True,'rows':rows,'sameClosedFootprintsAndOriginalGaps':True,'counts':{'fixtures':30,'assets':12,'gaps':4},'sourceAlignment':{'path':'src/components/ThreePreview.tsx','sha256':sha(src),'gitBlob':git(src),'lines':'19854;19973–19980'},'expectedPlanningStatus':'edited-layout','doorIntrusionsReferenceOnly':{'dish':{'openProjectedFromClosedFrontMm':391,'openFrontPlanYmm':1241,'intrusionIntoStaffStripMm':241,'remainingStaffStripDepthAtDoorMm':1009},'cold-table-reference':{'openDepthFromRearMm':1007,'closedDepthMm':626,'openFrontPlanYmm':1257,'intrusionIntoStaffStripMm':257,'remainingStaffStripDepthAtDoorMm':993,'rightLateralReferenceMm':146}},'limits':['No actor/door simulation, no install/clearance/functional certification. Actual raw inspection required before use.','No B0/BL005 or other fixture combined; support links and original gap planning reference exact.','Sink source moderate: official unequal rim, current symmetric mouth approximation retained. No faucet/plumbing inference.','Opening interaction consumes nominal 1250 staff strip, leave as reference warning not pass.']}
(O/'receipt.json').write_text(json.dumps(rec,ensure_ascii=False,indent=2)+'\n')
print(json.dumps(rec,ensure_ascii=False,indent=2))
