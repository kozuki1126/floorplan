"""Read-only CEIL1 native N180 orientation comparison, independent east lineage proof; no adoption."""
import pathlib,hashlib,json,copy,sys
P=pathlib.Path;H=lambda b:hashlib.sha256(b).hexdigest()
AP=P('/tmp/cafe-p0-ceil1-xfx3-native-source/cafe-P0-CEIL1-XFX3-off-reference.floorplan.json')
EP=P('/tmp/cafe-east-court-v1.floorplan.json')
ROOT=P('/workspace/scratch/ccdb7c42ce26/floorplan-recovered-repo/evidence/fictional-cafe-north-orientation-20261227')
a=AP.read_bytes();assert H(a)=='c6a7a620c9a3081c91dd5becc7720b82d54da035b1cfee9a50133730572029e8'
e=EP.read_bytes();assert H(e)=='a856a80286ba934b400e27ede5b79500e3bd47138ad254de30087543d8f7e11c'
p=(ROOT/'cafe-N180-orientation-only.floorplan.json').read_bytes();assert H(p)=='95afe7494e95a361c13afc00a6282c4d72e0e5c11164d579f978695723e51683'
t=(ROOT/'actual-2018/triplet-terminal.json').read_bytes();assert H(t)=='1898e064d3f5e653caeb6b1c1330997cb0704e80eacb8cdea7c8e9be68fab103'
w=(ROOT/'actual-2018/raw-comparison.json').read_bytes();assert H(w)=='c6c945661b1d827f5312909cdcfb3bcf86a919bc91e6b0ff25a564c3a262615c' and json.loads(t)['terminal']=='PUBLIC_N180_RAW_ORIENTATION_ONLY_PASS_NOT_OPERATIONAL'
d=json.loads(a);east=json.loads(e);n=json.loads(p);b=copy.deepcopy(d);prefix='fixture-fictional-cafe-morning-light-seat'.removesuffix('seat')
keys=('fridge','sink','dish','wash','display','cold-table-reference')
old={f['id']:f for f in n['fixtures']};rows=[]
assert len(d['fixtures'])==34 and len(d['openings'])==4 and len(d['walls'])==2 and len(d['ceilings'])==1
assert d['fixtures']==east['fixtures'] and set(k for k in d if d[k]!=east[k])=={'project','walls','openings'} and len(east['walls'])==3 and len(east['openings'])==10
for f in b['fixtures']:
 if f['id'] not in {prefix+k for k in keys}:continue
 assert f['rotation']==0 and old[f['id']]['rotation']==180
 z=copy.deepcopy(f);z['rotation']=180;assert z==old[f['id']],'exact old orientation candidate fixture record'
 f['rotation']=180;rows.append(dict(id=f['id'],preset=f.get('assetPresetId'),oldRotation=0,newRotation=180,rectMm=[round(f[k]*1000)for k in ('x','y','width','depth')],heightMm=round(f['height']*1000)))
assert len(rows)==6
restore=copy.deepcopy(b)
for f in restore['fixtures']:
 if f['id'] in {r['id']for r in rows}:f['rotation']=0
assert restore==d,'only six rotations no source mutation'
out=(json.dumps(b,ensure_ascii=False,indent=2)+'\n').encode()
receipt=dict(terminal='PASS_STATIC_CEIL1_N180_PREVIOUS_SIX_SOURCE_ROLES_ONLY_NOT_ADOPTED',sourceNativeSHA=H(a),candidateNativeSHA=H(out),candidateBytes=len(out),previousCandidateSHA=H(p),previousActualTripletSHA=H(t),previousActualRawComparisonSHA=H(w),rows=rows,fixtureCount=len(d['fixtures']),openings=len(d['openings']),wallCount=len(d['walls']),ceilingCount=len(d['ceilings']),sameNonTargetNativeAndPlanningData=True,eastApplicability=dict(eastNativeSHA=H(e),exactAll34Fixtures=True,changedTopLevelOnly=['project','walls','openings'],eastWalls=len(east['walls']),eastOpenings=len(east['openings']),compatibleSourceFixtureRecords=True,combinedCandidateGenerated=False),scope='Private orientation-only candidate based exact previously verified source fixture roles. No new current actual public export/route/operation; original CEIL1 unchanged, no CG-only hidden rotation. East native remains distinct, no combined variant.')
if sys.argv[-1]=='candidate':sys.stdout.buffer.write(out)
else:print(json.dumps(receipt,ensure_ascii=False,indent=2))
