from pathlib import Path as P
import importlib.util,shutil,re,sys,subprocess,json
D=P('/tmp/floorplan-builtin-external-delivery-v1-rebased1427');sp=importlib.util.spec_from_file_location('stage',D/'stage-target.py');g=importlib.util.module_from_spec(sp);sp.loader.exec_module(g)
V=g.W/'raw-v5-transport-only'
def run(mode,scope):
 assert mode in ['A0','B','A1'] and scope in ['raw','fixture'];g.gate();g.verifyfile(D/'raw-baseline-pins.json',g.M['rawBaselinePins']);g.mem();assert json.loads((D/'glb-reference-pin-v2.json').read_text())==next(x for x in json.loads((D/'payload/src/lib/externalBuiltinDeliveryPinsV1.json').read_text()) if x['presetId']=='tanico-tre-wt90nb' and x['lod']=='near');V.mkdir(exist_ok=True);W=V/(scope+'-stage-'+mode);O=V/('raw-'+mode);G=V/('glb-'+mode);assert not W.exists() and not (O if scope=='raw' else G).exists();S=g.W/'transformed-typecheck'if mode=='B'else g.A;shutil.copytree(S,W,symlinks=True)
 pin=g.M['transformed']if mode=='B'else g.M['baseSource'];assert g.fp(g.inv(W,'src'))==pin and g.fp(g.inv(W,'scripts'))==g.M['adoptedScripts'];x=W/'private-raw-worker';x.mkdir();shutil.copy2(D/'raw-worker.test.ts',x/'actual.test.ts');shutil.copy2(D/'transport-import-only-v5.test.ts',x/'glb.test.ts');env=g.env();env['HIBIKI_CONTINUATION_PRIVATE_RAW_ARM']=mode;env['EXTERNAL_BUILTIN_RAW_OUT']=str(O);env['EXTERNAL_BUILTIN_RAW_PIN_FILE']=str(D/'raw-baseline-pins.json');env['EXT_GLB_ARM']=mode;env['EXT_GLB_PIN_FILE']=str(D/'glb-reference-pin-v2.json');env['EXT_GLB_OUTPUT']=str(G);cpu=re.search(r'^Cpus_allowed_list:\s*(\d+)',P('/proc/self/status').read_text(),re.M)[1];log=V/(scope+'-'+mode+'.log')
 with log.open('xb')as f:r=subprocess.run(['taskset','-c',cpu,'./node_modules/.bin/vitest','run',('private-raw-worker/actual.test.ts' if scope=='raw' else 'private-raw-worker/glb.test.ts'),'--maxWorkers=1'],cwd=W,env=env,stdout=f,stderr=subprocess.STDOUT,timeout=240)
 assert r.returncode==0 and g.fp(g.inv(W,'src'))==pin;g.gate();print(log.read_text())
def verify():
 paths=[V/('glb-'+m)/'import-proof.json' for m in ['A0','B','A1']]
 b=[p.read_bytes()for p in paths];assert b[0]==b[1]==b[2]
 rows=[json.loads((p.parent/'receipt.json').read_text())for p in paths];assert all(r['nativeDataUnchanged'] and r['terminal']=='AUTHENTICATED_TRANSPORT_IMPORT_ONLY' and r['proofSHA']==g.H(b[0]) for r in rows)
 assert [r['injectedExternalFetches'] for r in rows]==[0,1,0]
 proof=json.loads(b[0]);assert len(proof['meshRows'])==4 and proof['materialCount']==4 and proof['sourceScalarPbrExact1e6'] and proof['textureCount']==0 and proof['triangleCount']>0
 (V/'import-independent.json').write_text(json.dumps({'terminal':'AUTHENTICATED_TRANSPORT_IMPORT_ABA_EXACT','source':g.M['candidate'],'transformed':g.M['transformed'],'proofSHA':g.H(b[0]),'meshCount':4,'triangleCount':proof['triangleCount'],'materialCount':4,'wireNetworkMeasured':False,'browserMeasured':False,'fixtureOnlyGlb':'HOLD_GENERIC_ARTIFACT_AUDIT','wholeTexturedSceneGlb':'HOLD_CANVAS_UNAVAILABLE'},indent=2)+'\n')
if __name__=='__main__':
 m=sys.argv[1];verify() if m=='verify' else run(m,'fixture')
