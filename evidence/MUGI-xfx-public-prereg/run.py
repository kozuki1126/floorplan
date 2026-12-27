"""C/D/C actual public detailed GLB native OFF fixtures only; no browser until grant."""
import pathlib,sys,json,hashlib,subprocess,traceback,importlib.util
P=pathlib.Path(__file__).resolve().parent;H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
S=pathlib.Path('/tmp/mugi-ceiling-reference-prereg/bakery-C-ceiling-reference.floorplan.json');T=P/'bakery-D-xfx-OFF-reference.floorplan.json';ROOT=pathlib.Path('/tmp/cg-passive-ceiling-MUGI-v2-source');HIST=pathlib.Path('/tmp/mugi-ceiling-reference-actual/B');CH=pathlib.Path(sys.argv[2]);assert len(sys.argv)==3
assert H(S)=='d0ab4139c1405b169b755c4457bf2d7c17ce1be62725198e59efc61f34a0ede9' and H(T)=='1d57f37ae36c3cf6a0f8a26932e0cef24deb93e8782f796ce6f1c6e45050f858'
d=json.loads(T.read_text());c=json.loads(S.read_text());assert len(d['fixtures'])==29 and len(d['fixtureTypes'])==18 and len(d['assets'])==15
new={f['id']:f for f in d['fixtures'][17:]};assert len(new)==12
del d['fixtures'][17:];del d['fixtureTypes'][17:];del d['assets'][14:];assert d==c
out=pathlib.Path(sys.argv[1]);assert out.resolve().is_relative_to(pathlib.Path('/tmp'))and not out.exists();out.mkdir();spec=importlib.util.spec_from_file_location('cg',P/'compare-cg.py');cg=importlib.util.module_from_spec(spec);spec.loader.exec_module(cg);assert set(new)==cg.LIGHT_IDS
receipt={'terminal':'HOLD','originalSourceSHA':H(S),'candidateSourceSHA':H(T),'originalCReceiptSHA':H(HIST.parent/'terminal.json'),'arms':[]}
assert receipt['originalCReceiptSHA']=='c67ca00992d56c4d66c5c8722c711786abced4d08f6c25f1ece122fcc0cd11cb'
def save():(out/'terminal.json').write_text(json.dumps(receipt,ensure_ascii=False,indent=2)+'\n')
def run(args,log):
 with log.open('wb')as f:subprocess.run([sys.executable,*map(str,args)],stdout=f,stderr=subprocess.STDOUT,check=True)
