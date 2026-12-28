"""Root-only MUGI six opening paired source reference raster/glyph proof."""
from pathlib import Path as P
import argparse,hashlib,io,json,math,re,subprocess,sys,time,xml.etree.ElementTree as E
import numpy as np
from PIL import Image
H=lambda b:hashlib.sha256(b).hexdigest()
SRC=P('/tmp/mugi-six-opening-reference-1315-v2-source-actual')
OUT=P('/tmp/mugi-six-opening-reference-1315-v5-raster-actual')
INK=P('/usr/bin/inkscape')
EXPECTED=[1315,'4db4fc170a257549aae7d72bcd4e991b00876510010f1fd5fe8c70450b758e83']
MARKS=['D01','W01','W02','D02','W03','P01']
ARMS=['A0','B-primary','A1','C-diagnostic','B-detail']
CROSS=(248,759,640,792,.5)
KEYS=[('id',a)for a in ['ceilings','fixtures','walls','openings','ceiling-annotations','zone-schedule','facade-design-plan']]+[('data-role',a)for a in ['scale-bar','overall-dimensions','street-label']]
DETAIL_KEYS=[('id','walls'),('id','openings'),('data-role','footprint-floor'),('data-role','overall-dimensions'),('data-role','frontage-dimension-knockout'),('data-role','frontage-dimension'),('data-role','depth-dimension'),('data-role','scale-bar')]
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
def attrnum(e,k):return float(e.get(k))
def nums(s):return list(map(float,re.findall(r'-?\d+(?:\.\d+)?',s)))
def receipt():
 q=json.loads((SRC/'receipt.json').read_bytes());assert q['terminal']=='MUGI_SIX_OPENING_REFERENCE_ACTUAL_SOURCE_PAIR_PASS_ONLY'and q['source']==EXPECTED and q['negativeNoArtifact']==7 and q['primaryInverseExact']and q['repeatPairExact']and q['legacyFiveZipUnchanged']and q['ordinaryFosAndMugiExact']and q['referencePairComplete']and not q['wholeDrawingSetComplete'];return q
