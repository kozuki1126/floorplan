"""KPA2 actual native+public raw gate. Execute only after parent browser/CPU grant."""
import pathlib,sys,hashlib,json,subprocess,traceback
P=pathlib.Path(__file__).resolve().parent
R=pathlib.Path('/tmp/mugi-front-authority-W4a-source')
W=pathlib.Path('/workspace/scratch/ccdb7c42ce26')
CH=W/'restore-browser/chromium/chromium'
A=pathlib.Path('/tmp/cafe-E-checkout-W900-static/cafe-E-v1-checkout-only.floorplan.json')
B=P.parent/'cafe-E-KPA2-MUGI-native-front-design.floorplan.json'
H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
assert H(A)=='56557e6d7ec132e4b7744a74bdb7d9809b0d6b497296b19385f3abde2b19d8e7'and H(B)=='28d550e18ba202a99c0064eac0415dd5b1c18ec9110626aea927bb61039ecbdc'
def inv(g):
 m={str(p.relative_to(R)):H(p)for x in g.split('/')for p in(R/x).rglob('*')if p.is_file()};return len(m),hashlib.sha256(json.dumps(m,sort_keys=True,separators=(',',':')).encode()).hexdigest()
assert inv('src')==(1188,'89b40b90257bb62e54a5a7dc3648151fdfa89d15803eac79dc72d207e18a6819')and inv('dist')==(7,'416a4130d97d2ce4cfbd3cd4c27255e575394d900d711088df49eef0bf5e51c0')and H(R/'dist/index.html')=='a56dbe71cce30e253673fd944ec56a1e6ea7a8a7a579777151c9b68a5f36aa61'
assert inv('assets/public/scripts')==(318,'7f054abdbcabb0e3f5ac7cb02081b0e17832f07088fea8a8676c894384c2b168')and H(CH)=='78af8b346e62fd075f14f898754c867a217302095cac0efb5560f9307aff3121'
assert H(P/'native-gate.mjs')=='c08e66f2d735bd25bffa6ffacd1da4aca35f18108674d36232db6d14150ed54c'and H(P/'public-arm.py')=='bde3a5cc45cc5ad2d0a4368f876255ebd5081fd6b33335d44c3cd881d3f683e4'and H(P/'raw-cad-gate.py')=='51cf9b1e31770c3cd9ac881f5baabbf0a5be1fd31605839c3d20f3410181dd43'
out=pathlib.Path(sys.argv[1]);assert out.resolve().is_relative_to(pathlib.Path('/tmp'))and not out.exists();out.mkdir()
receipt={'terminal':'HOLD','scope':'Data-only authored kitchen wall, no renderer change, no construction/operation/egress claim','sourceA':H(A),'sourceB':H(B),'arms':[]}
def save():(out/'terminal.json').write_text(json.dumps(receipt,ensure_ascii=False,indent=2)+'\n')
def run(args,log):
 with log.open('xb')as f:subprocess.run([str(x)for x in args],stdout=f,stderr=subprocess.STDOUT,check=True)
try:
 run(['node','--experimental-strip-types',P/'native-gate.mjs',R,A,B,out/'native-proof.json'],out/'native.log');n=json.loads((out/'native-proof.json').read_text());assert n['terminal']=='KPA2_NATIVE_SOURCE_AUTHORITY_OPENING_GEOMETRY_PASS_ONLY';receipt['nativeProofSHA']=H(out/'native-proof.json');save()
 for arm,src in [('A0',A),('B',B),('A1',A)]:
  q=out/arm;case='KPA2'if arm=='B'else'E'
  run([sys.executable,P/'public-arm.py','--root',R,'--project',src,'--chromium',CH,'--out',q,'--arm',arm,'--case',case,'--width','1440','--b-index','a56dbe71cce30e253673fd944ec56a1e6ea7a8a7a579777151c9b68a5f36aa61','--b-dist','416a4130d97d2ce4cfbd3cd4c27255e575394d900d711088df49eef0bf5e51c0'],out/(arm+'-public.log'))
  r=json.loads((q/'report.json').read_text());assert r['terminal']=='PASS_PUBLIC_DOWNLOADS_RAW_COMPARE_PENDING'and r['arm']==arm and r['inputSHA']==H(src)and all(c['pass']for c in r['checks'])and not r['errors']
  assert r['screenTerminal'] in ('PASS_ALL_FOUR_ACTUAL_SCREENS','HOLD_SCREEN_CAPTURE_ONLY')
  receipt['arms'].append({'arm':arm,'publicChecks':len(r['checks']),'sourceSHA':H(src),'ordinarySHA':H(q/'ordinary-visible.glb'),'cgSHA':H(q/'cg-visible-include.glb'),'screenTerminal':r['screenTerminal'],'screens':r['screens'],'screenFailures':r['screenFailures']});save()
  # A0 must retain actual historic E old bytes before B can proceed.
  if arm!='B':
   assert H(q/'ordinary-visible.glb')=='ecf4660910dd8819944d9b94ee08589304758d0c783dd23715d7ed2c3872a562'and H(q/'cg-visible-include.glb')=='6782ae7ed6a2d078a909d5c4643b121db113d3b051bd04253dc61006e9e5a663','historic E raw bytes mismatch'
 run([sys.executable,P/'raw-cad-gate.py',out],out/'raw-cad.log');r=json.loads((out/'raw-cad-proof.json').read_text());assert r['terminal']=='KPA2_PUBLIC_CAD_CG_EXACT_AUTHORED_FRONT_PASS_ONLY';receipt['rawCadProofSHA']=H(out/'raw-cad-proof.json')
 receipt['terminal']=r['terminal']
 receipt['screenTerminal']='PASS_ALL_TWELVE_ACTUAL_SCREENS'if all(a['screenTerminal']=='PASS_ALL_FOUR_ACTUAL_SCREENS'for a in receipt['arms'])else 'HOLD_SCREEN_CAPTURE_ONLY'
 receipt['screenScope']='Independent actual screen proof; raw terminal does not imply screen success.'
except Exception as e:receipt['failure']=str(e);receipt['traceback']=traceback.format_exc()
finally:save()
print(receipt['terminal']);sys.exit(0 if receipt['terminal']=='KPA2_PUBLIC_CAD_CG_EXACT_AUTHORED_FRONT_PASS_ONLY'else 1)
