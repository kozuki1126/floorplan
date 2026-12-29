"""Root-only exact source + raster diagnostic. No ordinary/public/print admission."""
from pathlib import Path as P
import argparse,hashlib,io,json,math,re,subprocess,sys,time,xml.etree.ElementTree as E
import numpy as np
from PIL import Image
H=lambda b:hashlib.sha256(b).hexdigest()
SRC=P('/tmp/compact-unresolved-facade-rail-1319-source-actual')
OUT=P('/tmp/compact-unresolved-facade-rail-1319-raster-actual')
INK=P('/usr/bin/inkscape')
EXPECTED=[1319,'1cca5a2f8d038589a28388b658b9b2b663e19cabf6f8018722520cf741228bc3']
CASES={'fos6':('7b94a153ba55dd7606af6ea72fd70b10a81bdd4512b50f10a7755d942fce3aff','7b94a153ba55dd7606af6ea72fd70b10a81bdd4512b50f10a7755d942fce3aff'),'mugi':('3c536890bbe0119392a9e2751ff5190966967b6564a0b0cf46e436f7c6f855a1','307101a75dc314cd3100e70d2ec0982f249958564d96d542878837165e1b1cf0')}
ARMS={'fos6':['A0','B','A1'],'mugi':['A0','B','A1','C-diagnostic']}
# Exact source annotation geometry; stroke margin (SVG units) + raster2px only.
OLD3=(322.50666666666666,549.5416666666667,478.8266666666667,596.2916666666667,.4)
OLD6=(368.74,671.3333333333334,515.26,701.3333333333334,.6)
OLDLEADER=(445.66666666666663,605.3333333333334,445.66666666666663,671.3333333333334,3)
OLDANCHOR=(445.66666666666663,605.3333333333334,445.66666666666663,605.3333333333334,3.2)
NEW3=(348,548,406,570,.4)
NEW6=(412,576,479,598,.4)
OLD6REGION=(OLD6,OLDLEADER,OLDANCHOR)
MASKS=(OLD3,*OLD6REGION,NEW3,NEW6)
KEYS=[('id',a)for a in ['ceilings','fixtures','walls','openings','ceiling-annotations','zone-schedule','opening-tags','opening-tag-leaders','facade-design-plan']]+[('data-role',a)for a in ['scale-bar','overall-dimensions']]
def waitmem(label):
 timeline=[]
 for i in range(61):
  m=int(re.search(r'^MemAvailable:\s+(\d+) kB$',P('/proc/meminfo').read_text(),re.M)[1]);timeline.append(m)
  if m>=4194304:return m,timeline
  if i<60:time.sleep(2)
 raise RuntimeError(f'RESOURCE_HOLD {label} after120s at unchanged4194304KiB; {timeline}')
def cpu():return re.search(r'^Cpus_allowed_list:\s+(\S+)',P('/proc/self/status').read_text(),re.M)[1].split(',')[0].split('-')[0]
def checked(p,w):
 b=p.read_bytes();assert len(b)==w['bytes']and H(b)==w['sha256'],str(p);return b
def png(p):
 b=p.read_bytes();im=Image.open(io.BytesIO(b));assert im.size==(1680,1188)and im.mode in ('RGB','RGBA');a=np.asarray(im.convert('RGBA'));assert np.all(a[:,:,3]==255),str(p);return a[:,:,:3].astype(np.int16)
def obj(r,k,v):
 x=r.findall(f'.//*[@{k}="{v}"]');assert len(x)==1,(k,v,len(x));return x[0]
def sig(x):return E.tostring(x,encoding='utf8')
def receipt():
 q=json.loads((SRC/'receipt.json').read_bytes());assert q['terminal']=='COMPACT_UNRESOLVED_FACADE_REFERENCE_ACTUAL_SOURCE_PASS_ONLY'and q['source']==EXPECTED and q['negativeNoVariant']==1 and q['originalLockedFilesExact'];return q
