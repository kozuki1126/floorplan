from pathlib import Path as P
import importlib.util,sys,json,subprocess,re,base64
D=P('/tmp/floorplan-builtin-external-delivery-v1-rebased1427');sp=importlib.util.spec_from_file_location('stage',D/'stage-target.py');g=importlib.util.module_from_spec(sp);sp.loader.exec_module(g);OLD=g.A.parent;W=g.W
pins=json.loads((g.D/'payload/src/lib/externalBuiltinDeliveryPinsV1.json').read_bytes());assert len(pins)==251

def files(p):return {f.relative_to(p).as_posix():f for f in p.rglob('*')if f.is_file()}
def build(mode):
 assert mode in g.FLAGS;out=W/('dist-'+mode);assert not out.exists();r=g.run('build-'+mode,['./node_modules/.bin/vite','build','--outDir',str(out)],mode);old=files(OLD/('dist-off'if mode=='external-v1'else 'dist-'+mode));new=files(out)
 if mode=='external-v1':
  expected={f"builtin-models/{p['sha256']}/{p['file']}":p for p in pins};assert set(new)-set(old)==set(expected) and not set(old)-set(new)and len(new)==259
  for k in set(old)-{'index.html'}:assert old[k].read_bytes()==new[k].read_bytes()
  for k,p in expected.items():b=new[k].read_bytes();assert b==(g.B/'src/assets/builtin'/p['file']).read_bytes()and len(b)==p['bytes'] and g.H(b)==p['sha256']
  h=new['index.html'].read_bytes();oldIndex=old['index.html'].read_bytes();assert len(h)<=12_000_000 and len(h)*100<=len(oldIndex)*35 and not re.search(rb'data:[A-Za-z0-9.+/-]+;base64,Z2xURg',h);assert b'builtin-models/'in h
  r.update({'externalIndexBytes':len(h),'baselineIndexBytes':len(oldIndex),'reductionBytes':len(oldIndex)-len(h),'externalGLBExact':251,'externalGLBRawBytes':sum(p['bytes']for p in pins),'embeddedGLBDataURLs':0,'runtimeHeapMeasured':False,'actualBrowser':False})
 else:assert set(old)==set(new)and all(old[k].read_bytes()==new[k].read_bytes()for k in old)and not any('builtin-models/'in k for k in new)
 r.update({'terminal':'EXTERNAL_BUILTIN_STATIC_PASS_ONLY','exactArtifactCount':len(new),'priorDirectExact':mode!='external-v1','files':{k:[p.stat().st_size,g.H(p.read_bytes())]for k,p in new.items()}});(W/('build-'+mode+'.json')).write_text(json.dumps(r,indent=2)+'\n')
def conflict(name,flags):
 g.gate();m=g.mem();e=g.env();e.update(flags);e['VITE_BUILTIN_EXTERNAL_DELIVERY_V1']='1';out=W/('conflict-'+name);log=W/('conflict-'+name+'.log');assert not out.exists()and not log.exists();cpu=re.search(r'^Cpus_allowed_list:\s*(\d+)',P('/proc/self/status').read_text(),re.M)[1]
 with log.open('xb')as f:p=subprocess.run(['taskset','-c',cpu,'./node_modules/.bin/vite','build','--outDir',str(out)],cwd=g.B,env=e,stdout=f,stderr=subprocess.STDOUT,timeout=120)
 g.gate();assert p.returncode!=0 and not out.exists();t=log.read_text();assert any(x in t for x in ['External builtin delivery V1 cannot combine','requires V1 flag','requires V1 floor-point flag','requires HIBIKI V4 flag']);
 if len(flags)>1:assert 'External builtin delivery V1 cannot combine'in t
 (W/('conflict-'+name+'.json')).write_text(json.dumps({'flags':flags,'expectedRejection':True,'actualExit':p.returncode,'logSHA':g.H(log.read_bytes()),'source':g.M['candidate'],'MemAvailableKiB':m},indent=2)+'\n')
if __name__=='__main__':
 if sys.argv[1]=='all-builds':
  for mode in g.FLAGS:build(mode)
 elif sys.argv[1]=='all-conflicts':
  flags=set(k for e in g.FLAGS.values()for k in e)-{'VITE_BUILTIN_EXTERNAL_DELIVERY_V1'};assert len(flags)==15
  for flag in sorted(flags):conflict(flag,{flag:'1'})
  for mode in ['extended-v2','archive-v2','modifier']:conflict(mode,g.FLAGS[mode])
 else:build(sys.argv[1])
