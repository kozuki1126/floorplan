"""Independent acquired raw A0/B0/B scope after original B Undo HOLD; no A1 or Undo/reload certification."""
import pathlib,hashlib,json,struct,sys,re
P=pathlib.Path;H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest();assert len(sys.argv)==4
A0,B0,B=map(P,sys.argv[1:]);roles={'assembly-canopy-fascia','entrance-canopy','sign-band'};profile='facade-pbr-v1:timber:accent';oldfactor=[0.5332764040016892,0.25818285291079235,0.08865558627723595,1];newfactor=[0.14702726648767014,0.059511238155621766,0.024157632443547246,1];metadata={'facadeMaterialTintAuthority':'authored-accent-v1','facadeMaterialAuthoredTint':'#6b452b','facadeMaterialEffectiveTint':'#6b452b'}
keys=['before.json','before.svg','before.dxf','before.fixtures.csv','before.zones.csv','before.specifications.csv','ordinary.glb','cg-legacy.glb','cg-passive.glb']
basePins={'source':[1189,'6f2ef1edd080a0a4385aeff54539e2bc668b3094592c4c0e504666fdc330a6d2'],'data':[318,'7f054abdbcabb0e3f5ac7cb02081b0e17832f07088fea8a8676c894384c2b168'],'dist':[7,'6d70b4c4c4342269ff04940c9819244c0c9df0946ae8da4937600a32f76ea563'],'index':'a0a90b6c1cb244cfa23f10a739f903b9ce485b7c2973b5decc50357a2fce8abd'}
candidatePins={**basePins,'source':[1193,'58b270dffc1514df41cab5fb4962f6e630d55d1eb696a1c18d40154db763d7b0'],'dist':[7,'50350c8cc135dacedebc2ea715d2bfa0e3ec0221683ab2a6e938ce99c71bde86'],'index':'483d913646db9287d67ec631e9e61c69a1ccd8910f012634579c2a84abc8bf63'}
reports={}
for name,d in zip(('A0','B0','B'),(A0,B0,B)):
 r=json.loads((d/'report.json').read_bytes());reports[name]=r;assert r['arm']==name and r['terminal']==('HOLD'if name=='B'else'PASS_PUBLIC_DOWNLOADS_RAW_COMPARE_PENDING') and r['inputSHA']=='28d550e18ba202a99c0064eac0415dd5b1c18ec9110626aea927bb61039ecbdc' and not r['errors'] and r['checks'] and all(x['pass']for x in r['checks']) and r['pins']==(candidatePins if name in ('B0','B')else basePins)
 for fn,row in r['downloads'].items():
  f=d/fn;assert '/'not in fn and f.stat().st_size==row['bytes'] and H(f)==row['sha256']
 assert set(keys)<=set(r['downloads'])
 required_screens={'01-legacy-facade-control','cg-legacy-control','cg-passive-control'}|({'02-active-authored-control','03-viewer-protection','04-level-lock-protection','HOLD-actual-screen'} if name=='B' else set())
 if name=='B':assert len(r['checks'])==113 and "Expected value '#6b452b'" not in r['failure'] and "Locator expected to have Value '#6b452b'" in r['failure'] and 'Actual value: #b18455' in r['failure'] and not any(k in r['downloads']for k in ['undo-enable.json','restored.json','reload-active.json'])
 assert set(r['screens'])|set(r['screenFailures'])==required_screens and not(set(r['screens'])&set(r['screenFailures']))
 if name!='B':assert r['screenTerminal']==('HOLD_SCREEN_CAPTURE_ONLY'if r['screenFailures']else'PASS_SCREEN_CAPTURE_ONLY')
 for fn,row in r['screens'].items():
  f=d/(fn+'.png');assert f.stat().st_size==row['bytes'] and H(f)==row['sha256']
 for fn,row in r['screenFailures'].items():
  assert row['kind']=='PLAYWRIGHT_SCREENSHOT_TIMEOUT' and not row['pageClosed']
  if 'partialFile'in row:
   f=d/(fn+'.png');assert f.stat().st_size==row['partialFile']['bytes'] and H(f)==row['partialFile']['sha256']