def verify_source():
 q=receipt();assert [x['id']for x in q['cases']]==['fos6','mugi','localmart','dense34','mrs']
 for c in q['cases']:
  id=c['id'];d=SRC/'cases'/id
  files={p.name for p in d.iterdir()if p.is_file()};assert files==set(c['files'])
  raw={n:checked(d/n,w)for n,w in c['files'].items()};assert raw['A0.svg']==raw['A1.svg']and H(raw['source-original.json'])==c['sourceSHA']
  if id=='dense34':
   assert c['negativeNoVariant']and'B.svg'not in raw and raw['A0.svg'].count(b'<g data-zone-label="')==34 and b'data-facade-rail-repair="unresolved"'in raw['A0.svg'];continue
  if id!='mugi':
   assert c['noOpControl']and raw['A0.svg']==raw['B.svg']and not c['edits']
   if id=='mrs':assert b'data-facade-rail-repair="relocated"'in raw['A0.svg']and b'data-facade-rail-repair="unresolved"'not in raw['A0.svg']
   if id=='fos6':assert H(raw['A0.svg'])==CASES[id][0]and raw['A0.svg']==P('/tmp/localmart-fos6-cad-v1/B/plan.svg').read_bytes()
   continue
  assert not c['noOpControl']and len(c['edits'])==4
  assert H(raw['A0.svg'])==CASES[id][0]and H(raw['B.svg'])==CASES[id][1]and raw['A0.svg']==P('/tmp/a3-worker-raster-parity-v2-b/ordinary.svg').read_bytes()
  ch=c['chosen'];assert ch['targetCandidateCount']==22 and ch['partnerCandidateCount']==2075 and ch['partner']['box']==[348,548,406,570]and ch['target']['box']==[412,576,479,598]
  assert ch['partner']['clearance']>=2 and ch['target']['clearance']>=2
  a,b,diag=map(E.fromstring,[raw['A0.svg'],raw['B.svg'],raw['C-diagnostic.svg']])
  for k,v in KEYS:assert sig(obj(a,k,v))==sig(obj(b,k,v)),(id,k,v)
  # A/B raw inverse independently covers every source byte, including non-target
  # labels, all physical root groups, SVG pattern, opening leader and source schedule.
  oldMarks=[x.get('data-zone-label')for x in a.findall('.//*[@data-zone-label]')]
  newMarks=[x.get('data-zone-label')for x in b.findall('.//*[@data-zone-label]')]
  assert oldMarks==newMarks==['1','2','3','4','6','7']
  for n in (1,2,4,7):assert sig(obj(a,'data-zone-label',str(n)))==sig(obj(b,'data-zone-label',str(n)))
  for n,box,fs,name in [(3,NEW3,'14.75','3 売場'),(6,NEW6,'14','6 出入口')]:
   z=obj(b,'data-zone-label',str(n));assert z.get('data-label-mode')=='internal'and z.get('data-compact-zone-reference')=='true'
   rr=z.find('{http://www.w3.org/2000/svg}rect');t=z.find('{http://www.w3.org/2000/svg}text');assert t.text==name and t.get('font-size')==fs
   x,y,w,h=[float(rr.get(k))for k in ('x','y','width','height')];assert (x,y,x+w,y+h)==tuple(box[:4])
  assert b.find('.//*[@data-zone-leader="6"]')is None and a.find('.//*[@data-zone-leader="6"]').get('data-route-clear')=='false'
  assert b.get('data-drafting-profile')=='reference-only'and b.get('data-drawing-profile')=='compact-unresolved-facade-rail-reference-v1'
  rr=raw['B.svg'].decode()
  for old,new in reversed(c['edits']):assert rr.count(new)==1;rr=rr.replace(new,old)
  assert rr.encode()==raw['A0.svg']
  cc=raw['A0.svg'].decode()
  for old,_new in c['edits'][:2]:assert cc.count(old)==1;cc=cc.replace(old,'')
  assert cc.encode()==raw['C-diagnostic.svg']
  # The no-old-card diagnostic is raw exact two deletions, not a deliverable.
 return q
