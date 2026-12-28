"""Independent raw verification of focused O01 V2, exact primary V1 and source rows."""
from pathlib import Path as P
import hashlib,json,re,sys,xml.etree.ElementTree as ET
H=lambda b:hashlib.sha256(b).hexdigest()
EXPECTED=[1309,'dfc3eb0e8bf34c01368612b0151bc740aebc6a08525eecf9ef2930e1c4e7e430']
PRIOR=P('/tmp/opening-location-paired-actual-v1')
CASES={'fos6':('/tmp/localmart-fos6-variant-v1.floorplan.json','7933813b078442ffeb6623f5dcc39f2ef2f07116be09251c7de7bebbce005f25'),'wallpair':('/tmp/localmart-fos-wall-pair-variant-v2.floorplan.json','91bf8bd6fa56dcffd7c53db7d3d22ba99e2acafb739ad932712c4fbe9aec78df')}
NAMES=['ordinary-plan.svg','plan.dxf','fixtures.csv','zones.csv','native.json'];NEG=['missing-host','duplicate-id','clamped-offset','passage','missing-fifth','width-unsafe-title','width-unsafe-host-label','changed-source-await'];MARKS=['D01','D02','W01','W02','D03']
def read(p):return p.read_bytes()
def text(p):return read(p).decode('utf-8')
def one(r,k,v):
 q=[e for e in r.iter()if e.get(k)==v];assert len(q)==1,(k,v,len(q));return q[0]
def group(s,prefix):
 lines=s.split('\n');at=[i for i,l in enumerate(lines)if l.startswith(prefix)];assert len(at)==1,(prefix,len(at));start=at[0];depth=0
 for i in range(start,len(lines)):
  for m in re.finditer(r'<g(?:\s[^>]*|)>|</g>',lines[i]):
   depth+=-1 if m[0]=='</g>'else 1;assert depth>=0
  if depth==0:return '\n'.join(lines[start:i+1])
 raise AssertionError('unclosed group')
def meta(r,k):return json.loads(one(r,'data-role',k).text)
def line(s,p):
 q=[x for x in s.split('\n')if x.startswith(p)];assert len(q)==1,(p,len(q));return q[0]
def replace(s,a,b):
 assert a and s.count(a)==1,(a[:80],s.count(a));return s.replace(a,b,1)
def check(p,w):
 b=read(p);assert len(b)==w['bytes']and H(b)==w['sha256'],str(p);return b
def mm(v):
 n=round(v*10000);assert abs(v*10000-n)<=1e-7
 return f'{n/10:.0f}'if n%10==0 else f'{n/10:.1f}'
def width(s,f):return sum(.5 if c==' 'else 1 for c in s)*f
def children_text(r):return [e for e in r if e.tag.endswith('}text')]
def vv(e):return ''.join(e.itertext())
def rawinverse(old,new,oldPanel,oldLegend,identity):
 p=replace(new,'<g data-role="opening-location-detail-main-legend-reference"><title>ゾーン凡例は本図 FP-01 に収録</title></g>',oldLegend)
 p=replace(p,group(new,'<g id="opening-location-detail-panel"'),oldPanel)
 m=line(p,'<metadata data-role="opening-location-detail-panel-contract">');p=replace(p,'\n'+m,'')
 p=replace(p,'data-drawing-identity="'+identity.replace(':opening-location-paired-detail-v1',':opening-location-paired-detail-v2')+'"','data-drawing-identity="'+identity+'"')
 p=replace(p,'data-drawing-profile="opening-location-paired-detail-v2" data-opening-location-detail-panel="opening-location-detail-panel-v2"','data-drawing-profile="opening-location-paired-detail-v1"')
 assert p==old,'V2 detail non-target raw inverse mismatch'