for k in keys:assert H(A0/k)==H(B0/k),('historical default absent and fresh A0/B0 exact HOLD',k)
for k,sha in [('ordinary.glb','f1aae038942c38b2d374b2c582e44b4fcd3067ef8f459aeeeb43d925cc2cdc41'),('cg-legacy.glb','f0651b954cf332577229a14ef039c3f2b4b0f08271a2751ce82e10889d8b6541'),('cg-passive.glb','2a4f33fdc32b8d707c63ed51b82931b21ac0a8aa3908e9bc4293e9a0105567a1')]:assert H(A0/k)==sha,('exact frozen historical KPA2 raw HOLD',k)
# Actual saved native source B: only authorized two facade fields. Fixed test clock same.
a,b=[json.loads((d/'before.json').read_bytes())for d in [A0,B]];assert a['project']['facade']['accentColor']=='#b18455' and 'authoredAccentTintV1'not in a['project']['facade'];assert b['project']['facade'].pop('authoredAccentTintV1')=={'schemaVersion':1,'mode':'authored-accent-color'}and b['project']['facade'].pop('accentColor')=='#6b452b';a['project']['facade'].pop('accentColor');assert a==b,'native source non-target HOLD'
for k in ['before.fixtures.csv','before.zones.csv','before.specifications.csv']:assert H(A0/k)==H(B/k),('ordinary table non-target HOLD',k)
def read(p):
 with p.open('rb')as f:
  magic,v,total=struct.unpack('<4sII',f.read(12));assert(magic,v,total)==(b'glTF',2,p.stat().st_size);n,t=struct.unpack('<II',f.read(8));assert t==0x4e4f534a;j=json.loads(f.read(n));n,t=struct.unpack('<II',f.read(8));assert t==0x004e4942 and f.tell()+n==total;return j,hashlib.file_digest(f,'sha256').hexdigest()
def owners(j,i):
 return [(n,node.get('name'),node.get('extras',{}).get('facadeRole'),node.get('extras',{}).get('primaryFacade'))for n,node in enumerate(j['nodes'])if 'mesh'in node and any(p.get('material')==i for p in j['meshes'][node['mesh']]['primitives'])]
def compare(f):
 a,ab=read(A0/f);b,bb=read(B/f);assert ab==bb,('non-target BIN HOLD',f)
 ids=[i for i,m in enumerate(a['materials'])if m.get('extras',{}).get('facadeMaterialProfileId')==profile];idsB=[i for i,m in enumerate(b['materials'])if m.get('extras',{}).get('facadeMaterialProfileId')==profile];assert len(ids)==1 and ids==idsB;mid=ids[0];oa=owners(a,mid);ob=owners(b,mid);assert oa==ob and len(oa)==3 and {o[2]for o in oa}==roles and all(o[3] is True for o in oa)
 ma=a['materials'][mid];mb=b['materials'][mid];assert ma['extras']['facadeMaterialBaseTint']==mb['extras']['facadeMaterialBaseTint']=='#c18b54';assert ma['pbrMetallicRoughness'].pop('baseColorFactor')==oldfactor and mb['pbrMetallicRoughness'].pop('baseColorFactor')==newfactor
 for k,v in metadata.items():assert k not in ma['extras'] and mb['extras'].pop(k)==v
 # Native design revision changes for explicit authored fields; no broad metadata exclusion.
 deltas=[]
 for n,(x,y) in enumerate(zip(a['nodes'],b['nodes'])):
  xe=x.get('extras',{});ye=y.get('extras',{});
  if 'facadeRevision'in xe:
   assert 'facadeRevision'in ye and xe.get('facadeDesignId')==ye.get('facadeDesignId');rx=xe.pop('facadeRevision');ry=ye.pop('facadeRevision');assert rx!=ry and isinstance(rx,str)and isinstance(ry,str);deltas.append((n,rx,ry))
  else:assert 'facadeRevision'not in ye
 revs={(x,y)for _,x,y in deltas};assert len(revs)==1 and deltas
 assert a==b,('all non-target GLB JSON exact HOLD',f)
 return {'oldSHA':H(A0/f),'newSHA':H(B/f),'binSHA':ab,'materialIndex':mid,'owners':oa,'revisionNodeCount':len(deltas),'revisionPair':list(next(iter(revs))),'sourceAccentFactor':newfactor,'metadata':metadata}
# Real color selection while preset mode keeps legacy 3D tint; only source color and corresponding precise revision metadata may change.
source_a=json.loads((A0/'before.json').read_bytes());draft=json.loads((B/'draft.json').read_bytes());expected_draft=json.loads((A0/'before.json').read_bytes());expected_draft['project']['facade']['accentColor']='#6b452b';assert draft==expected_draft and H(B/'disabled.json')==H(B/'draft.json')
assert H(B/'disabled.glb')==H(B/'draft.glb')
for f in ['after-active.json','viewing.json','undo-lock.json','undo-disable.json']:assert H(B/f)==H(B/'before.json')
locked=json.loads((B/'locked.json').read_bytes());active=json.loads((B/'before.json').read_bytes());assert len(active['levels'])==1 and active['levels'][0]['locked']is False;active['levels'][0]['locked']=True;assert locked==active
old,dold=read(A0/'ordinary.glb');dr,dd=read(B/'draft.glb');assert dold==dd
revDraft=[]
for x,y in zip(old['nodes'],dr['nodes']):
 xe=x.get('extras',{});ye=y.get('extras',{})
 if 'facadeRevision'in xe:
  assert 'facadeRevision'in ye;revDraft.append((xe.pop('facadeRevision'),ye.pop('facadeRevision')))
 else:assert 'facadeRevision'not in ye