def render():
 verify_source();assert H(INK.read_bytes())=='a1db427b1666d73e477a841b925f2bc44185623cd178cd007f6da3ca8ab4c873'
 assert not OUT.exists();OUT.mkdir();records=[]
 def save(status,**extras):(OUT/'render-receipt.json').write_text(json.dumps({'terminal':status,'source':EXPECTED,'records':records,**extras},indent=2)+'\n')
 save('HOLD_IN_PROGRESS')
 try:
  for id in CASES:
   d=OUT/id;d.mkdir()
   for arm in ARMS[id]:
    m,timeline=waitmem(id+'-'+arm);src=SRC/'cases'/id/(arm+'.svg');dest=d/(arm+'.png');log=d/(arm+'.log');assert not dest.exists()and not log.exists()
    cmd=['taskset','-c',cpu(),str(INK),str(src),'--export-type=png','--export-width=1680','--export-height=1188','--export-filename='+str(dest)]
    with log.open('xb')as f:r=subprocess.run(cmd,stdout=f,stderr=subprocess.STDOUT)
    entry={'case':id,'arm':arm,'argv':cmd,'svgSHA256':H(src.read_bytes()),'returncode':r.returncode,'logSHA256':H(log.read_bytes()),'memoryKiB':m,'memoryWaitTimelineKiB':timeline}
    if dest.is_file():entry.update(pngSHA256=H(dest.read_bytes()),pngBytes=dest.stat().st_size)
    records.append(entry);save('HOLD_IN_PROGRESS');assert r.returncode==0 and dest.is_file(),entry;png(dest)
  assert len(records)==7
  # Temporary ID-only glyph-query SVG, never a rendered deliverable.
  b=(SRC/'cases/mugi/B.svg').read_text()
  qq=[]
  for n,name,fs,xx,yy in [(3,'3 売場','14.75',377,560),(6,'6 出入口','14',445.5,588)]:
   old=f'<text x="{xx:g}" y="{yy:g}" text-anchor="middle" dominant-baseline="central" font-size="{fs}" fill="#26332d" font-weight="bold">{name}</text>'
   new=old.replace('<text ','<text id="compact-zone-glyph-'+str(n)+'" ',1)
   assert b.count(old)==1 and new not in b;b=b.replace(old,new);qq.append((old,new))
  original=b
  for old,new in reversed(qq):assert original.count(new)==1;original=original.replace(new,old)
  assert original.encode()==(SRC/'cases/mugi/B.svg').read_bytes()
  glyph=OUT/'glyph-query-diagnostic.svg';glyph.write_text(b)
  m,timeline=waitmem('glyph-query');cmd=['taskset','-c',cpu(),str(INK),str(glyph),'--query-all'];o=OUT/'glyph-query.stdout';e=OUT/'glyph-query.stderr'
  with o.open('xb')as f,e.open('xb')as err:r=subprocess.run(cmd,stdout=f,stderr=err)
  assert r.returncode==0
  save('ACTUAL_RASTER_7_FILES_AND_GLYPH_QUERY_WRITTEN_ONLY',glyphQuery={'argv':cmd,'returncode':r.returncode,'svgSHA256':H(glyph.read_bytes()),'stdoutSHA256':H(o.read_bytes()),'stderrSHA256':H(e.read_bytes()),'memoryKiB':m,'memoryWaitTimelineKiB':timeline,'diagnosticOnly':True})
 except Exception as ex:save('HOLD_IN_PROGRESS',failure=str(ex));raise
def masks(boxes):
 yy,xx=np.ogrid[:1188,:1680];cx=xx+.5;cy=yy+.5;out=np.zeros((1188,1680),bool)
 for a,b,c,d,stroke in boxes:
  margin=stroke*1.2+2
  out|=(cx>=a*1.2-margin)&(cx<=c*1.2+margin)&(cy>=b*1.2-margin)&(cy<=d*1.2+margin)
 return out
