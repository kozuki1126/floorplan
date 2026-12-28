"""Root-only actual raster comparison. No runtime UI, no export or print admission."""
from pathlib import Path as P
import argparse,hashlib,io,json,os,re,subprocess,sys,xml.etree.ElementTree as E
import numpy as np
from PIL import Image
H=lambda b:hashlib.sha256(b).hexdigest()
SRC=P('/tmp/ceiling-hatch-reference-1315-source-actual')
OUT=P('/tmp/ceiling-hatch-reference-1315-raster-actual')
INK=P('/usr/bin/inkscape')
EXPECTED=[1315,'468322e8d1200d4c497bbf6427ac3eb2879d04e783e4284254ac88c0c393a723']
CASES={'fos6':('064162d385ba8fd9100c5654770305b1ab133b623c7a99abce030e11905aedfb','19267004e0771bfd1cdc08217093f39cb3f31fe605264e84f05fffab2f715b86',[84,74.5,804,714.5]),'mugi':('3c536890bbe0119392a9e2751ff5190966967b6564a0b0cf46e436f7c6f855a1','aea0715f6ea57252b94a53905cd45ad4d016b4d927834abbdb6cb6befdb8b190',[284,190.66666666666663,604,617.3333333333334])}
ARMS=['A0','B','A1','C-diagnostic']
def mem():
 m=int(re.search(r'^MemAvailable:\s+(\d+) kB$',P('/proc/meminfo').read_text(),re.M)[1]);assert m>=4194304,f'resource HOLD before render: {m}KiB';return m
def cpu():return re.search(r'^Cpus_allowed_list:\s+(\S+)',P('/proc/self/status').read_text(),re.M)[1].split(',')[0].split('-')[0]
def checked(p,w):
 b=p.read_bytes();assert len(b)==w['bytes']and H(b)==w['sha256'],str(p);return b
def png(p):
 b=p.read_bytes();im=Image.open(io.BytesIO(b));assert im.size==(1680,1188) and im.mode in ('RGB','RGBA');a=np.asarray(im.convert('RGBA'));assert np.all(a[:,:,3]==255),str(p);return a[:,:,:3].astype(np.int16)
def root(b):return E.fromstring(b)
def sig(x):return E.tostring(x,encoding='utf-8')
def obj(r,key,val):
 xs=r.findall(f'.//*[@{key}="{val}"]');assert len(xs)==1,(key,val,len(xs));return xs[0]
def rect(r,expected):
 g=obj(r,'id','ceilings');assert len(g)==1
 p=g[0];v=np.array([[float(x)for x in t.split(',')]for t in p.attrib['points'].split()]);assert v.shape==(4,2)
 bounds=[float(v[:,0].min()),float(v[:,1].min()),float(v[:,0].max()),float(v[:,1].max())];assert np.allclose(bounds,expected,atol=1e-10,rtol=0)
 assert {tuple(x) for x in v}=={(bounds[0],bounds[1]),(bounds[2],bounds[1]),(bounds[2],bounds[3]),(bounds[0],bounds[3])};return bounds
def receipt():
 q=json.loads((SRC/'receipt.json').read_bytes());assert q['terminal']=='CEILING_HATCH_REFERENCE_ACTUAL_SOURCE_PASS_ONLY'and q['source']==EXPECTED and q['negativeNoArtifact']==10 and q['originalSealedZipExact']and q['originalOrdinarySvgExact']and q['mugiHistoricalSourceExact'];return q
