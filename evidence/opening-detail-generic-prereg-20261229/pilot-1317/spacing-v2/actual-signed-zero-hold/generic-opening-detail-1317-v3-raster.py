"""Root-only independent source/XML, raster and glyph diagnostic for 1317 standalone reference."""
from pathlib import Path as P
import argparse,hashlib,io,json,math,re,subprocess,sys,time,xml.etree.ElementTree as E
import numpy as np
from PIL import Image
SRC=P('/tmp/generic-opening-detail-1317-v3-source-actual');IDENT=P('/tmp/generic-opening-detail-1317-v3-identity-actual');OUT=P('/tmp/generic-opening-detail-1317-v3-raster-actual')
INK=P('/usr/bin/inkscape');EXPECTED=[1317,'6ebd063197bf6faedeb4486d15b3860bcbf26472dad92441e0d9bdb2b6955d86']
CASES={'atelier':(4,'464a7b04ab0bf52c01ceee51754f0df447aa7769435de5c328759fb6e8ab4dc0','e6ef6fea421e53931b98c337ebdab44b599c2ebeaacd1074ecf62f44a02e6bbc',94),'mugi':(6,'86671fdaf5554d081d5b67d19bb2076a744294341c46115627da7ff663749850','015ca5c9c0a66392d9f4975bf34781d82a980b41515d1bd6880ddd4d2d62be5e',129.5)}
H=lambda b:hashlib.sha256(b).hexdigest()
NS='{http://www.w3.org/2000/svg}'
def pin(p,w):
 b=p.read_bytes();assert len(b)==w['bytes']and H(b)==w['sha256'],str(p);return b
def near(a,b):return np.allclose(a,b,atol=1e-9,rtol=0)
def one(n,key,val):
 xs=[x for x in n.iter()if x.get(key)==val];assert len(xs)==1,(key,val,len(xs));return xs[0]
def box(points,pad=0):
 a=np.array(points);return [float(a[:,0].min()-pad),float(a[:,1].min()-pad),float(a[:,0].max()+pad),float(a[:,1].max()+pad)]