root=P(sys.argv[1]);receipt=json.loads(read(root/'receipt.json'))
assert receipt['terminal']=='OPENING_LOCATION_PANEL_V2_ACTUAL_WRITTEN_ONLY'and receipt['source']==EXPECTED and receipt['pairComplete']and receipt['atomicBatchRename']and not receipt['drawingSetComplete']and not receipt['physicalAdmission']
prior_raw=read(PRIOR/'receipt.json');assert H(prior_raw)==receipt['priorReceiptSHA']=='364872c95cc279f5e7159df83c0a343e95b71d1ba3b4b6710622a7e2c8285196'
prior=json.loads(prior_raw);assert prior['terminal']=='OPENING_LOCATION_PAIRED_SVG_ACTUAL_WRITTEN_ONLY'
assert receipt['priorCompareSHA']=='b16c637bcae6c8e0e7e679ef692511ff8ac82156c91f7c66582a31dc3e4ab4ce'
assert [(x['case'],x['id'])for x in receipt['negative']]==[(c,n)for c in CASES for n in NEG]and all(x['outputFiles']==0 and x['issue']for x in receipt['negative'])
assert all(x['issue']=='detail-panel-source-text-width-hold'for x in receipt['negative']if x['id']=='width-unsafe-host-label')
assert set(p.name for p in root.iterdir())=={'receipt.json','atomic-pairs'}
assert set(p.name for p in(root/'atomic-pairs').iterdir())==set(CASES)
results=[]
for c in receipt['cases']:
 tag=c['id'];d=root/'atomic-pairs'/tag;old=PRIOR/'atomic-pairs'/tag;oldc=next(x for x in prior['cases']if x['id']==tag)
 assert c['pairDeterministic']and c['ordinaryA0A1Exact']and c['primaryByteExactV1']and c['negativeCount']==8
 files={'input.floorplan.json','FP-01.svg','FP-01-O01.svg','manifest.json',*[a+'/'+n for a in ('ordinary-A0','ordinary-A1')for n in NAMES]}
 assert set(c['files'])==files=={str(p.relative_to(d))for p in d.rglob('*')if p.is_file()}
 for n,w in c['files'].items():check(d/n,w)
 path,sha=CASES[tag];assert c['nativeSHA']==sha and check(d/'input.floorplan.json',c['files']['input.floorplan.json'])==read(P(path))==check(old/'input.floorplan.json',oldc['files']['input.floorplan.json'])
 raw=json.loads(read(d/'input.floorplan.json'));m=json.loads(read(d/'manifest.json'));om=json.loads(check(old/'manifest.json',oldc['files']['manifest.json']))
 p0=check(old/'FP-01.svg',oldc['files']['FP-01.svg']);v0=check(old/'FP-01-O01.svg',oldc['files']['FP-01-O01.svg'])
 assert p0==read(d/'FP-01.svg')
 for arm in ('ordinary-A0','ordinary-A1'):
  for n in NAMES:
   name=arm+'/'+n;assert read(d/name)==check(old/name,oldc['files'][name])
 for n in NAMES:assert read(d/'ordinary-A0'/n)==read(d/'ordinary-A1'/n)
 for k,val in om.items():
  if k!='files':assert m[k]==val,(tag,k)
 assert m['files'][0]==om['files'][0]and m['previousPairedDetailSHA256']==om['files'][1]['sha256']
 assert m['detailPanelExactInverse']and m['primaryByteExactV1']and m['pairComplete']and not m['drawingSetComplete']and not m['physicalAdmission']
 assert m['detailPanelChangedRoles']==['detail-panel-profile','detail-panel-identity','detail-panel-contract','detail-dedicated-panel','detail-redundant-footer-zone-legend']
 for f in m['files']:check(d/f['name'],f)
 a=ET.fromstring(p0);vold=ET.fromstring(v0);detail=text(d/'FP-01-O01.svg');v=ET.fromstring(detail)
 panel0=group(v0.decode(),'<g id="zone-schedule"');legend0=group(v0.decode(),'<g font-size="14" fill="#414c53">')
 assert panel0==group(p0.decode(),'<g id="zone-schedule"')and legend0==group(p0.decode(),'<g font-size="14" fill="#414c53">')
 rawinverse(v0.decode(),detail,panel0,legend0,vold.get('data-drawing-identity'))
 assert v.get('data-drawing-profile')=='opening-location-paired-detail-v2'and v.get('data-opening-location-detail-panel')=='opening-location-detail-panel-v2'and v.get('data-drawing-number')=='FP-01-O01'and v.get('data-scale-denominator')=='50'
 assert '本図 FP-01 と併用（施工・申請用途不可）'in detail
 assert meta(v,'opening-location-paired-contract')==meta(vold,'opening-location-paired-contract')
 panel=m['detailPanel'];assert meta(v,'opening-location-detail-panel-contract')==panel
 assert panel['oldPanelSHA256']==H(panel0.encode())and panel['oldLegendSHA256']==H(legend0.encode())and panel['primaryRedundantTablesRetainedExact'] and not panel['wholeDrawingSetComplete']
 assert panel['legacyDetailZoneRows']==len(raw['zones'])==len(re.findall(r'data-schedule-zone="',panel0))
 assert panel['legacyDetailCeilingRows']==len(raw['ceilings'])==len(re.findall(r'data-ceiling-schedule-row="',panel0))
 assert panel['legacyFooterZoneSwatches']==len(re.findall(r'data-print-zone-swatch="footer"',legend0))
 assert 'id="zone-schedule"'not in detail and 'data-print-zone-swatch="footer"'not in detail
 assert panel['panelBounds']==[854,70,476,706]and [panel['rowTop'],panel['rowStep'],panel['rowHeight']]==[145,116,108]and panel['minimumFontPx']==14 and panel['bodyFontPx']==16
 pg=one(v,'id','opening-location-detail-panel');assert pg.get('data-row-count')=='5'
 rows=[e for e in pg if e.get('data-opening-detail-row')]
 assert [r.get('data-opening-detail-row')for r in rows]==MARKS
 hosts={w['id']:w for w in raw['walls']};opened={o['id']:o for o in raw['openings']}
 maxWidth=0
 for i,(el,r,oldrow)in enumerate(zip(rows,panel['rows'],om['openings'])):
  for k,val in oldrow.items():assert r[k]==val,(tag,k)
  o=opened[r['openingId']];w=hosts[r['hostWallId']];assert o['hostWallId']==w['id'] and r['sourceName']==o['name']and r['sourceWallName']==w['name']and r['sourceWallStart']==w['start']and r['sourceWallEnd']==w['end']
  assert r['authoredLeafCount']==o.get('leafCount')and r['authoredHanding']==o['handing']and r['authoredOpensToward']==o.get('opensToward')
  vals=dict(width=mm(o['width']),height=mm(o['height']),wallStartToOpeningCenter=mm(o['offset']),sill=mm(o['sillHeight']),hostStartX=mm(w['start']['x']),hostStartY=mm(w['start']['y']))
  assert r['mm']==vals
  host={'外周計画 back':'外周計画・背面','外周計画 front':'外周計画・正面','外周計画 left':'外周計画・左側','外周計画 right':'外周計画・右側'}.get(w['name'],w['name'])
  assert r['displayedWallName']==host
  assert (o['kind'],o['operation'],r['normalizedLeafCount'])in [('door','sliding',1),('door','sliding',2),('window','fixed',0)]
  op='窓・固定'if o['kind']=='window'else '扉・片引き'if r['normalizedLeafCount']==1 else '扉・引違い'
  printed=[o['name'],op+'　開口 '+vals['width']+'×'+vals['height'],'壁始点→中心 '+vals['wallStartToOpeningCenter']+'　下端SL '+vals['sill'],'壁：'+host+'　始点 '+vals['hostStartX']+', '+vals['hostStartY']]
  assert r['printed']==printed and r['widths']==[width(z,16)for z in printed]
  assert r['widths'][0]<=370 and max(r['widths'][1:])<=420;maxWidth=max(maxWidth,max(r['widths']))
  assert el.get('data-opening-id')==o['id'] and el.get('data-host-wall-id')==w['id']
  for k,val in [('data-source-width-mm',vals['width']),('data-source-height-mm',vals['height']),('data-source-wall-start-to-center-mm',vals['wallStartToOpeningCenter']),('data-source-sill-mm',vals['sill']),('data-source-operation',o['operation'])]:assert el.get(k)==val
  y=145+i*116;assert el.get('data-row-top')==str(y)and el.get('data-row-bottom')==str(y+108)and y+108<=717
  rendered=children_text(el);assert [vv(x)for x in rendered]==[r['mark'],*printed]
  assert [int(x.get('font-size'))for x in rendered]==[14,16,16,16,16]
  assert [int(x.get('y'))for x in rendered]==[y+22,y+28,y+49,y+71,y+93]
  assert all(y<int(x.get('y'))<y+108 for x in rendered)
  assert [int(x.get('x'))for x in rendered]==[902,936,882,882,882]
 assert all(int(e.get('font-size'))>=14 for e in pg.iter()if e.tag.endswith('}text'))
 assert 'ゾーン・什器・天井・凡例は主図 FP-01'in detail
 for k,val in [('id','walls'),('id','openings'),('id','opening-tags'),('id','opening-tag-leaders'),('data-role','overall-dimensions'),('data-role','scale-bar')]:
  assert ET.tostring(one(v,k,val))==ET.tostring(one(vold,k,val))
 results.append({'case':tag,'primaryByteExactV1':True,'detailExactInverseV2ToV1':True,'fiveOpeningCards':5,'nativeRowsExact':True,'primaryAllRedundantSourceTablesRetainedExact':True,'sourceGeometryMarksCrossrefsExact':True,'ordinaryA0A1FivePlusInputExactV1':True,'bodyFontPx':16,'minimumFontPx':14,'maximumConservativeWidthSVGUnits':maxWidth,'rowBoundsNonOverlap':True,'negativeNoOutput':8})
