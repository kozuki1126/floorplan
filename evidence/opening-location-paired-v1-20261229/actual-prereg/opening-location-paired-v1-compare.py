"""Independent raw actual paired opening reference proof. Neither a full drawing set nor JIS approval."""
from pathlib import Path as P
import hashlib,json,re,sys,math,xml.etree.ElementTree as ET
H=lambda b:hashlib.sha256(b).hexdigest()
EXPECTED=[1305,'0377c86f2a0b1fca288e77bb7732ef326b441bbea65ae9cdf752d30f26766dc5']
PRIOR=P('/tmp/opening-location-reference-actual-v1')
CASES={'fos6':('/tmp/localmart-fos6-variant-v1.floorplan.json','7933813b078442ffeb6623f5dcc39f2ef2f07116be09251c7de7bebbce005f25'),'wallpair':('/tmp/localmart-fos-wall-pair-variant-v2.floorplan.json','91bf8bd6fa56dcffd7c53db7d3d22ba99e2acafb739ad932712c4fbe9aec78df')}
MARKS=['D01','D02','W01','W02','D03'];PRIMARY='FP-01';DETAIL='FP-01-O01'
NAMES=['ordinary-plan.svg','plan.dxf','fixtures.csv','zones.csv','native.json']
NEG=['missing-host','duplicate-id','clamped-offset','passage','missing-fifth','width-unsafe-title','changed-source-await']
def read(p):return p.read_bytes()
def text(p):return read(p).decode('utf-8')
def one(r,k,v):
 q=[e for e in r.iter()if e.get(k)==v];assert len(q)==1,(k,v,len(q));return q[0]
def met(r,role):return json.loads(one(r,'data-role',role).text)
def line(s,prefix):
 q=[x for x in s.split('\n')if x.startswith(prefix)];assert len(q)==1,(prefix,len(q));return q[0]
def replace(s,a,b):
 assert a and s.count(a)==1,(a[:100],s.count(a));return s.replace(a,b,1)
def boxes(r):
 out={}
 for e in r.iter():
  if e.get('data-role')!='opening-tag':continue
  k=e.get('data-opening-tag');assert k not in out
  out[k]=[float(e.get('data-tag-screen-'+n))for n in ('x','y','width','height')]
 return out
def overlap(a,b):return max(0,min(a[0]+a[2],b[0]+b[2])-max(a[0],b[0]))*max(0,min(a[1]+a[3],b[1]+b[3])-max(a[1],b[1]))
def lead(r):
 out={}
 for e in r.iter():
  if e.get('data-role')!='opening-tag-leader':continue
  k=e.get('data-opening-tag-leader');assert k not in out
  m=re.fullmatch(r'M (\S+) (\S+) L (\S+) (\S+)',e.get('d'));assert m
  x,y,u,v=map(float,m.groups());out[k]=math.hypot(x-u,y-v)
 return out
def checkbytes(p,w):
 b=read(p);assert H(b)==w['sha256']and len(b)==w['bytes'],str(p)
 return b
def inverse_primary(old,new,source_sha):
 # Invert only five explicitly preregistered changes; no broad XML normalization.
 a=old.index('<g id="opening-tag-leaders" fill="none">');b=old.index('<g data-role="overall-dimensions"',a);overlay=old[a:b]
 assert len(overlay.splitlines())==39
 cross='<g data-role="opening-location-paired-cross-reference" data-detail-sheet="FP-01-O01" data-mark-count="5"><title>建具位置は FP-01-O01 を参照</title></g>\n'
 p=replace(new,'<tspan data-role="drawing-title">図名 平面図 建具位置 FP-01-O01</tspan>','<tspan data-role="drawing-title">図名 平面図</tspan>')
 p=replace(p,cross,overlay)
 pair=line(p,'<metadata data-role="opening-location-paired-contract">')
 historical=line(p,'<metadata data-role="ordinary-drawing-output-contract-reference">')
 orig=line(old,'<metadata data-role="drawing-output-contract">')
 assert historical.replace('data-role="ordinary-drawing-output-contract-reference"','data-role="drawing-output-contract"')==orig
 p=replace(p,historical+'\n'+pair,orig)
 identity=ET.fromstring(old).get('data-drawing-identity')
 p=replace(p,'data-drawing-identity="'+identity+':opening-location-paired-primary-v1"','data-drawing-identity="'+identity+'"')
 p=replace(p,'data-drafting-profile="reference-only" data-drawing-profile="opening-location-paired-primary-v1" data-source-document-sha256="'+source_sha+'" data-opening-location-pair-complete="true" data-drawing-set-complete="false"','data-drafting-profile="jis-aligned" data-drawing-profile="a3-jis-plan"')
 assert p==old,'primary exact inverse'
 return H(overlay.encode())