def compare():
 src=verify_source();q=json.loads((OUT/'render-receipt.json').read_bytes());assert q['terminal']=='ACTUAL_RASTER_7_FILES_AND_GLYPH_QUERY_WRITTEN_ONLY'and q['source']==EXPECTED and len(q['records'])==7
 g=q['glyphQuery'];assert g['returncode']==0 and H((OUT/'glyph-query-diagnostic.svg').read_bytes())==g['svgSHA256']and H((OUT/'glyph-query.stdout').read_bytes())==g['stdoutSHA256']and H((OUT/'glyph-query.stderr').read_bytes())==g['stderrSHA256']
 glyphrows={}
 for l in (OUT/'glyph-query.stdout').read_text().splitlines():
  a=l.split(',')
  if a[0]in ('compact-zone-glyph-3','compact-zone-glyph-6'):assert len(a)==5 and a[0]not in glyphrows;glyphrows[a[0]]=list(map(float,a[1:]))
 assert set(glyphrows)=={'compact-zone-glyph-3','compact-zone-glyph-6'}
 # Inkscape query-all uses CSS px at96dpi. SVG1400 units spans420mm.
 factor=420*96/25.4/1400;glyphChecks=[]
 for n,card in [(3,NEW3),(6,NEW6)]:
  x,y,w,h=[v/factor for v in glyphrows['compact-zone-glyph-'+str(n)]];a,b,c,d,_=card
  margins=[x-a,y-b,c-(x+w),d-(y+h)];glyphChecks.append({'zone':n,'glyphBoundsSvg':[x,y,x+w,y+h],'cardBoundsSvg':card[:4],'marginsSvg':margins,'allMarginsAtLeast1_5Svg':min(margins)>=1.5})
 results=[];all_ok=all(x['allMarginsAtLeast1_5Svg']for x in glyphChecks);mask=masks(MASKS);old6mask=masks(OLD6REGION);newmask=masks((NEW3,NEW6))
 for c in src['cases']:
  id=c['id'];
  if id not in CASES:continue
  d=OUT/id
  for rec in [z for z in q['records']if z['case']==id]:
   arm=rec['arm'];assert rec['returncode']==0 and rec['pngSHA256']==H((d/(arm+'.png')).read_bytes()) and rec['logSHA256']==H((d/(arm+'.log')).read_bytes())
  a,b,a1=[png(d/(arm+'.png'))for arm in ('A0','B','A1')]
  checks={'A0A1DecodedExact':bool(np.array_equal(a,a1))}
  if id=='mugi':
   prior=P('/tmp/ceiling-hatch-reference-1315-raster-actual-resume-v2/mugi/A0.png');assert H(prior.read_bytes())=='167958d917a94d8f22e5d5d221a1b3cee7d9642cbce4ac088377d8c86043e8d0';checks['A0PriorFullHatchDecodedExact']=bool(np.array_equal(a,png(prior)))
  if id=='fos6':checks['FOS6NoOpWholeRasterExact']=bool(np.array_equal(a,b));res={'case':id,'checks':checks}
  else:
   cc=png(d/'C-diagnostic.png');ab=np.max(np.abs(a-b),axis=2);ac=np.max(np.abs(a-cc),axis=2);bc=np.max(np.abs(b-cc),axis=2)
   outside=int(np.count_nonzero(ab[~mask]));oldRestored=int(np.count_nonzero(bc[old6mask]));oldBefore=int(np.count_nonzero(ac[old6mask]));newSignal=int(np.count_nonzero(bc[newmask]))
   assert not np.any(old6mask&newmask)
   checks.update(outsideSourceAnnotationUnionExact=outside==0,oldFacadeRailRegionMatchesNoOldCardControl=oldRestored==0,oldCardPreviouslyVisible=oldBefore>0,newSourceInternalCardsVisible=newSignal>0)
   res={'case':id,'outsideChangedPixels':outside,'oldFacadeRailBeforeChangedPixels':oldBefore,'restoredOldRailVsControlChangedPixels':oldRestored,'newCardVisiblePixels':newSignal,'maskPixels':int(mask.sum()),'checks':checks}
  all_ok=all_ok and all(checks.values());results.append(res)
 proof={'terminal':'COMPACT_UNRESOLVED_FACADE_REFERENCE_LOCAL_RASTER_METRICS_PASS_ONLY'if all_ok else'COMPACT_UNRESOLVED_FACADE_REFERENCE_LOCAL_RASTER_METRICS_HOLD','source':EXPECTED,'cases':results,'glyphs':glyphChecks,'humanReadabilityReviewPending':True,'wholeQualityAdmitted':False,'openingLeadersUnchangedSeparateIssue':True,'ordinaryExportChanged':False,'publicActivation':False,'jisCertification':False}
 f=OUT/'independent-compare.json';assert not f.exists();f.write_text(json.dumps(proof,indent=2)+'\n');print(json.dumps(proof,indent=2));return 0 if all_ok else 2
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('mode',choices=['pre','render','compare']);a=p.parse_args().mode
 if a=='pre':verify_source();print('COMPACT_UNRESOLVED_FACADE_REFERENCE_SOURCE_PRECHECK_EXACT')
 elif a=='render':render()
 else:sys.exit(compare())