assert [x['case']for x in results]==list(CASES)
# Additional fresh-base equality to previously admitted V2 actual originals.
prior_v2=P('/tmp/opening-location-panel-actual-v2')
r0=json.loads(read(prior_v2/'receipt.json'))
assert H(read(prior_v2/'receipt.json'))=='7a419014bf20f318abeee8d9c793c0abf2ce766db09719030bed313efb6187d7'
assert r0['source']==[1307,'f718b7cee6b63097d83ee0f821466f46968230069bc7a1e5e17d054dc230a8a9']and r0['terminal']=='OPENING_LOCATION_PANEL_V2_ACTUAL_WRITTEN_ONLY'
assert receipt['negative']==r0['negative'] and receipt['cases']==r0['cases']
for ca in receipt['cases']:
 for name,witness in ca['files'].items():
  a=root/'atomic-pairs'/ca['id']/name;b=prior_v2/'atomic-pairs'/ca['id']/name
  assert check(a,witness)==check(b,witness),(ca['id'],name)
for result in results:result['freshBaseAllPriorV2ArtifactBytesExact']=True
print(json.dumps({'terminal':'OPENING_LOCATION_PANEL_V2_QUARTERTURN1309_RAW_REQUALIFICATION_PASS','source':EXPECTED,'cases':results,'pairComplete':True,'drawingSetComplete':False,'physicalAdmission':False,'jisCertification':False,'visualReviewPending':True,'adoption':False},indent=2))