def tri_count(p):
 j,b=cg.read(p);return sum((j['accessors'][q['indices']]['count'] if 'indices'in q else j['accessors'][q['attributes']['POSITION']]['count'])//3 for n in j['nodes']if 'mesh'in n for q in j['meshes'][n['mesh']]['primitives']if q.get('mode',4)==4)
try:
 for arm in ['A0','B','A1']:
  q=out/arm;is_b=arm=='B';src=T if is_b else S;rl='B'if is_b else'A'
  run([P/'public-arm.py','--root',ROOT,'--project',src,'--chromium',CH,'--out',q,'--arm',arm],out/(arm+'-public.log'))
  r=json.loads((q/'report.json').read_text());assert r['terminal']=='PASS_PUBLIC_DOWNLOADS_RAW_COMPARE_PENDING'and r['arm']==arm and r['inputSHA']==H(src)and all(x['pass']for x in r['checks'])and not r['errors'];assert all(H(q/n)==x['sha256'] and (q/n).stat().st_size==x['bytes'] for n,x in r['downloads'].items())
  for n,x in r['screens'].items():assert H(q/(n+'.png'))==x['sha256']
  for n,x in r['screenFailures'].items():assert x['kind']=='PLAYWRIGHT_SCREENSHOT_TIMEOUT'and not x['pageClosed']
  ordinary=q/'ordinary.glb';inc=q/'cg-legacy.glb';pas=q/'cg-passive.glb'
  og=cg.graph(ordinary,candidate=is_b);ig=cg.graph(inc,cg_policy='include-registered',candidate=is_b);assert len(og['targets'])==9 and len(og['rows'])-len(ig['rows'])==9 and len(og['ceilings'])==len(ig['ceilings'])==1;cg.equal_graph(cg.graph(ordinary,True,candidate=is_b),ig,'exact 9 known planning leaves')
  assert len(og['rows'])==1128+(84 if is_b else 0)and len(ig['rows'])==1119+(84 if is_b else 0)
  if is_b:
   for n,g,policy in [('ordinary',ordinary,None),('cg-legacy',inc,'include-registered')]:
    cg.equal_graph(cg.graph(out/'A0'/(n+'.glb'),cg_policy=policy),cg.graph(g,cg_policy=policy,candidate=True,remove_lights=True),'old graph exact excluding solely 12 XFX source subtrees/fixture count')
  else:
   for g in (ordinary,inc,pas):assert H(g)==H(HIST/g.name)
  run([P/'passive-compare.py',inc,pas],q/'passive-proof.json')
  for g in (ordinary,inc,pas):run([P/'verify-ceiling.py',src,g,q/(g.stem+'-ceiling-raw.json')],q/(g.stem+'-ceiling-raw.log'))
  assert tri_count(pas)==84198+(16704 if is_b else 0)
  for g in (ordinary,inc):assert tri_count(g)==tri_count(HIST/g.name)+(16704 if is_b else 0)
  raw={}
  for label,g in [('ordinary',ordinary),('cg',inc),('passive',pas)]:
   f=q/(label+'-direct-raw.json');ar=q/(label+'-architecture-raw.json')
   run([P/('raw'+rl)/'verify.py',src,g,ROOT,f],q/(label+'-direct-raw.log'));x=json.loads(f.read_text());old=json.loads((HIST/(label+'-direct-raw.json')).read_text())
   assert x['terminal']=='RAW_DETAILED_EXPORT_FIXTURE_AND_AUTHORED_OPENING_PASS_ONLY' and x['allNativeNear'] and x['fixtureCount']==(29 if is_b else 17) and x['uniqueSourceAssets']==(15 if is_b else 14)
   assert sum(z['actualTriangles']for z in x['rows'])==(61950 if is_b else 45246) and [z for z in x['rows']if z['fixtureId']not in new]==old['rows']
   assert x['authoredExteriorOpeningIds']==old['authoredExteriorOpeningIds'] and x['authoredInteriorOpeningIds']==old['authoredInteriorOpeningIds'] and x['authoredWalls']==old['authoredWalls']
   if is_b:
    nx=[z for z in x['rows']if z['fixtureId']in new];assert len(nx)==12 and {z['fixtureId']for z in nx}==set(new)
    for z in nx:
     assert z['sourceSha256']==cg.LIGHT_SHA and z['sourceTriangles']==z['actualTriangles']==1392 and z['sourceMeshCount']==z['actualMeshCount']==3 and z['sourceMaterials']==z['exportMaterials']
     assert [round(v,3)for v in z['rawEnvelopeMm']]==[1250,50,230] and [round(t[1]*1000,3)for t in z['rawWorldBboxMeters']]==[2890,2940]
   run([P/'architecture-check.py',src,g,ar],q/(label+'-architecture-raw.log'));z=json.loads(ar.read_text());oldarch=json.loads((HIST/(label+'-architecture-raw.json')).read_text());assert z['terminal']=='MUGI_AUTHORED_INTERNAL_GAPS_PASS_NO_LEGACY_RAY_HIT' and z['openingRows']==oldarch['openingRows'] and z['sourceWallSolids']==oldarch['sourceWallSolids'] and z['legacyFallbackMeshes']==oldarch['legacyFallbackMeshes']
   raw[label]={'glbSHA':H(g),'rawSHA':H(f),'architectureSHA':H(ar),'ceilingSHA':H(q/(g.stem+'-ceiling-raw.json'))}
  run([P/'cad-check.py',src,q,q,q/'cad-proof.json'],out/(arm+'-cad.log'))
  saved=json.loads((q/'before.json').read_text());orig=json.loads((out/'A0/before.json').read_text())
  if is_b:
   assert saved['fixtures'][17:]==json.loads(T.read_text())['fixtures'][17:] and saved['fixtureTypes'][17:]==json.loads(T.read_text())['fixtureTypes'][17:] and saved['assets'][14:]==json.loads(T.read_text())['assets'][14:]
   del saved['fixtures'][17:];del saved['fixtureTypes'][17:];del saved['assets'][14:]
   run([P/'cad-lights.py',out/'A0',q,src,q/'cad-lights-proof.json'],q/'cad-lights.log')
  assert saved==orig
  receipt['arms'].append({'arm':arm,'publicChecks':len(r['checks']),'screenTerminal':r['screenTerminal'],'proofs':raw,'cadProofSHA':H(q/'cad-proof.json'),'passiveProofSHA':H(q/'passive-proof.json'),'newLightCadProofSHA':H(q/'cad-lights-proof.json')if is_b else None,'passiveWholeTriangleCount':tri_count(pas)});save();print(receipt['arms'][-1],flush=True)
 for n in ['ordinary.glb','cg-legacy.glb','cg-passive.glb','cg-legacy-after.glb','ordinary-after.glb']+[f'{tag}.{k}'for tag in ['before','after']for k in ['json','svg','dxf','fixtures.csv','zones.csv','specifications.csv']]:assert H(out/'A0'/n)==H(out/'A1'/n)
 receipt['terminal']='MUGI_XFX12_REGISTERED_OFF_NATIVE_CAD_CG_RAW_PASS_ONLY';receipt['screenTerminal']='HOLD_SCREEN_CAPTURE_ONLY'if any(x['screenTerminal']!='PASS_SCREEN_CAPTURE_ONLY'for x in receipt['arms'])else'PASS_SCREEN_CAPTURE_ONLY'
except Exception as e:receipt['failure']=str(e);receipt['traceback']=traceback.format_exc()
finally:save()
print(receipt['terminal']);sys.exit(0 if receipt['terminal'].endswith('PASS_ONLY')else 1)
