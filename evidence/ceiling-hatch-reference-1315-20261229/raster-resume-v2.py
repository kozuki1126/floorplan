"""Append-only seven-arm resume; first FOS6 A0 physically preserved and never rerendered."""
from pathlib import Path as P
import argparse,hashlib,importlib.util,json,os,re,shutil,subprocess,sys,time
H=lambda b:hashlib.sha256(b).hexdigest()
G=lambda b:hashlib.sha1(f'blob {len(b)}\0'.encode()+b).hexdigest()
OLD=P('/tmp/ceiling-hatch-reference-1315-raster-actual')
OUT=P('/tmp/ceiling-hatch-reference-1315-raster-actual-resume-v2')
ORIGINAL=P('/tmp/ceiling-hatch-reference-1315-raster.py')
STAGER=P('/tmp/ceiling-hatch-reference-1315-run.py')
PREFIX=P('/tmp/ceiling-hatch-reference-1315-raster-resume-v2')
PINS={
 ORIGINAL:'217d84ef4ac570bf5e16104bbc4c1ad4f2eb78dc322be25ff7bfd458618b1f26',
 STAGER:'bcb95222fca2b27c78317cb38bb651f63cdd22a593ee0176d15804f04d911174',
 OLD/'render-receipt.json':'969934f18d5ac96f0b8dd62c2eb7c02019d1a81b2ac14bdba8d66ae1d219b218',
 OLD/'fos6/A0.png':'9b9613a230b3ca0651b714c9ce3cfed363f5dce9b01cc82cbf5698e79c01fec0',
 OLD/'fos6/A0.log':'34e0f7a7c41fbc1654cb7c14c4360ddfff4300ef4bf075b176ab9075ce38ef64',
 P('/tmp/ceiling-hatch-reference-1315-raster.json'):'b620cf5f6be4a48eb53d100a0b54260474f7ece2814dbb2637d5534e7862a570',
 P('/tmp/ceiling-hatch-reference-1315-raster.log'):'0dac390e0700a34530b86b8a17a392fdbe36948aa691c73d10653cc775c09295',
 P('/tmp/ceiling-hatch-reference-1315-source-actual/receipt.json'):'49959683c54d4e5acb1eaf0f50dcc2e670cab5d911a1df467051acf807a51fb4',
 P('/tmp/ceiling-hatch-reference-1315-actual.json'):'fa1a052847444f794642bc70f4cea75e1afd1d6c3074c0adf400da088b2a356e',
 P('/tmp/ceiling-hatch-reference-1315-tsc.json'):'6c15e7d23931d847fde14962e4186c9f6c410613071d9526bfa2b9fe23c9233c',
 P('/tmp/ceiling-hatch-reference-1315-stage.json'):'5b8b06e17351d908981898a69eb3d86e22fdc39508372fd6398082bcabca0acc',
}
def pin():
 for f,h in PINS.items():assert H(f.read_bytes())==h,str(f)
 assert G(ORIGINAL.read_bytes())=='63e30212cc23f5e32266ecfb32dd79f03a6a48f6' and G(STAGER.read_bytes())=='9d5bcb8242c1fd9cfada98b2f7f423ad2e7ccf32'
def mod(p,n):
 spec=importlib.util.spec_from_file_location(n,p);m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m);return m
pin();ref=mod(ORIGINAL,'exact_original_raster_comparator');stage=mod(STAGER,'exact_original_source_stage')
def pre():
 pin();assert stage.verify();assert stage.prior('actual')['workerReceiptSHA256']==PINS[P('/tmp/ceiling-hatch-reference-1315-source-actual/receipt.json')]
 ref.verify_source();assert H(ref.INK.read_bytes())=='a1db427b1666d73e477a841b925f2bc44185623cd178cd007f6da3ca8ab4c873'
 old=json.loads((OLD/'render-receipt.json').read_bytes());assert old['terminal']=='HOLD_IN_PROGRESS'and old['source']==ref.EXPECTED and len(old['records'])==1
 a=old['records'][0];assert a['case']=='fos6'and a['arm']=='A0'and a['returncode']==0 and a['svgSHA256']==ref.CASES['fos6'][0]and a['pngSHA256']==PINS[OLD/'fos6/A0.png']and a['logSHA256']==PINS[OLD/'fos6/A0.log']and a['pngBytes']==(OLD/'fos6/A0.png').stat().st_size
 assert (ref.SRC/'cases/fos6/A0.svg').read_bytes()==P('/tmp/opening-location-panel-actual-quarter1309/atomic-pairs/fos6/FP-01.svg').read_bytes()
 assert (OLD/'fos6/A0.png').read_bytes()==P('/tmp/opening-location-panel-actual-quarter1309-preview/fos6-FP-01.png').read_bytes()
 ref.png(OLD/'fos6/A0.png')
 hold=json.loads(P('/tmp/ceiling-hatch-reference-1315-raster.json').read_bytes());assert hold['terminal']=='HOLD' and hold['sourceExact'] and hold['returncode']==1
 assert b'resource HOLD before render: 4186096KiB' in P('/tmp/ceiling-hatch-reference-1315-raster.log').read_bytes()
 assert {str(f.relative_to(OLD))for f in OLD.rglob('*')if f.is_file()}=={'render-receipt.json','fos6/A0.png','fos6/A0.log'}
 return a