def verify_source():
 q=receipt();identity=P('/tmp/mugi-six-opening-reference-1315-v2-identity-readback');ib=(identity/'receipt.json').read_bytes();assert H(ib)==q['identityReadbackReceiptSHA256'];ir=json.loads(ib);assert ir['terminal']=='FULL_AND_HISTORICAL_SCENE_CANONICAL_EXACT_READBACK'and ir['fullExactRawCanonical']and ir['sceneExactHistoricalBytes']and not ir['pairOutputExists']
 assert (identity/'raw-full-canonical.json').read_bytes()==(identity/'current-parser-full-canonical.json').read_bytes()and H((identity/'current-parser-full-canonical.json').read_bytes())=='015ca5c9c0a66392d9f4975bf34781d82a980b41515d1bd6880ddd4d2d62be5e'
 assert (identity/'current-parser-historical-scene-canonical.json').read_bytes()==P('/tmp/mugi-current1255-cad-w5-1303-native/canonical.json').read_bytes()and H((identity/'current-parser-historical-scene-canonical.json').read_bytes())=='2bb505687985b92e123b47481fb919fc1ac0b2ba77073f4950d8b53451a515a7'
 raw={arm:checked(SRC/'pair'/(arm+'.svg'),q['files'][arm+'.svg'])for arm in ARMS};mm=checked(SRC/'pair/reference-manifest.json',q['files']['reference-manifest.json']);m=json.loads(mm)
 a,b,a1,c,d=map(E.fromstring,[raw[k]for k in ARMS])
 assert H(raw['A0'])=='c70807d89e3b3dfbcf543d3942457c2611a9f65382d5a0cd546587ae052a6a50'and H(raw['B-primary'])=='6ffaada10ccefe5ed38f03467a854280561148de722aebaccc05ca2547fc5dea'and raw['A1']==raw['A0']==P('/tmp/mugi-compact-zone-reference-1315-source-actual/cases/mugi/B.svg').read_bytes()
 assert m['source']['documentSHA256']=='015ca5c9c0a66392d9f4975bf34781d82a980b41515d1bd6880ddd4d2d62be5e'and m['source']['historicalSceneSHA256']=='2bb505687985b92e123b47481fb919fc1ac0b2ba77073f4950d8b53451a515a7'and m['referencePairComplete']and not m['wholeDrawingSetComplete']and [z['name']for z in m['files']]==['FP-01.svg','FP-01-O01.svg']
 assert m['files'][0]['sha256']==H(raw['B-primary'])and m['files'][1]['sha256']==H(raw['B-detail'])
 # Prior V2 failed only on the XML serializer's sibling tail, not drawing content.
 assert H(P('/tmp/mugi-six-opening-reference-1315-v2-raster.log').read_bytes())=='f3cf4da458c0d6d764879fc5eb52e3f5d639db7d00bdf7ee7c0c001eb6464e43'
 assert H(P('/tmp/mugi-six-opening-reference-1315-v2-raster.json').read_bytes())=='aaf20679a38b9f395521ad406dec29217e5e39097de8e4b436653806636cc74c'
 assert H(P('/tmp/mugi-six-opening-reference-1315-v3-pre-hold.log').read_bytes())=="a233c658e81e346800208b59d4b704a96d41b7b8b281e7175ab3a4de712ba0d4"
 assert H(P('/tmp/mugi-six-opening-reference-1315-v4-pre-hold.log').read_bytes())=='4df13e0b22b1d625b99ca885bf6f58f54ed0f7e06e30d7f1290c773c56dc693f'
 for k,v in KEYS:
  aa,bb,cc=[obj(root,k,v)for root in (a,b,c)]
  assert sig(aa)==sig(bb),(k,v,'A/B exact')
  if (k,v)==('id','ceiling-annotations'):
   assert aa in list(a) and bb in list(b) and cc in list(c)
   assert all('{http://www.w3.org/XML/1998/namespace}space'not in el.attrib for el in (a,b,c,aa,bb,cc))
   i=list(a).index(aa);j=list(c).index(cc)
   assert [z.get('id')for z in list(a)[i+1:i+3]]==['opening-tag-leaders','opening-tags']
   assert sig(list(a)[i+3])==sig(list(c)[j+1])
   assert aa.tail==bb.tail=='\n'and cc.tail=='\n\n\n'
   assert H(sig(aa))=='ab33ac4cd9c0e8c9ca188955123d0df943aed65e5086ea062047a3ce233049d8'and H(sig(cc))=='759ed55ba2e25cf88fd2079bada177c6d9e9a1b2e442c24aaa641b2f068671f2'
   assert sig(aa)[:-1]==sig(cc)[:-3] # Only the two removed adjacent sibling separators, exact raw C inverse independently checked below.
  else:assert sig(aa)==sig(cc),(k,v,'A/C exact')
 for k,v in DETAIL_KEYS:assert sig(obj(a,k,v))==sig(obj(d,k,v)),(k,v)
 for n in (1,2,3,4,6,7):assert sig(obj(a,'data-zone-label',str(n)))==sig(obj(b,'data-zone-label',str(n)))
 assert all(x.find('.//*[@id="opening-tags"]')is None and x.find('.//*[@id="opening-tag-leaders"]')is None for x in (b,c,d))
 assert d.find('.//*[@id="fixtures"]')is None and d.find('.//*[@id="ceilings"]')is None and d.get('data-drawing-number')=='FP-01-O01'and d.get('data-scale-denominator')=='100'
 assert b.get('data-reference-detail-number')=='FP-01-O01'and b.get('data-drafting-profile')=='reference-only'and d.get('data-drafting-profile')=='reference-only'
 tags=obj(a,'id','opening-tags');leaders=obj(a,'id','opening-tag-leaders')
 assert [x.get('data-opening-tag')for x in tags]==MARKS and [x.get('data-opening-tag-leader')for x in leaders if x.get('data-role')=='opening-tag-leader']==MARKS
 rr=raw['B-primary'].decode()
 for old,new in reversed(m['primaryEdits']):assert rr.count(new)==1;rr=rr.replace(new,old)
 assert rr.encode()==raw['A0'];cc=raw['A0'].decode()
 for old,_ in m['primaryEdits'][:2]:assert cc.count(old)==1;cc=cc.replace(old,'')
 assert cc.encode()==raw['C-diagnostic']
 assert [z['mark']for z in m['rows']]==MARKS and math.isclose(sum(z['leaderLength']for z in m['rows']),129.5)
 assert [z['normalizedLeafCount']for z in m['rows']]==[2,0,0,2,0,0] and [z['authoredLeafCount']for z in m['rows']]==[2,1,1,2,1,1]
 marks=d.findall('.//*[@data-role="detail-opening-mark"]');newleaders=d.findall('.//*[@data-role="detail-opening-leader"]');panel=d.findall('.//*[@data-opening-detail-row]')
 assert [e.get('data-mark')for e in marks]==[e.get('data-mark')for e in newleaders]==[e.get('data-opening-detail-row')for e in panel]==MARKS
 for i,z in enumerate(m['rows']):
  gap=obj(obj(d,'data-opening-mark',z['mark']),'data-role','opening-gap');a0=[attrnum(gap,'x1'),attrnum(gap,'y1')];b0=[attrnum(gap,'x2'),attrnum(gap,'y2')]
  anchor=[(x+y)/2 for x,y in zip(a0,b0)];assert np.allclose(anchor,z['anchor'],atol=1e-9,rtol=0)
  values=nums(newleaders[i].get('d'));assert np.allclose(values,z['anchor']+z['end'],atol=1e-9,rtol=0)
  rect=marks[i].find('{http://www.w3.org/2000/svg}rect');x,y,w,h=[attrnum(rect,k)for k in ('x','y','width','height')];assert np.allclose([x,y,x+w,y+h],z['card'],atol=1e-9,rtol=0)and (w,h)==(48,25)
  for field,attr in [('width','width'),('height','height'),('offset','wall-start-to-center'),('sill','sill')]:assert panel[i].get('data-source-'+attr+'-mm')==z['values'][field]
  assert panel[i].get('data-opening-id')==z['openingId']and panel[i].get('data-host-wall-id')==z['hostWallId']
  assert z['otherGeometryClearance']>=4 and z['targetAfter6Clearance']>=2 and z['cardPhysicalClearance']>=4
 return q,m,a,b,c,d