def dist(a,b):return math.hypot(max(a[0]-b[2],b[0]-a[2],0),max(a[1]-b[3],b[1]-a[3],0))
def attrs(n,ks):return [float(n.get(k))for k in ks]
def nums(s):return [float(x)for x in re.findall(r'-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?',s)]
def verify():
 q=json.loads((SRC/'receipt.json').read_bytes());assert q['terminal']=='GENERIC_OPENING_REFERENCE_TWO_CASE_SOURCE_PASS_ONLY'and q['source']==EXPECTED and q['negativeNoArtifact']==6 and q['oldSealedZIPBytesUnchanged']and q['ordinaryBeforeAfterExact']and not q['primaryPlanRendered']and not q['drawingSetComplete']
 assert q['priorV1ExactInverseExceptRowLayout']and q['oldOrdinaryBytesExact']and q['priorV1ReceiptSHA']=='c809c78e7c0860619f762c02c8034eb0c3985331b55cd1f896fe51132023c101'and q['priorV1GlyphHoldSHA']=='88cb0466d0d31aca0afeb0d4fd0e21a8e3d354a40d040ae1e020a6d2bb43cbd6'
 assert q['priorV2SignedZeroHoldSHA']=='5ecf3aafdea26d0f67affae0c4e223c97f637c8e4d08b6f00de2d37713eedac7'and H(P('/tmp/generic-opening-detail-1317-v2-actual.log').read_bytes())==q['priorV2SignedZeroHoldSHA']
 oldRoot=P('/tmp/generic-opening-detail-1317-source-actual');oldReceipt=(oldRoot/'receipt.json').read_bytes();assert H(oldReceipt)==q['priorV1ReceiptSHA']
 assert H(P('/tmp/generic-opening-detail-1317-raster-actual/independent-compare.json').read_bytes())==q['priorV1GlyphHoldSHA']
 oldCases={x['id']:x for x in json.loads(oldReceipt)['cases']}
 out={}
 for w in q['cases']:
  k=w['id'];count,nativeSHA,canonicalSHA,maxLeader=CASES[k];base=SRC/'cases'/k
  assert set(w['files'])=={p.relative_to(base).as_posix()for p in base.rglob('*')if p.is_file()}
  for n,s in w['files'].items():pin(base/n,s)
  raw=(base/'input.floorplan.json').read_bytes();assert H(raw)==nativeSHA==w['nativeSHA'];d=json.loads(raw)
  ir=(IDENT/k/'receipt.json').read_bytes();assert H(ir)==w['identityReceiptSHA'];i=json.loads(ir);assert i['terminal']=='FULL_NATIVE_CANONICAL_EXACT'and i['actualRawFull']==i['actualParsedFull']==canonicalSHA and i['rawOptionalDirectionAbsent']and i['parsedOptionalDirectionUndefined']
  assert (IDENT/k/'raw-full-canonical.json').read_bytes()==(IDENT/k/'parsed-full-canonical.json').read_bytes()and H((IDENT/k/'raw-full-canonical.json').read_bytes())==canonicalSHA
  for name in w['files']:
   if name.startswith('ordinary-A0/'):assert (base/name).read_bytes()==(base/name.replace('ordinary-A0/','ordinary-A1/')).read_bytes()
  s=(base/'reference.svg').read_bytes();m=json.loads((base/'reference-manifest.json').read_bytes());assert m['svgSHA256']==H(s)and m['bytes']==len(s)and m['source']['documentSHA256']==canonicalSHA and m['source']['projectId']==d['project']['id']and not m['primaryPlanRendered']and not m['physicalAdmission']and not m['jisCertification']
  old=oldCases[k];oldDir=oldRoot/'cases'/k;oldSvg=pin(oldDir/'reference.svg',old['files']['reference.svg']);oldManifest=json.loads(pin(oldDir/'reference-manifest.json',old['files']['reference-manifest.json']))
  layout=m['rowLayout'];expectedLayout={'revision':'header-separated-v2','rowTop':145,'pitch':140 if k=='atelier'else 104,'height':124 if k=='atelier'else 100,'bodyStep':18 if k=='atelier'else 16,'firstBodyBaseline':46};assert layout==expectedLayout and layout['rowTop']+(count-1)*layout['pitch']+layout['height']<=776
  assert {a:b for a,b in m.items()if a not in ('rowLayout','svgSHA256','bytes')}=={a:b for a,b in oldManifest.items()if a not in ('svgSHA256','bytes')}
  def span(raw,start,end,include=False):
   assert raw.count(start)==1;at=raw.index(start);z=raw.index(end,at);return raw[at:z+(len(end)if include else 0)]
  meta=lambda raw:span(raw,b'<metadata data-role="generic-opening-reference-contract">',b'</metadata>',True)
  panelSpan=lambda raw:span(raw,b'<g id="opening-detail-schedule">',b'<g data-role="scale-bar">')
  assert s.replace(meta(s),meta(oldSvg),1).replace(panelSpan(s),panelSpan(oldSvg),1)==oldSvg
  for name in w['files']:
   if name.startswith('ordinary-A0/'):assert (base/name).read_bytes()==pin(oldDir/name,old['files'][name])
  r=E.fromstring(s);assert r.get('width')=='420mm'and r.get('height')=='297mm'and r.get('viewBox')=='0 0 1400 990'and r.get('data-drafting-profile')=='reference-only'and r.get('data-scale-denominator')=='100'
  inline=json.loads(one(r,'data-role','generic-opening-reference-contract').text);assert inline=={a:b for a,b in m.items()if a not in ('svgSHA256','bytes')}
  expectedSignedZero=['rows.'+str(i)+'.normal.0'for i in ([0,1,2,3]if k=='atelier'else[0,1,2,4,5])];assert w['signedZeroPaths']==expectedSignedZero
  rows=m['rows'];placements=m['placements'];assert len(rows)==len(placements)==len(d['openings'])==count;assert [x['mark']for x in rows]==w['marks']==[x['mark']for x in placements];assert sum(x['leaderLength']for x in placements)<=maxLeader
  assert near(m['svgUnitsPerMetre'],1000/100*1400/420);scale=m['svgUnitsPerMetre'];origin=np.array(m['origin'])
  def proj(p):return list(origin+np.array(p)*scale)
  walls={x['id']:x for x in d['walls']};expectedWalls=[]
  for wall in d['walls']:
   a=np.array([wall['start']['x'],wall['start']['y']]);z=np.array([wall['end']['x'],wall['end']['y']]);length=np.linalg.norm(z-a);t=(z-a)/length;n=np.array([-t[1],t[0]]);prev=0
   cuts=sorted((o['offset']-o['width']/2,o['offset']+o['width']/2)for o in d['openings']if o['hostWallId']==wall['id'])
   for start,end in cuts+[(length,length)]:
    assert start>=prev and end<=length+1e-9
    if start-prev>.0001:
     expectedWalls.append((wall['id'],[proj(a+t*u+n*v*wall['thickness']/2)for u,v in [(prev,-1),(start,-1),(start,1),(prev,1)]]))
    prev=end
  g=one(r,'id','nominal-wall-opening-geometry');prims=m['geometry'];assert len(g)==len(prims)
  for element,prim in zip(g,prims):
   assert element.get('data-owner')==prim['owner']and element.get('data-role')==prim['role']and float(element.get('stroke-width'))==prim['stroke']
   pts=nums(element.get('points'))
   assert near(np.array(pts).reshape(-1,2),prim['points'])
   assert element.tag==NS+('polygon'if prim['closed']else'polyline')
  actualWalls=[p for p in prims if p['role']=='nominal-wall-solid'];assert len(actualWalls)==len(expectedWalls)
  for actual,(owner,pts)in zip(actualWalls,expectedWalls):assert actual['owner']==owner and near(actual['points'],pts)
  blocks=[(p['owner'],box(p['points'],p['stroke']/2))for p in prims]
  markGroup=one(r,'id','opening-detail-marks');assert len(markGroup)==count
  table=one(r,'id','opening-detail-schedule');panels=[x for x in table if 'data-opening-detail-row'in x.attrib];assert len(panels)==count
  for j,(row,o,p,marker,panel)in enumerate(zip(rows,d['openings'],placements,markGroup,panels)):
   wall=walls[o['hostWallId']];a=np.array([wall['start']['x'],wall['start']['y']]);z=np.array([wall['end']['x'],wall['end']['y']]);t=(z-a)/np.linalg.norm(z-a)
   assert row['openingId']==o['id']and row['hostWallId']==wall['id']and row['name']==o['name']and row['wallName']==wall['name']and row['sourceOperation']==o['operation']and row['sourceLeafCount']==o.get('leafCount')and row['sourceOpensToward']==o.get('opensToward')and row['sourceHanding']==o['handing']and row['kind']==o['kind']
   assert [float(row[x])for x in ('widthMm','heightMm','offsetMm','sillMm')]==[round(o[x]*1000,7)for x in ('width','height','offset','sillHeight')]
   anchor=proj(a+t*o['offset']);gap=[proj(a+t*(o['offset']-o['width']/2)),proj(a+t*(o['offset']+o['width']/2))]
   assert near(row['anchor'],anchor)and near(row['gap'],gap)and near(p['anchor'],anchor)
   assert marker.get('data-mark')==row['mark']==panel.get('data-opening-detail-row')and panel.get('data-opening-id')==o['id']and panel.get('data-host-wall-id')==wall['id']
   rect=marker.find(NS+'rect');x,y,ww,hh=attrs(rect,['x','y','width','height']);assert (ww,hh)==(48,25)and near([x,y,x+ww,y+hh],p['card'])
   path=marker.find(NS+'path');assert near(nums(path.get('d')),p['anchor']+p['end'])
   assert [t.text for t in panel.findall(NS+'text')]==[row['mark']]+row['lines']
   yy=layout['rowTop']+j*layout['pitch'];rects=panel.findall(NS+'rect');texts=panel.findall(NS+'text')
   assert len(rects)==2 and attrs(rects[0],['x','y','width','height'])==[868,yy,448,layout['height']]and attrs(rects[1],['x','y','width','height'])==[880,yy+6,44,24]
   assert [float(t.get('y'))for t in texts]==[yy+23,yy+23]+[yy+layout['firstBodyBaseline']+i*layout['bodyStep']for i in range(4)]and [float(t.get('font-size'))for t in texts]==[14,16,16,16,16,16]
   assert marker.find(NS+'text').text==row['mark']
   lead=box([p['anchor'],p['end']],.625);v=np.array(p['end'])-np.array(p['anchor']);length=np.linalg.norm(v);after=box([list(np.array(p['anchor'])+v/length*6),p['end']],.625)
   other=min(dist(lead,b)for owner,b in blocks if owner!=o['id']);own=min(dist(after,b)for owner,b in blocks if owner==o['id']);clear=min(dist(p['card'],b)for _,b in blocks)
   assert other>=4 and own>=2 and clear>=4 and near([other,own,clear,length],[p['otherClearance'],p['targetAfter6Clearance'],p['cardClearance'],p['leaderLength']])
  for j,a in enumerate(placements):
   aa=box([a['anchor'],a['end']],.625)
   for b in placements[j+1:]:
    bb=box([b['anchor'],b['end']],.625);assert min(dist(a['card'],b['card']),dist(aa,b['card']),dist(bb,a['card']),dist(aa,bb))>=4
  out[k]=(s,m,w)
 assert set(out)==set(CASES);return q,out