def waitmem(id,arm):
 timeline=[]
 for i in range(61):
  m=int(re.search(r'^MemAvailable:\s+(\d+) kB$',P('/proc/meminfo').read_text(),re.M)[1]);timeline.append(m)
  if m>=4194304:return m,timeline
  if i<60:time.sleep(2)
 raise RuntimeError(f'RESOURCE_HOLD_BEFORE_{id}_{arm}: wait120s at unchanged 4194304KiB minimum; sampled {timeline}')
def render():
 a=pre();assert not OUT.exists();OUT.mkdir();(OUT/'fos6').mkdir();(OUT/'mugi').mkdir()
 for ext in ('png','log'):
  p=OUT/'fos6'/('A0.'+ext);p.write_bytes((OLD/'fos6'/('A0.'+ext)).read_bytes());assert p.read_bytes()==(OLD/'fos6'/('A0.'+ext)).read_bytes()
 records=[{**a,'reusedExactA0':True,'originalRoot':str(OLD),'originalRenderReceiptSHA256':PINS[OLD/'render-receipt.json'],'notRerendered':True}]
 def save(status,**extra):
  (OUT/'render-receipt.json').write_text(json.dumps({'terminal':status,'source':ref.EXPECTED,'records':records,'originalFirstHoldPreserved':True,'originalRoot':str(OLD),'freshRenders':len(records)-1,**extra},indent=2)+'\n')
 save('HOLD_IN_PROGRESS')
 try:
  for id in ref.CASES:
   for arm in ref.ARMS:
    if(id,arm)==('fos6','A0'):continue
    m,timeline=waitmem(id,arm);d=OUT/id;src=ref.SRC/'cases'/id/(arm+'.svg');dest=d/(arm+'.png');log=d/(arm+'.log');assert not dest.exists()and not log.exists()
    cmd=['taskset','-c',ref.cpu(),str(ref.INK),str(src),'--export-type=png','--export-width=1680','--export-height=1188','--export-filename='+str(dest)]
    with log.open('xb')as f:r=subprocess.run(cmd,stdout=f,stderr=subprocess.STDOUT)
    entry={'case':id,'arm':arm,'argv':cmd,'svgSHA256':H(src.read_bytes()),'returncode':r.returncode,'logSHA256':H(log.read_bytes()),'memoryKiB':m,'memoryWaitTimelineKiB':timeline}
    if dest.is_file():entry.update(pngSHA256=H(dest.read_bytes()),pngBytes=dest.stat().st_size)
    records.append(entry);save('HOLD_IN_PROGRESS')
    assert r.returncode==0 and dest.is_file(),entry;ref.png(dest)
  assert len(records)==8;pre();assert (OUT/'fos6/A0.png').read_bytes()==(OLD/'fos6/A0.png').read_bytes() and (OUT/'fos6/A0.log').read_bytes()==(OLD/'fos6/A0.log').read_bytes()
  save('ACTUAL_RASTER_8_FILES_WRITTEN_ONLY')
 except Exception as e:
  save('HOLD_IN_PROGRESS',failure=str(e));raise
def compare():
 pre()
 q=json.loads((OUT/'render-receipt.json').read_bytes());assert q['terminal']=='ACTUAL_RASTER_8_FILES_WRITTEN_ONLY'and q['freshRenders']==7 and q['records'][0]['reusedExactA0'] and q['records'][0]['notRerendered']
 assert (OUT/'fos6/A0.png').read_bytes()==(OLD/'fos6/A0.png').read_bytes()and(OUT/'fos6/A0.log').read_bytes()==(OLD/'fos6/A0.log').read_bytes()
 # Exact original compare() function, with output root alone rebound.
 ref.OUT=OUT
 return ref.compare()
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('mode',choices=['pre','render','compare']);a=p.parse_args().mode
 if a=='pre':pre();print('CEILING_HATCH_RESUME_REUSE_A0_EXACT_PRECHECK')
 elif a=='render':render()
 else:sys.exit(compare())