assert len(set(revDraft))==1 and revDraft[0][0]!=revDraft[0][1] and old==dr,'mode off draft changed 3D material or geometry HOLD'
glb={f:compare(f)for f in ('ordinary.glb','cg-legacy.glb','cg-passive.glb')};rev={tuple(v['revisionPair'])for v in glb.values()};assert len(rev)==1;oldrev,newrev=next(iter(rev))
# Raw SVG only known authored canopy/primary-edge colors and the precise facade revision.
# Source coordinates/layout/text must stay byte-identical after rewriting those nominated attributes.
svgA=(A0/'before.svg').read_bytes().decode('utf-8');svgB=(B/'before.svg').read_bytes().decode('utf-8');assert svgA.count('data-facade-revision="'+oldrev+'"')==svgB.count('data-facade-revision="'+newrev+'"')==1
svgB=svgB.replace('data-facade-revision="'+newrev+'"','data-facade-revision="'+oldrev+'"')
pat=r'<(?:polygon|line)\b[^>]*data-role="(?:facade-entrance-canopy-footprint|facade-awning-footprint|facade-primary-edge)"[^>]*>'
colors=[]
def norm_svg(m):
 x=m.group(0);n=x.count('fill="#6b452b"')+x.count('stroke="#6b452b"');assert n>=1;colors.append(n);return x.replace('fill="#6b452b"','fill="#b18455"').replace('stroke="#6b452b"','stroke="#b18455"')
svgB=re.sub(pat,norm_svg,svgB);assert colors==[2,1] and svgA==svgB,'SVG geometry or non-target attrs HOLD'
# DXF fixed-clock source raw difference only exact keyed revision hex and short compatibility comment.
dxfA=(A0/'before.dxf').read_bytes().decode('utf-8');dxfB=(B/'before.dxf').read_bytes().decode('utf-8');oldhex=oldrev.encode().hex().upper();newhex=newrev.encode().hex().upper();# case-independent actual emitted hex can be lower; this is narrow exact record matching.
pattern=r'(FACADE_PRIMARY_V1 FIELD REVISION PART 1/1 UTF8HEX )([0-9a-fA-F]+)';matches=list(re.finditer(pattern,dxfB));assert len(matches)==1 and matches[0].group(2).lower()==newhex.lower();actual_old=re.search(pattern,dxfA);assert actual_old and actual_old.group(2).lower()==oldhex.lower();dxfB=re.sub(pattern,lambda m:m.group(1)+actual_old.group(2),dxfB)
assert dxfB.count(' REV '+newrev+' ASSEMBLY ')==1 and dxfA.count(' REV '+oldrev+' ASSEMBLY ')==1;dxfB=dxfB.replace(' REV '+newrev+' ASSEMBLY ',' REV '+oldrev+' ASSEMBLY ');assert dxfA==dxfB,'DXF geometry or non-target record HOLD'
print(json.dumps({'terminal':'PASS_KPA2_ACQUIRED_ACTIVE_RAW_ACCENT_ONLY_SCOPE','legacyAbsentA0B0ByteExact':keys,'A1':'NOT_RUN_AFTER_ORIGINAL_UNDO_HOLD','originalUndoHold':'PRESERVED','sourceLifecycle':'HOLD_NOT_CERTIFIED','nativeSourceTwoFieldsOnly':True,'sourceGeometryAndNonTargetExact':True,'raw':glb,'svgAuthorizedColorAttributeCount':sum(colors),'dxfRevisionOnly':True,'actualArmChecks':{k:len(r['checks'])for k,r in reports.items()},'screenTerminal':'HOLD_SCREEN_CAPTURE_ONLY'if any(r['screenFailures']for r in reports.values())else'PASS_SCREEN_CAPTURE_ONLY','screenFailures':{k:r['screenFailures']for k,r in reports.items()},'draftPresetMaterialAndGeometryExact':True,'throughUndoDisableExactSource':True,'undoEnableAndReload':'NOT_REACHED_ORIGINAL_HOLD','visual':False},indent=2))
