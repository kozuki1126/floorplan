from pathlib import Path as P
import importlib.util,shutil,re,sys,subprocess,json
D=P('/tmp/floorplan-builtin-external-delivery-v1-rebased1427');sp=importlib.util.spec_from_file_location('stage',D/'stage-target.py');g=importlib.util.module_from_spec(sp);sp.loader.exec_module(g)
V=g.W/'raw-v4-diagnostic'
def run(mode,scope):
 assert mode in ['A0','B','A1'] and scope in ['raw','fixture'];g.gate();g.verifyfile(D/'raw-baseline-pins.json',g.M['rawBaselinePins']);g.mem();assert json.loads((D/'glb-reference-pin-v2.json').read_text())==next(x for x in json.loads((D/'payload/src/lib/externalBuiltinDeliveryPinsV1.json').read_text()) if x['presetId']=='tanico-tre-wt90nb' and x['lod']=='near');V.mkdir(exist_ok=True);W=V/(scope+'-stage-'+mode);O=V/('raw-'+mode);G=V/('glb-'+mode);assert not W.exists() and not (O if scope=='raw' else G).exists();S=g.W/'transformed-typecheck'if mode=='B'else g.A;shutil.copytree(S,W,symlinks=True)
 pin=g.M['transformed']if mode=='B'else g.M['baseSource'];assert g.fp(g.inv(W,'src'))==pin and g.fp(g.inv(W,'scripts'))==g.M['adoptedScripts'];x=W/'private-raw-worker';x.mkdir();shutil.copy2(D/'raw-worker.test.ts',x/'actual.test.ts');shutil.copy2(D/'glb-worker-v4-diagnostic.test.ts',x/'glb.test.ts');env=g.env();env['HIBIKI_CONTINUATION_PRIVATE_RAW_ARM']=mode;env['EXTERNAL_BUILTIN_RAW_OUT']=str(O);env['EXTERNAL_BUILTIN_RAW_PIN_FILE']=str(D/'raw-baseline-pins.json');env['EXT_GLB_ARM']=mode;env['EXT_GLB_PIN_FILE']=str(D/'glb-reference-pin-v2.json');env['EXT_GLB_OUTPUT']=str(G);cpu=re.search(r'^Cpus_allowed_list:\s*(\d+)',P('/proc/self/status').read_text(),re.M)[1];log=V/(scope+'-'+mode+'.log')
 with log.open('xb')as f:r=subprocess.run(['taskset','-c',cpu,'./node_modules/.bin/vitest','run',('private-raw-worker/actual.test.ts' if scope=='raw' else 'private-raw-worker/glb.test.ts'),'--maxWorkers=1'],cwd=W,env=env,stdout=f,stderr=subprocess.STDOUT,timeout=240)
 assert r.returncode==0 and g.fp(g.inv(W,'src'))==pin;g.gate();print(log.read_text())
if __name__=='__main__':
 assert sys.argv[1:]==['A0'];run('A0','fixture')