def instrument(s,marks):
 edits=[];ids=[]
 for mark in marks:
  for group,ii in [('data-mark="'+mark+'"',['mark-'+mark]),('data-opening-detail-row="'+mark+'"',['row-'+mark+'-'+str(i)for i in range(6)])]:
   xs=list(re.finditer(r'<g '+group+r'[^>]*>.*?</g>',s,re.S));assert len(xs)==1,(group,len(xs))
   a=xs[0][0];matches=list(re.finditer(r'<text(?:\s[^>]*|)>',a));assert len(matches)==len(ii),(group,len(matches));b=a
   for mt,id in reversed(list(zip(matches,ii))):b=b[:mt.start()]+mt[0].replace('<text','<text id="qa-'+id+'"',1)+b[mt.end():]
   edits.append((a,b));ids.extend('qa-'+x for x in ii)
 out=s
 for a,b in edits:assert out.count(a)==1;out=out.replace(a,b)
 inv=out
 for a,b in reversed(edits):assert inv.count(b)==1;inv=inv.replace(b,a)
 assert inv==s;return out,ids
def mem():
 timeline=[]
 for j in range(61):
  m=int(re.search(r'^MemAvailable:\s+(\d+) kB$',P('/proc/meminfo').read_text(),re.M)[1]);timeline.append(m)
  if m>=4194304:return m,timeline
  if j<60:time.sleep(2)
 raise RuntimeError('resource HOLD '+str(timeline))