def glyph_instrument(s,which):
 edits=[];expected=[]
 def add(block,ids):
  texts=list(re.finditer(r'<text(?:\s[^>]*|)>',block));assert len(texts)==len(ids)
  for match,id in reversed(list(zip(texts,ids))):
   old=match[0];new=old.replace('<text','<text id="'+id+'"',1);block=block[:match.start()]+new+block[match.end():]
  expected.extend(ids);return block
 if which=='primary':
  matches=list(re.finditer(r'<g data-role="mugi-six-opening-detail-cross-reference">.*?</g>',s,re.S));assert len(matches)==1
  a=matches[0][0];edits.append((a,add(a,['qa-crossref'])))
 else:
  for mark in MARKS:
   x=list(re.finditer(r'<g data-role="detail-opening-mark" data-mark="'+mark+r'"[^>]*>.*?</g>',s,re.S));assert len(x)==1
   a=x[0][0];edits.append((a,add(a,['qa-mark-'+mark])))
   y=list(re.finditer(r'<g data-opening-detail-row="'+mark+r'"[^>]*>.*?</g>',s,re.S));assert len(y)==1
   a=y[0][0];edits.append((a,add(a,['qa-row-'+mark+'-'+str(i)for i in range(5)])))
 out=s
 for a,b in edits:assert out.count(a)==1;out=out.replace(a,b)
 inverse=out
 for a,b in edits[::-1]:assert inverse.count(b)==1;inverse=inverse.replace(b,a)
 assert inverse==s;return out,expected