def inverse_detail(old,new,identity):
 p=replace(new,'本図 FP-01 と併用（施工・申請用途不可）','本図未生成・什器/天井別図（施工不可）')
 p=replace(p,'<desc>建具位置参照図。什器・ゾーン・天井等は本図 FP-01 と併用。登録開口のみ。施工・申請用途不可。</desc>','<desc>建具位置参照図。什器・ゾーン・天井等は別図。登録開口のみ。本図未生成。施工・申請用途不可。</desc>')
 p=replace(p,line(new,'<metadata data-role="opening-location-paired-contract">'),line(old,'<metadata data-role="opening-location-reference-contract">'))
 p=replace(p,'data-drawing-identity="'+identity+':opening-location-paired-detail-v1"','data-drawing-identity="'+identity+':opening-location-reference-v1"')
 p=replace(p,'data-primary-plan-rendered="true"','data-primary-plan-rendered="false"')
 p=replace(p,'data-drafting-profile="reference-only" data-drawing-profile="opening-location-paired-detail-v1" data-opening-location-pair-complete="true"','data-drafting-profile="reference-only" data-drawing-profile="opening-location-reference-v1"')
 assert p==old,'detail exact inverse'
def width(s,f):return sum(.5 if x==' ' else 1 for x in s)*f
def visible(r,role):return ''.join(one(r,'data-role',role).itertext())
def text_at(r,x,y,sz):
 q=[e for e in r.iter()if e.tag.endswith('}text')and e.get('x')==str(x)and e.get('y')==str(y)and e.get('font-size')==str(sz)]
 assert len(q)==1,(x,y,sz,len(q));return ''.join(q[0].itertext())
