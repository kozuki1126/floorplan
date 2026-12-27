"""MUGI ceiling-only private data actual A0/B/A1 current passive1189 frozen; raw/screen gates separate."""
import pathlib,sys,json,hashlib,subprocess,traceback,importlib.util
P=pathlib.Path(__file__).resolve().parent;H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest();S=pathlib.Path('/tmp/mugi-front-authority-candidate/bakery-B-front-authority.floorplan.json');T=P/'bakery-C-ceiling-reference.floorplan.json';ROOT=pathlib.Path('/tmp/cg-passive-ceiling-MUGI-v2-source');CH=pathlib.Path(sys.argv[2]);assert len(sys.argv)==3;HIST=pathlib.Path('/tmp/mugi-front-authority-W4a-actual/B')
assert H(S)=='6797b597624eada75073e365fcacd65c68613f3198b0dbdb7b49be205ac6cb0d'and H(T)=='d0ab4139c1405b169b755c4457bf2d7c17ce1be62725198e59efc61f34a0ede9';d=json.loads(T.read_text());assert len(d['ceilings'])==1;d['ceilings']=[];assert d['viewSettings']['layers']['ceilings']is True;d['viewSettings']['layers']['ceilings']=False;assert d==json.loads(S.read_text())
out=pathlib.Path(sys.argv[1]);assert out.resolve().is_relative_to(pathlib.Path('/tmp'))and not out.exists();out.mkdir();spec=importlib.util.spec_from_file_location('cg',P/'compare-cg.py');cg=importlib.util.module_from_spec(spec);spec.loader.exec_module(cg)
receipt={'terminal':'HOLD','originalSourceSHA':H(S),'candidateSourceSHA':H(T),'arms':[]}
def save():(out/'terminal.json').write_text(json.dumps(receipt,ensure_ascii=False,indent=2)+'\n')
def run(args,log):
 with log.open('wb')as f:subprocess.run([sys.executable,*map(str,args)],stdout=f,stderr=subprocess.STDOUT,check=True)