def render():
 verify_source();assert H(INK.read_bytes())=='a1db427b1666d73e477a841b925f2bc44185623cd178cd007f6da3ca8ab4c873'
 assert not OUT.exists();OUT.mkdir();records=[];glyphs=[]
 def save(status,**extras):(OUT/'render-receipt.json').write_text(json.dumps({'terminal':status,'source':EXPECTED,'records':records,'glyphQueries':glyphs,**extras},indent=2)+'\n')
 save('HOLD_IN_PROGRESS')
 try:
  for arm in ARMS:
   m,timeline=waitmem(arm);src=SRC/'pair'/(arm+'.svg');dest=OUT/(arm+'.png');log=OUT/(arm+'.log')
   cmd=['taskset','-c',cpu(),str(INK),str(src),'--export-type=png','--export-width=1680','--export-height=1188','--export-filename='+str(dest)]
   with log.open('xb')as f:r=subprocess.run(cmd,stdout=f,stderr=subprocess.STDOUT)
   row={'arm':arm,'argv':cmd,'svgSHA256':H(src.read_bytes()),'returncode':r.returncode,'logSHA256':H(log.read_bytes()),'memoryKiB':m,'memoryWaitTimelineKiB':timeline}
   if dest.is_file():row.update(pngSHA256=H(dest.read_bytes()),pngBytes=dest.stat().st_size)
   records.append(row);save('HOLD_IN_PROGRESS');assert r.returncode==0 and dest.is_file(),row;png(dest)
  for kind in ('primary','detail'):
   src=SRC/'pair'/('B-'+kind+'.svg');s=src.read_text();diag,ids=glyph_instrument(s,kind);p=OUT/('glyph-'+kind+'-diagnostic.svg');p.write_text(diag)
   m,timeline=waitmem('glyph-'+kind);cmd=['taskset','-c',cpu(),str(INK),str(p),'--query-all'];o=OUT/('glyph-'+kind+'.stdout');e=OUT/('glyph-'+kind+'.stderr')
   with o.open('xb')as f,e.open('xb')as err:r=subprocess.run(cmd,stdout=f,stderr=err)
   glyphs.append({'kind':kind,'argv':cmd,'returncode':r.returncode,'expectedIds':ids,'svgSHA256':H(p.read_bytes()),'stdoutSHA256':H(o.read_bytes()),'stderrSHA256':H(e.read_bytes()),'memoryKiB':m,'memoryWaitTimelineKiB':timeline,'diagnosticOnly':True});save('HOLD_IN_PROGRESS');assert r.returncode==0
  save('ACTUAL_RASTER_FIVE_AND_GLYPH_TWO_WRITTEN_ONLY')
 except Exception as ex:save('HOLD_IN_PROGRESS',failure=str(ex));raise
def coords():
 yy,xx=np.ogrid[:1188,:1680];return xx+.5,yy+.5
def rectmask(box,cx,cy):
 x0,y0,x1,y1,stroke=box;d=stroke*1.2+2
 return (cx>=x0*1.2-d)&(cx<=x1*1.2+d)&(cy>=y0*1.2-d)&(cy<=y1*1.2+d)
def segmask(a,b,cx,cy,stroke=2.5):
 x,y=[v*1.2 for v in a];u,v=[t*1.2 for t in b];dx=u-x;dy=v-y;den=dx*dx+dy*dy;assert den>0
 t=np.clip(((cx-x)*dx+(cy-y)*dy)/den,0,1)
 return (cx-x-t*dx)**2+(cy-y-t*dy)**2<=(stroke*1.2+2)**2
def widthtext(s,fs):
 def w(c):
  if c in ' \t':return .34
  if c=='\u3000':return 1
  if re.fullmatch('[A-Z0-9]',c):return .64
  if re.fullmatch('[a-z]',c):return .56
  if c in ".,:;!?'\u0022`|/\\()[]{}+-=":return .38
  if ord(c)<127:return .68
  return 1
 return sum(w(c)*fs for c in s)