def verify_source():
 q=receipt();assert [x['id']for x in q['cases']]==list(CASES)
 for c in q['cases']:
  id=c['id'];a0,bsha,box=CASES[id];d=SRC/'cases'/id;raw={arm:checked(d/(arm+'.svg'),c['files'][arm+'.svg'])for arm in ARMS}
  assert H(raw['A0'])==a0 and H(raw['B'])==bsha and raw['A1']==raw['A0'] and raw['A0']==P(c['sourcePath']).read_bytes()
  a,b,diag=map(root,[raw['A0'],raw['B'],raw['C-diagnostic']]);rect(a,box);rect(b,box);rect(diag,box)
  for key,val in [('id',a)for a in ['ceilings','fixtures','walls','openings','ceiling-annotations','zone-schedule']]+[('data-role','scale-bar'),('data-role','overall-dimensions')]:
   assert sig(obj(a,key,val))==sig(obj(b,key,val))==sig(obj(diag,key,val)),(id,key,val)
  dense=obj(a,'id','plan-ceiling-hatch');sparse=obj(b,'id','plan-ceiling-hatch');zero=obj(diag,'id','plan-ceiling-hatch')
  assert dense.get('width')==dense.get('height')=='14' and sparse.get('width')==sparse.get('height')=='28'
  assert dense[0].get('stroke-width')==sparse[0].get('stroke-width')=='1.35' and dense[0].get('stroke-opacity')==sparse[0].get('stroke-opacity')=='0.38'
  assert dense[1].get('r')==sparse[1].get('r')=='1.15' and dense[1].get('fill-opacity')==sparse[1].get('fill-opacity')=='0.28'
  assert zero[0].get('stroke-opacity')==zero[1].get('fill-opacity')=='0'
  rr=raw['B'].decode()
  for old,new in reversed(c['edits']):assert rr.count(new)==1;rr=rr.replace(new,old)
  assert rr.encode()==raw['A0'];assert b.get('data-presentation-reference-only')=='true' and b.get('data-drafting-profile')=='reference-only'
  assert '施工・申請用途不可' in raw['B'].decode()
  if id=='fos6':assert b.get('data-opening-location-pair-complete')=='false' and b.get('data-source-opening-location-pair-complete')=='true'
 return q
def render():
 verify_source();assert H(INK.read_bytes())=='a1db427b1666d73e477a841b925f2bc44185623cd178cd007f6da3ca8ab4c873'
 assert not OUT.exists();OUT.mkdir();records=[]
 def save(status):
  p=OUT/'render-receipt.json';p.write_text(json.dumps({'terminal':status,'source':EXPECTED,'records':records},indent=2)+'\n')
 save('HOLD_IN_PROGRESS')
 for id in CASES:
  d=OUT/id;d.mkdir()
  for arm in ARMS:
   m=mem();src=SRC/'cases'/id/(arm+'.svg');dest=d/(arm+'.png');log=d/(arm+'.log');assert not dest.exists()and not log.exists()
   cmd=['taskset','-c',cpu(),str(INK),str(src),'--export-type=png','--export-width=1680','--export-height=1188','--export-filename='+str(dest)]
   with log.open('xb')as f:r=subprocess.run(cmd,stdout=f,stderr=subprocess.STDOUT)
   entry={'case':id,'arm':arm,'argv':cmd,'svgSHA256':H(src.read_bytes()),'returncode':r.returncode,'logSHA256':H(log.read_bytes()),'memoryKiB':m}
   if dest.is_file():entry.update(pngSHA256=H(dest.read_bytes()),pngBytes=dest.stat().st_size)
   records.append(entry);save('HOLD_IN_PROGRESS')
   assert r.returncode==0 and dest.is_file(),entry;png(dest)
 save('ACTUAL_RASTER_8_FILES_WRITTEN_ONLY')
