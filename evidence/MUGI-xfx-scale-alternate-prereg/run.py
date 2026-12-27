"""Separate post-observation CAD scope, exact prior A0/B and fresh A1 only; first HOLD untouched."""
import pathlib,sys,hashlib,json,subprocess,traceback
P=pathlib.Path(__file__).resolve().parent;Q=pathlib.Path('/tmp/mugi-xfx-reference-prereg');OLD=pathlib.Path('/tmp/mugi-xfx-reference-actual');ROOT=pathlib.Path('/tmp/cg-passive-ceiling-MUGI-v2-source')
C=pathlib.Path('/tmp/mugi-ceiling-reference-prereg/bakery-C-ceiling-reference.floorplan.json');D=Q/'bakery-D-xfx-OFF-reference.floorplan.json';CH=pathlib.Path(sys.argv[2]);out=pathlib.Path(sys.argv[1]);assert len(sys.argv)==3 and out.resolve().is_relative_to(pathlib.Path('/tmp')) and not out.exists();out.mkdir()
H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
assert H(Q/'public-arm.py')=='6fd9d434e29eb82fabcea95006eaed430faabb0e2fc97bb04630e28ac2747d13'
assert all(H(OLD/path)==sha for path,sha in json.loads((P/'actual-input-pins.json').read_text()).items())
old=json.loads((OLD/'terminal.json').read_text());assert old['terminal']=='HOLD' and len(old['arms'])==1 and old['arms'][0]['arm']=='A0' and 'cad-lights.py' in old['failure']
record={'terminal':'HOLD','scope':'post-observation scale/annotation-aware alternate, exact held A0/B plus fresh A1; prior strict HOLD retained','originalStrictTerminalSHA':H(OLD/'terminal.json'),'originalStrictCadHoldLogSHA':H(OLD/'B/cad-lights.log'),'candidatePassiveSHA':H(OLD/'B/cg-passive.glb')}
def save():(out/'terminal.json').write_text(json.dumps(record,ensure_ascii=False,indent=2)+'\n')
def run(args,log):
 with log.open('wb')as f:subprocess.run([sys.executable,*map(str,args)],stdout=f,stderr=subprocess.STDOUT,check=True)
try:
 run([P/'alternate-cad.py',OLD/'A0',OLD/'B',C,D,out/'alternate-cad.json'],out/'alternate-cad.log')
 record['alternateCadSHA']=H(out/'alternate-cad.json');save()
 q=out/'A1';run([Q/'public-arm.py','--root',ROOT,'--project',C,'--chromium',CH,'--out',q,'--arm','A1'],out/'A1-public.log')
 r=json.loads((q/'report.json').read_text());ar=json.loads((OLD/'A0/report.json').read_text());br=json.loads((OLD/'B/report.json').read_text());assert r['terminal']=='PASS_PUBLIC_DOWNLOADS_RAW_COMPARE_PENDING'and r['arm']=='A1' and r['inputSHA']==H(C)and all(x['pass']for x in r['checks'])and not r['errors']
 assert ar['terminal']==br['terminal']=='PASS_PUBLIC_DOWNLOADS_RAW_COMPARE_PENDING' and len(ar['checks'])==85 and len(br['checks'])==76
 assert all(H(q/n)==x['sha256'] and (q/n).stat().st_size==x['bytes'] for n,x in r['downloads'].items())
 for n,x in r['screens'].items():assert H(q/(n+'.png'))==x['sha256']
 for n,x in r['screenFailures'].items():assert x['kind']=='PLAYWRIGHT_SCREENSHOT_TIMEOUT'and not x['pageClosed']
 nms=['ordinary.glb','cg-legacy.glb','cg-passive.glb','cg-legacy-after.glb','ordinary-after.glb']+[f'{tag}.{k}'for tag in ['before','after']for k in ['json','svg','dxf','fixtures.csv','zones.csv','specifications.csv']]
 assert all(H(q/n)==H(OLD/'A0'/n)for n in nms);record['A1RawIdenticalFiles']={n:H(q/n)for n in nms}
 run([Q/'cad-check.py',C,q,q,q/'cad-proof.json'],out/'A1-cad.log');assert H(q/'cad-proof.json')==H(OLD/'A0/cad-proof.json')
 record.update(terminal='MUGI_XFX12_OFF_NATIVE_CAD_CG_SCALE_AWARE_ALTERNATE_PASS_ONLY',publicChecks=[85,76,len(r['checks'])],A1ReceiptSHA=H(q/'report.json'),screenTerminal='HOLD_SCREEN_CAPTURE_ONLY' if any(z['screenTerminal']!='PASS_SCREEN_CAPTURE_ONLY'for z in [ar,br,r])else'PASS_SCREEN_CAPTURE_ONLY')
except Exception as e:record['failure']=str(e);record['traceback']=traceback.format_exc()
finally:save()
print(record['terminal']);sys.exit(0 if record['terminal'].endswith('PASS_ONLY')else 1)