root=P(sys.argv[1]);receipt=json.loads(read(root/'receipt.json'))
assert receipt['terminal']=='OPENING_LOCATION_PAIRED_SVG_ACTUAL_WRITTEN_ONLY'and receipt['source']==EXPECTED and receipt['pairComplete'] and receipt['atomicBatchRename']
assert receipt['priorReceiptSHA']=='d8e8f137bcb1626d6e89043a3b84f745bd2ec16db670c9530ff4b946f157ff30'
assert H(read(PRIOR/'receipt.json'))==receipt['priorReceiptSHA']
assert not receipt['drawingSetComplete']and not receipt['physicalAdmission']and not receipt['ordinaryAdmission']
assert [x['id']for x in receipt['cases']]==list(CASES)
assert [(x['case'],x['id'])for x in receipt['negative']]==[(c,n)for c in CASES for n in NEG] and all(x['outputFiles']==0 and x['issue']for x in receipt['negative'])
assert set(p.name for p in root.iterdir())=={'receipt.json','atomic-pairs'}
assert set(p.name for p in(root/'atomic-pairs').iterdir())==set(CASES)
prior=json.loads(read(PRIOR/'receipt.json'));assert prior['terminal']=='OPENING_LOCATION_REFERENCE_SVG_ACTUAL_WRITTEN_ONLY'
rows=[]
for case in receipt['cases']:
 tag=case['id'];d=root/'atomic-pairs'/tag;old=PRIOR/tag
 assert case['pairDeterministic']and case['ordinaryA0A1Exact']and case['negativeCount']==7
 actualset={str(p.relative_to(d))for p in d.rglob('*')if p.is_file()}
 want={'input.floorplan.json','FP-01.svg','FP-01-O01.svg','manifest.json',*[arm+'/'+n for arm in ('ordinary-A0','ordinary-A1')for n in NAMES]}
 assert actualset==want==set(case['files'])
 for n,w in case['files'].items():checkbytes(d/n,w)
 srcpath,srcsha=CASES[tag];assert case['nativeSHA']==srcsha and read(d/'input.floorplan.json')==read(P(srcpath))and H(read(d/'input.floorplan.json'))==srcsha
 native=json.loads(read(d/'input.floorplan.json'));assert len(native['openings'])==5 and len(native['ceilings'])==1
 oldcase=next(x for x in prior['cases']if x['id']==tag);assert oldcase['nativeSHA']==srcsha
 for n in NAMES:
  aa=checkbytes(old/n,oldcase['files'][n]);assert read(d/'ordinary-A0'/n)==aa==read(d/'ordinary-A1'/n)
 old_main=text(old/'ordinary-plan.svg');old_detail=text(old/'opening-location.svg')
 checkbytes(old/'opening-location.svg',oldcase['files']['opening-location.svg']);checkbytes(old/'opening-location-manifest.json',oldcase['files']['opening-location-manifest.json'])
 old_detail_manifest=json.loads(read(old/'opening-location-manifest.json'))
 primary=text(d/'FP-01.svg');detail=text(d/'FP-01-O01.svg');m=json.loads(read(d/'manifest.json'))
 a0=ET.fromstring(old_main);v0=ET.fromstring(old_detail);a=ET.fromstring(primary);v=ET.fromstring(detail)
 assert m['source']==old_detail_manifest['source'] and m['scale']=='1:50'and m['primaryNumber']==PRIMARY and m['detailNumber']==DETAIL
 sha=m['source']['documentSHA256'];assert H(read(d/'ordinary-A0'/'native.json'))==sha
 assert m['pairComplete']and not m['drawingSetComplete']and not m['physicalAdmission']and not m['jisCertification']
 assert m['primaryExactInverse']and m['detailExactInverse']
 assert m['ordinaryPrimarySHA256']==H(old_main.encode())and m['standaloneDetailSHA256']==H(old_detail.encode())
 assert m['primaryChangedRoles']==['primary-profile','primary-identity','primary-contract','primary-invalid-mark-overlay','primary-visible-cross-reference']
 assert m['detailChangedRoles']==['detail-profile','detail-primary-link','detail-identity','detail-contract','detail-desc','detail-visible-cross-reference']
 assert inverse_primary(old_main,primary,sha)==m['removedLegacyOverlaySHA256'];inverse_detail(old_detail,detail,a0.get('data-drawing-identity'))
 assert [f['name']for f in m['files']]==[PRIMARY+'.svg',DETAIL+'.svg']
 for f in m['files']:checkbytes(d/f['name'],f)
 mp,mv=met(a,'opening-location-paired-contract'),met(v,'opening-location-paired-contract')
 common={k:m[k]for k in ('profile','source','primaryNumber','detailNumber','scale','openings','pairComplete','drawingSetComplete','jisCertification','physicalAdmission')}
 assert mp=={**common,'sheetRole':'primary','openingMarkLocation':'detail-only','ordinaryContractReferencePreserved':True}
 assert mv=={**common,'sheetRole':'detail','standaloneReferenceManifest':old_detail_manifest}
 assert met(a,'ordinary-drawing-output-contract-reference')==met(a0,'drawing-output-contract')
 for r,n,profile in ((a,PRIMARY,'opening-location-paired-primary-v1'),(v,DETAIL,'opening-location-paired-detail-v1')):
  assert r.get('data-drawing-number')==n and r.get('data-drawing-profile')==profile and r.get('data-source-document-sha256')==sha
  assert r.get('data-opening-location-pair-complete')=='true'and r.get('data-drawing-set-complete')=='false'
  assert r.get('data-scale-denominator')=='50'and r.get('data-scale-mode')=='jis'
 assert visible(a,'drawing-title')=='図名 平面図 建具位置 FP-01-O01'
 assert text_at(v,1310,944,14)=='本図 FP-01 と併用（施工・申請用途不可）'
 assert m['openings'] and [x['mark']for x in m['openings']]==MARKS
 assert [x['openingId']for x in m['openings']]==[o['id']for o in native['openings']]
 for rec,o,s in zip(m['openings'],native['openings'],old_detail_manifest['rows']):
  assert rec['hostWallId']==o['hostWallId'] and rec['widthM']==o['width']and rec['heightM']==o['height'] and rec['offsetM']==o['offset']and rec['sillM']==o['sillHeight']
  for k in rec:assert rec[k]==s[k]
  for r in (a,v):assert one(r,'data-opening-id',o['id']).get('data-opening-mark')==rec['mark']
 assert not boxes(a)and not lead(a)
 old_boxes=boxes(a0);new_boxes=boxes(v);assert list(old_boxes)==list(new_boxes)==MARKS and len(set(map(tuple,old_boxes.values())))==1 and len(set(map(tuple,new_boxes.values())))==5
 assert [[f'{z:.2f}'for z in old_boxes[k]]for k in MARKS]==m['legacyFiveStackedBoxes']
 assert all(overlap(x,y)<=.25 for i,x in enumerate(new_boxes.values())for y in list(new_boxes.values())[i+1:])
 leads=lead(v);assert list(leads)==MARKS and max(leads.values())<240 and leads==lead(v0)
 for k,val in [('id','fixtures'),('id','ceilings'),('id','walls'),('id','openings'),('id','zone-schedule'),('data-role','overall-dimensions'),('data-role','scale-bar'),('id','opening-schedule'),('id','ceiling-schedule')]:
  assert ET.tostring(one(a,k,val))==ET.tostring(one(a0,k,val)),(tag,k,val)
 for k,val in [('id','walls'),('id','openings'),('data-role','overall-dimensions'),('data-role','scale-bar'),('id','opening-schedule'),('id','ceiling-schedule')]:
  assert ET.tostring(one(v,k,val))==ET.tostring(one(v0,k,val))
 gaps={'primaryTitleGap':1220-width(text_at(a,90,892,24),24)-width(visible(a,'title-block-drawing-contract'),14),'detailTitleGap':1220-width(text_at(v,90,892,24),24)-width(visible(v,'title-block-drawing-contract'),14),'detailNoteGap':1220-width(text_at(v,90,944,15),15)-width(text_at(v,1310,944,14),14)}
 assert gaps==m['conservativeTitleGapsSVGUnits'] and min(gaps.values())>=16
 rows.append({'case':tag,'sourceOpenings':5,'pairFiles':2,'exactInverseBoth':True,'ordinaryA0A1AndPriorExactFiveOutputsPlusInput':True,'sourceGeometryAndSchedulesExact':True,'legacyPrimaryOverlayRemovedOnly':True,'visibleSheetLinks':True,'maxDetailLeaderSVGUnits':max(leads.values()),'conservativeTitleGapsSVGUnits':gaps,'negativeNoOutput':7,'sourceSHA256':sha})
print(json.dumps({'terminal':'OPENING_LOCATION_PAIRED_ACTUAL_RAW_TARGET_ONLY_PASS','source':EXPECTED,'cases':rows,'pairComplete':True,'drawingSetComplete':False,'physicalAdmission':False,'jisCertification':False,'visualReviewPending':True,'ordinaryPublicAdmission':False,'adoption':False},indent=2))