def textrect(e):
 fs=float(e.get('font-size'));x=float(e.get('x'));y=float(e.get('y'));w=widthtext(e.text or '',fs);assert e.get('text-anchor')=='middle'
 return (x-w/2-2,y-fs-2,x+w/2+2,y+fs/2+2,0)
def intersection(a,b):return max(0,min(a[2],b[2])-max(a[0],b[0]))*max(0,min(a[3],b[3])-max(a[1],b[1]))
def compare():
 q,m,a0,primary,diag,detail=verify_source();rr=json.loads((OUT/'render-receipt.json').read_bytes());assert rr['terminal']=='ACTUAL_RASTER_FIVE_AND_GLYPH_TWO_WRITTEN_ONLY'and rr['source']==EXPECTED and len(rr['records'])==5 and len(rr['glyphQueries'])==2
 for z in rr['records']:
  arm=z['arm'];assert z['returncode']==0 and H((OUT/(arm+'.png')).read_bytes())==z['pngSHA256']and H((OUT/(arm+'.log')).read_bytes())==z['logSHA256']
 a,b,a1,c,de=[png(OUT/(arm+'.png'))for arm in ARMS];prior=P('/tmp/mugi-compact-zone-reference-1315-raster-actual/mugi/B.png');assert H(prior.read_bytes())=='75c554dbbb3b75495e1909b72d28b89d0d9e8b53da79160c671a06c579eca797'
 cx,cy=coords();olds=np.zeros((1188,1680),bool);oldLines=np.zeros_like(olds)
 oldtags=obj(a0,'id','opening-tags')
 for e in oldtags:
  t=re.fullmatch(r'translate\(([-.\d]+) ([-.\d]+)\) rotate\(0\)',e.get('transform'));assert t;x,y=map(float,t.groups())
  r=e.find('{http://www.w3.org/2000/svg}rect');assert r.get('x')=='-24'and r.get('y')=='-12.5'and r.get('width')=='48'and r.get('height')=='25'
  olds|=rectmask((x-24,y-12.5,x+24,y+12.5,.5),cx,cy)
 for e in obj(a0,'id','opening-tag-leaders'):
  if e.get('data-role')=='opening-tag-leader':
   k=nums(e.get('d'));assert len(k)==4;oldLines|=segmask(k[:2],k[2:],cx,cy)
 olds|=oldLines;cross=rectmask(CROSS,cx,cy);mask=olds|cross
 fac=obj(a0,'id','facade-design-plan')
 facadeTexts=[x for x in fac if x.tag.endswith('text')and x.get('data-role')in ('facade-design-label','facade-material-signage-schedule')]+[obj(a0,'data-role','street-label')]
 assert len(facadeTexts)==3
 rail=np.zeros_like(olds)
 for e in facadeTexts:rail|=rectmask(textrect(e),cx,cy)
 ab=np.max(np.abs(a-b),axis=2)>0;ac=np.max(np.abs(a-c),axis=2)>0;bc=np.max(np.abs(b-c),axis=2)>0
 outside=int(np.count_nonzero(ab&~mask));outsideCross=int(np.count_nonzero(bc&~cross));oldBefore=int(np.count_nonzero(ac&oldLines&rail));oldAfter=int(np.count_nonzero(bc&oldLines&rail))
 checks={'A0PriorCompactBDecodedExact':bool(np.array_equal(a,png(prior))),'A0A1DecodedExact':bool(np.array_equal(a,a1)),'primaryOutsideAnnotationUnionExact':outside==0,'BComparedWithNoOldTagControlOnlyCrossrefChanges':outsideCross==0,'oldFacadeLeaderObstructionNonzero':oldBefore>0,'oldFacadeLeaderObstructionRestored':oldAfter==0,'crossrefVisible':int(np.count_nonzero(bc&cross))>0}
 glyphRows={}
 # Inkscape query-all uses CSS px, 420mm*96/25.4 across 1400 SVG units.
 factor=420*96/25.4/1400
 for z in rr['glyphQueries']:
  kind=z['kind'];assert z['returncode']==0
  for ext,key in [('diagnostic.svg','svgSHA256'),('stdout','stdoutSHA256'),('stderr','stderrSHA256')]:assert H((OUT/('glyph-'+kind+'-'+ext if ext=='diagnostic.svg'else 'glyph-'+kind+'.'+ext)).read_bytes())==z[key]
  ids=set(z['expectedIds']);found={}
  for l in (OUT/('glyph-'+kind+'.stdout')).read_text().splitlines():
   x=l.split(',')
   if x[0]in ids:assert len(x)==5 and x[0]not in found;xx,yy,w,h=[float(v)/factor for v in x[1:]];found[x[0]]=[xx,yy,xx+w,yy+h]
  assert set(found)==ids;glyphRows.update(found)
 def margins(box,outer):return[box[0]-outer[0],box[1]-outer[1],outer[2]-box[2],outer[3]-box[3]]
 gc=margins(glyphRows['qa-crossref'],CROSS[:4]);checks['primaryCrossrefGlyphFits']=min(gc)>=1.5
 cardMetrics=[];rowMetrics=[];allRowBoxes=[]
 for i,r in enumerate(m['rows']):
  mark=r['mark'];g=glyphRows['qa-mark-'+mark];mg=margins(g,r['card']);cardMetrics.append({'mark':mark,'glyph':g,'card':r['card'],'margins':mg,'pass':min(mg)>=1.5})
  y=145+i*96;rowbox=[868,y,1316,y+88];boxes=[glyphRows['qa-row-'+mark+'-'+str(j)]for j in range(5)];allRowBoxes.extend(boxes)
  rm=[margins(z,rowbox)for z in boxes];badge=margins(boxes[0],[880,y+7,924,y+31]);rpass=all(min(v)>=1.5 for v in rm)and min(badge)>=1.5 and all(intersection(a,b)==0 for i,a in enumerate(boxes)for b in boxes[i+1:])
  rowMetrics.append({'mark':mark,'rowBounds':rowbox,'margins':rm,'badgeMargins':badge,'pairwiseNoOverlapWithin':rpass,'pass':rpass})
 checks['allSixMarkGlyphsFit']=all(x['pass']for x in cardMetrics);checks['allSixRowGlyphsFitAndNoOverlap']=all(x['pass']for x in rowMetrics)and all(intersection(a,b)==0 for i,a in enumerate(allRowBoxes)for b in allRowBoxes[i+1:])
 checks['detailImageNonempty']=bool(np.ptp(de)>0)
 ok=all(checks.values());proof={'terminal':'MUGI_SIX_OPENING_REFERENCE_LOCAL_RASTER_AND_GLYPH_PASS_ONLY'if ok else'MUGI_SIX_OPENING_REFERENCE_LOCAL_RASTER_AND_GLYPH_HOLD','source':EXPECTED,'checks':checks,'primary':{'outsideChangedPixels':outside,'BvsCOutsideCrossrefChanged':outsideCross,'oldFacadeLeaderChangedPixels':oldBefore,'restoredFacadeLeaderChangedPixels':oldAfter,'newCrossrefChangedPixels':int(np.count_nonzero(bc&cross)),'sourceAnnotationUnionMaskPixels':int(mask.sum()),'crossrefGlyphMargins':gc},'detail':{'markGlyphs':cardMetrics,'sixRowGlyphs':rowMetrics,'sourceGeometryGroupsExact':8},'humanReadabilityReviewPending':True,'wholeQualityAdmitted':False,'ordinaryExportChanged':False,'publicActivation':False,'jisCertification':False}
 p=OUT/'independent-compare.json';assert not p.exists();p.write_text(json.dumps(proof,indent=2)+'\n');print(json.dumps(proof,indent=2));return 0 if ok else 2
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('mode',choices=['pre','render','compare']);a=p.parse_args().mode
 if a=='pre':verify_source();print('MUGI_SIX_OPENING_REFERENCE_SOURCE_PRECHECK_EXACT')
 elif a=='render':render()
 else:sys.exit(compare())