try:
 for arm in ['A0','B','A1']:
  q=out/arm;is_b=arm=='B';src=T if is_b else S;case='ceil1'if is_b else'original';rawlabel='B'if is_b else'A'
  run([P/'public-arm.py','--root',ROOT,'--project',src,'--chromium',CH,'--out',q,'--arm',arm],out/(arm+'-public.log'))
  r=json.loads((q/'report.json').read_text());assert r['terminal']=='PASS_PUBLIC_DOWNLOADS_RAW_COMPARE_PENDING'and r['arm']==arm and r['inputSHA']==H(src)and all(x['pass']for x in r['checks'])and not r['errors'];assert all(H(q/n)==x['sha256'] and (q/n).stat().st_size==x['bytes'] for n,x in r['downloads'].items())
  for n,x in r['screens'].items():assert H(q/(n+'.png'))==x['sha256']
  for n,x in r['screenFailures'].items():assert x['kind']=='PLAYWRIGHT_SCREENSHOT_TIMEOUT'and not x['pageClosed']
  ordinary=q/'ordinary.glb';inc=q/'cg-legacy.glb';og=cg.graph(ordinary,case=case);ig=cg.graph(inc,cg_policy='include-registered',case=case);assert len(og['targets'])==9 and len(og['rows'])-len(ig['rows'])==9 and len(og['ceilings'])==len(ig['ceilings'])==(1 if is_b else 0);cg.equal_graph(cg.graph(ordinary,True,False,case=case),ig,'exact 9 known planning leaves')
  assert len(og['rows'])==(1128 if is_b else 1127)and len(ig['rows'])==(1119 if is_b else 1118)
  if is_b:
   cg.equal_graph(cg.graph(out/'A0/ordinary.glb',case='original'),cg.graph(ordinary,remove_ceiling=True,case=case),'ordinary only registered ceiling')
   cg.equal_graph(cg.graph(out/'A0/cg-legacy.glb',cg_policy='include-registered',case='original'),cg.graph(inc,remove_ceiling=True,cg_policy='include-registered',case=case),'CG only registered ceiling')
   run([P/'passive-compare.py',inc,q/'cg-passive.glb'],q/'passive-proof.json')
   for g in [ordinary,inc,q/'cg-passive.glb']:run([P/'verify-ceiling.py',src,g,q/(g.stem+'-ceiling-raw.json')],q/(g.stem+'-ceiling-raw.log'))
  else:assert H(ordinary)==H(HIST/'ordinary-visible.glb') and H(inc)==H(HIST/'cg-visible-include.glb')
  raw={}
  for label,g in [('ordinary',ordinary),('cg',inc)]+([('passive',q/'cg-passive.glb')]if is_b else[]):
   f=q/(label+'-direct-raw.json');c=q/(label+'-architecture-raw.json');run([P/('raw'+rawlabel)/'verify.py',src,g,ROOT,f],q/(label+'-direct-raw.log'));x=json.loads(f.read_text());old=json.loads((HIST/((label if label!='passive'else'cg')+'-direct-raw.json')).read_text());assert x['terminal']=='RAW_DETAILED_EXPORT_FIXTURE_AND_AUTHORED_OPENING_PASS_ONLY' and x['allNativeNear'] and x['fixtureCount']==17 and x['uniqueSourceAssets']==14 and sum(z['actualTriangles']for z in x['rows'])==45246 and x['rows']==old['rows'] and x['authoredExteriorOpeningIds']==old['authoredExteriorOpeningIds'] and x['authoredInteriorOpeningIds']==old['authoredInteriorOpeningIds'] and x['authoredWalls']==old['authoredWalls']
   run([P/'architecture-check.py',src,g,c],q/(label+'-architecture-raw.log'));z=json.loads(c.read_text());oldarch=json.loads((HIST/'cg-architecture-raw.json').read_text());assert z['terminal']=='MUGI_AUTHORED_INTERNAL_GAPS_PASS_NO_LEGACY_RAY_HIT' and z['openingRows']==oldarch['openingRows'] and z['sourceWallSolids']==oldarch['sourceWallSolids'] and z['legacyFallbackMeshes']==oldarch['legacyFallbackMeshes'];raw[label]={'glbSHA':H(g),'rawSHA':H(f),'architectureSHA':H(c)}
  run([P/'cad-check.py',src,q,q,q/'cad-proof.json'],out/(arm+'-cad.log'))
  saved=json.loads((q/'before.json').read_text());orig=json.loads((out/'A0'/'before.json').read_text())
  if is_b:
   assert saved['ceilings']==json.loads(T.read_text())['ceilings'] and saved['viewSettings']['layers']['ceilings']is True;saved['ceilings']=[];saved['viewSettings']['layers']['ceilings']=False;run([P/'cad-ceiling.py',out/'A0',q,q/'cad-ceiling-proof.json'],q/'cad-ceiling.log')
  assert saved==orig
  receipt['arms'].append({'arm':arm,'publicChecks':len(r['checks']),'screenTerminal':r['screenTerminal'],'proofs':raw,'cadProofSHA':H(q/'cad-proof.json'),'passiveProofSHA':H(q/'passive-proof.json')if is_b else None,'ceilingCadProofSHA':H(q/'cad-ceiling-proof.json')if is_b else None});save();print(receipt['arms'][-1],flush=True)
 for n in ['ordinary.glb','cg-legacy.glb','ordinary-after.glb']+[f'{tag}.{k}'for tag in ['before','after']for k in ['json','svg','dxf','fixtures.csv','zones.csv','specifications.csv']]:assert H(out/'A0'/n)==H(out/'A1'/n)
 receipt['terminal']='MUGI_CEILING_ONE_SOURCE_PHYSICAL_AND_PASSIVE_RAW_CAD_PASS_ONLY';receipt['screenTerminal']='HOLD_SCREEN_CAPTURE_ONLY'if any(x['screenTerminal']!='PASS_SCREEN_CAPTURE_ONLY'for x in receipt['arms'])else'PASS_SCREEN_CAPTURE_ONLY'
except Exception as e:receipt['failure']=str(e);receipt['traceback']=traceback.format_exc()
finally:save()
print(receipt['terminal']);sys.exit(0 if receipt['terminal'].endswith('PASS_ONLY')else 1)