def cpu():return re.search(r'^Cpus_allowed_list:\s+(\S+)',P('/proc/self/status').read_text(),re.M)[1].split(',')[0].split('-')[0]
def write(p,q):p.write_text(json.dumps(q,ensure_ascii=False,indent=2)+'\n')
def render():
 q,rows=verify();assert H(INK.read_bytes())=='a1db427b1666d73e477a841b925f2bc44185623cd178cd007f6da3ca8ab4c873'
 assert not OUT.exists();OUT.mkdir();records=[]
 def receipt(t,**x):write(OUT/'render-receipt.json',{'terminal':t,'source':EXPECTED,'records':records,**x})
 receipt('HOLD_IN_PROGRESS')
 try:
  for k,(s,m,w)in rows.items():
   p=OUT/(k+'.png');log=OUT/(k+'-render.log');source=SRC/'cases'/k/'reference.svg'
   memory,timeline=mem();cmd=['taskset','-c',cpu(),str(INK),str(source),'--export-type=png','--export-width=1680','--export-height=1188','--export-filename='+str(p)]
   with log.open('xb')as f:r=subprocess.run(cmd,stdout=f,stderr=subprocess.STDOUT)
   row={'case':k,'renderArgv':cmd,'returncode':r.returncode,'svgSHA':H(s),'logSHA':H(log.read_bytes()),'memoryKiB':memory,'memoryTimeline':timeline};records.append(row);receipt('HOLD_IN_PROGRESS');assert r.returncode==0 and p.is_file()
   row['pngSHA']=H(p.read_bytes());diag,ids=instrument(s.decode(),w['marks']);dp=OUT/(k+'-glyph-diagnostic.svg');dp.write_text(diag);o=OUT/(k+'-glyph.stdout');e=OUT/(k+'-glyph.stderr')
   memory,timeline=mem();cmd=['taskset','-c',cpu(),str(INK),str(dp),'--query-all']
   with o.open('xb')as f,e.open('xb')as er:r=subprocess.run(cmd,stdout=f,stderr=er)
   row.update(glyphArgv=cmd,glyphReturncode=r.returncode,glyphSVGsha=H(dp.read_bytes()),glyphStdoutSHA=H(o.read_bytes()),glyphStderrSHA=H(e.read_bytes()),glyphExpectedIds=ids,glyphMemoryKiB=memory,glyphMemoryTimeline=timeline);receipt('HOLD_IN_PROGRESS');assert r.returncode==0
  receipt('GENERIC_OPENING_REFERENCE_TWO_RASTERS_AND_GLYPH_WRITTEN_ONLY')
 except Exception as ex:receipt('HOLD_IN_PROGRESS',failure=str(ex));raise