def compare():
 verify_source();q=json.loads((OUT/'render-receipt.json').read_bytes());assert q['terminal']=='ACTUAL_RASTER_8_FILES_WRITTEN_ONLY'and q['source']==EXPECTED and len(q['records'])==8
 results=[];all_ok=True;y,x=np.ogrid[:1188,:1680];cx=x+0.5;cy=y+0.5
 for id,(_,_,box)in CASES.items():
  d=OUT/id;assert {p.name for p in d.iterdir()}=={arm+ext for arm in ARMS for ext in ('.png','.log')}
  for rec in [k for k in q['records']if k['case']==id]:
   arm=rec['arm'];assert rec['returncode']==0 and rec['pngSHA256']==H((d/(arm+'.png')).read_bytes()) and rec['logSHA256']==H((d/(arm+'.log')).read_bytes())
  a,b,a1,c=[png(d/(arm+'.png'))for arm in ARMS]
  x0,y0,x1,y1=[v*1.2 for v in box]
  broad=(cx>=x0-3)&(cx<=x1+3)&(cy>=y0-3)&(cy<=y1+3)
  inner=(cx>=x0+3)&(cx<=x1-3)&(cy>=y0+3)&(cy<=y1-3)
  # Same source-derived ceiling rectangle plus predeclared warning's existing text lane; no other exclusions.
  warning=(cx>=920*1.2)&(cx<=1320*1.2)&(cy>=922*1.2)&(cy<=957*1.2)
  da=np.max(np.abs(a-c),axis=2);db=np.max(np.abs(b-c),axis=2);dAB=np.max(np.abs(b-a),axis=2)
  ma=inner&(da>=8);mb=inner&(db>=8);na=int(ma.sum());nb=int(mb.sum());outside=int(np.count_nonzero(dAB[~(broad|warning)]))
  p95a=float(np.percentile(da[ma],95))if na else None;p95b=float(np.percentile(db[mb],95))if nb else None
  ratio=nb/na if na else None;contrast=p95b/p95a if p95a and p95b else None
  historical=None
  if id=='fos6':
   prior=P('/tmp/opening-location-panel-actual-quarter1309-preview/fos6-FP-01.png');assert H(prior.read_bytes())=='9b9613a230b3ca0651b714c9ce3cfed363f5dce9b01cc82cbf5698e79c01fec0';historical=bool(np.array_equal(a,png(prior)))
  checks={'A0A1DecodedExact':bool(np.array_equal(a,a1)),'outsideTargetZeroPixels':outside==0,'diagnosticOutsideCeilingZeroPixels':int(np.count_nonzero(da[~broad]))==0,'hatchContributionBothNonzero':na>0 and nb>0,'hatchAreaRatio':ratio is not None and 0.35<=ratio<=0.70,'hatchContrastRatio':contrast is not None and 0.85<=contrast<=1.15,'oldFos6RasterExactWhenAvailable':historical is not False}
  all_ok=all_ok and all(checks.values())
  results.append({'case':id,'sourceCeilingRectSvg':box,'maskErodedPixels':int(inner.sum()),'hatchPixelsA0':na,'hatchPixelsB':nb,'hatchAreaRatio':ratio,'hatchP95A0':p95a,'hatchP95B':p95b,'contrastP95Ratio':contrast,'outsideChangedPx':outside,'checks':checks,'humanReadabilityReviewPending':True})
 proof={'terminal':'CEILING_HATCH_REFERENCE_LOCAL_RASTER_METRICS_PASS_ONLY'if all_ok else'CEILING_HATCH_REFERENCE_LOCAL_RASTER_METRICS_HOLD','source':EXPECTED,'cases':results,'wholeQualityAdmitted':False,'humanReadabilityReviewPending':True,'ordinaryExportChanged':False,'publicActivation':False,'jisCertification':False}
 p=OUT/'independent-compare.json';assert not p.exists();p.write_text(json.dumps(proof,indent=2)+'\n');print(json.dumps(proof,indent=2));return 0 if all_ok else 2
if __name__=='__main__':
 t=argparse.ArgumentParser();t.add_argument('mode',choices=['pre','render','compare']);a=t.parse_args().mode
 if a=='pre':verify_source();print('CEILING_HATCH_REFERENCE_SOURCE_PRECHECK_EXACT')
 elif a=='render':render()
 else:sys.exit(compare())