def compare():
 q,rows=verify();rr=json.loads((OUT/'render-receipt.json').read_bytes());assert rr['terminal']=='GENERIC_OPENING_REFERENCE_TWO_RASTERS_AND_GLYPH_WRITTEN_ONLY'and rr['source']==EXPECTED
 result=[];factor=420*96/25.4/1400
 def margins(a,b):return[a[0]-b[0],a[1]-b[1],b[2]-a[2],b[3]-a[3]]
 def intersect(a,b):return max(0,min(a[2],b[2])-max(a[0],b[0]))*max(0,min(a[3],b[3])-max(a[1],b[1]))
 for rec in rr['records']:
  k=rec['case'];s,m,w=rows[k];assert rec['svgSHA']==H(s)and rec['returncode']==rec['glyphReturncode']==0
  for f,h in [(k+'.png','pngSHA'),(k+'-render.log','logSHA'),(k+'-glyph-diagnostic.svg','glyphSVGsha'),(k+'-glyph.stdout','glyphStdoutSHA'),(k+'-glyph.stderr','glyphStderrSHA')]:assert H((OUT/f).read_bytes())==rec[h]
  im=Image.open(OUT/(k+'.png'));assert im.size==(1680,1188)and np.all(np.asarray(im.convert('RGBA'))[:,:,3]==255)and np.ptp(np.asarray(im.convert('RGB')))>0
  exact,ids=instrument(s.decode(),w['marks']);assert (OUT/(k+'-glyph-diagnostic.svg')).read_text()==exact and ids==rec['glyphExpectedIds']
  found={}
  for line in (OUT/(k+'-glyph.stdout')).read_text().splitlines():
   p=line.split(',')
   if p[0]in ids:assert len(p)==5 and p[0]not in found;x,y,a,b=[float(v)/factor for v in p[1:]];found[p[0]]=[x,y,x+a,y+b]
  assert set(found)==set(ids)
  metrics=[];allText=[]
  for i,(row,p)in enumerate(zip(m['rows'],m['placements'])):
   mark=row['mark'];layout=m['rowLayout'];y=layout['rowTop']+layout['pitch']*i;gb=found['qa-mark-'+mark];bb=[found['qa-row-'+mark+'-'+str(j)]for j in range(6)];mm=margins(gb,p['card']);rowMargins=[margins(a,[868,y,1316,y+layout['height']])for a in bb];badge=margins(bb[0],[880,y+6,924,y+30])
   bodyBadgeGap=min(b[1]-(y+30)for b in bb[2:]);bodyBadgeOverlap=sum(intersect(b,[880,y+6,924,y+30])for b in bb[2:])
   checks={'markFits':min(mm)>=1.5,'rowFits':all(min(v)>=1.5 for v in rowMargins),'badgeFits':min(badge)>=1.5,'rowNoOverlap':all(intersect(a,b)==0 for j,a in enumerate(bb)for b in bb[j+1:]),'bodyBadgeRectangleNoOverlap':bodyBadgeOverlap==0 and bodyBadgeGap>=1.5}
   metrics.append({'mark':mark,'markMargins':mm,'rowMargins':rowMargins,'badgeMargins':badge,'bodyBadgeGap':bodyBadgeGap,'bodyBadgeRectangleOverlap':bodyBadgeOverlap,'checks':checks,'pass':all(checks.values())});allText.extend(bb)
  noOverlap=all(intersect(a,b)==0 for j,a in enumerate(allText)for b in allText[j+1:])
  result.append({'case':k,'checks':{'sourceXMLAndNativeGeometryExact':True,'priorV1ExactInverseExceptRowLayout':True,'actualRasterNonEmptyOpaque':True,'allMarkAndRowGlyphsFit':all(x['pass']for x in metrics),'allRowsNoOverlap':noOverlap},'metrics':metrics})
 ok=len(result)==2 and all(all(x['checks'].values())for x in result);proof={'terminal':'GENERIC_OPENING_REFERENCE_LOCAL_RASTER_GLYPH_PASS_ONLY'if ok else'GENERIC_OPENING_REFERENCE_LOCAL_RASTER_GLYPH_HOLD','source':EXPECTED,'cases':result,'humanReviewPending':True,'primaryPlanRendered':False,'ordinaryExportChanged':False,'wholeQualityAdmitted':False,'publicActivation':False,'jisCertification':False}
 p=OUT/'independent-compare.json';assert not p.exists();write(p,proof);print(json.dumps(proof,indent=2));return 0 if ok else 2
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('mode',choices=['pre','render','compare']);a=p.parse_args().mode
 if a=='pre':q,rs=verify();[instrument(s.decode(),w['marks'])for s,m,w in rs.values()];print('GENERIC_OPENING_REFERENCE_XML_AND_INSTRUMENTATION_PRECHECK_EXACT')
 elif a=='render':render()
 else:sys.exit(compare())
