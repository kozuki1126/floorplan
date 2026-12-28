#!/usr/bin/env python3
"""MUGI D BL024 enlarged reservation A0/B, independent planning-reference sheets only.
No native write, fixture, support, budget, or actual installation admission.
Usage: python -B verify.py <overlay.json> <native D> <plans.json> <raw receipt> <candidate.zip> <fresh output>
"""
import pathlib,sys,json,hashlib,zipfile,html,math
from decimal import Decimal
ov,nat,pl,rr,az,out=map(pathlib.Path,sys.argv[1:])
if out.exists():raise SystemExit('fresh output directory required')
def need(x,msg):
 if not x:raise ValueError(msg)
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def pinned(p,h):need(sha(p)==h,'exact input '+str(p));return json.loads(p.read_bytes())
o=pinned(ov,'8e3a588d776919dad4d2680c331a2ca098f806484d68e68193bc483fb28c6a54');s=o['source'];g=o['gap']
d=pinned(nat,s['nativeSha256']);p=pinned(pl,s['planSha256'])['plans']['bakery'];r=pinned(rr,s['currentRawReceiptSha256'])
need(d['project']['id']=='fictional-bakery-mugi-20261227' and len(d['fixtures'])==29 and len(d['assets'])==15 and len(d['ceilings'])==1,'exact D roster')
need(r['nativeSha']==s['nativeSha256'] and r['canonicalSha']==s['canonicalSha256'] and r['output']['fileSha']==s['currentRawSha256'],'exact previous raw actual lineage')
need(not any(f.get('model')=='MBCO-4E' for f in d['fixtures']) and not any('mbco4e' in a['storageKey'] for a in d['assets']),'no oven source fixture')
need(sha(az)==o['model']['archiveSha256'],'existing oven archive exact')
with zipfile.ZipFile(az) as z:
 near=z.read('maruzen-mbco4e-fixed805740-near.glb')
 need(hashlib.sha256(near).hexdigest()==o['model']['nearSha256'],'existing Near exact')
 manifest=json.loads(z.read('manifest.json'))
 need(manifest['catalogCaseMm']==[770,645,610] and manifest['modeledScopeEnvelopeMm']==[805,740,610] and manifest['placementMode']=='reference-only until own support/host verified','existing geometry scope')
need(p['id']==d['project']['id'],'plans source project')
gaps=[x for x in p['gaps'] if x[0]=='oven'];need(len(gaps)==1 and gaps[0][3]==['BL-024'] and gaps[0][4]==g['oldReservationMm'],'original exact independent gap')
need(all(v is False or v==0 for v in o['admissions'].values()),'no write/admission')
def bound(rect):
 x,y,w,h=rect;return (x,y,x+w,y+h)
def overlap(a,b):return max(0,min(a[2],b[2])-max(a[0],b[0]))*max(0,min(a[3],b[3])-max(a[1],b[1]))
def contains(a,b):return a[0]<=b[0] and a[1]<=b[1] and a[2]>=b[2] and a[3]>=b[3]
def mm(v):return float(Decimal(str(v))*1000)
def fixture_bound(f):
 x,y,w,h=[mm(f[k]) for k in ['x','y','width','depth']];cx=x+w/2;cy=y+h/2;rot=f['rotation']%360
 need(rot in [0,90,180,270],'orthogonal source fixture')
 if rot%180:w,h=h,w
 return tuple(round(z,5) for z in (cx-w/2,cy-h/2,cx+w/2,cy+h/2))
raw={q['id']:q for q in r['fixtureRows']};need(len(raw)==29,'raw fixture ids')
floor=[f for f in d['fixtures'] if f.get('placementMode')=='floor'];need(len(floor)==17,'floor source fixture roster')
rows=[]
for f in floor:
 b=fixture_bound(f);a=raw[f['id']]['worldAabbM'];actual=(mm(a['min'][0]+4.8),mm(a['min'][2]+6.4),mm(a['max'][0]+4.8),mm(a['max'][2]+6.4))
 need(all(abs(x-y)<.1 for x,y in zip(b,actual)),'native/actual raw position '+f['id']);rows.append({'id':f['id'],'model':f['model'],'rectMm':list(b),'actualRawMm':[round(x,4) for x in actual]})
walls=[]
for w in d['walls']:
 x1,y1,x2,y2=[mm(x) for x in (w['start']['x'],w['start']['y'],w['end']['x'],w['end']['y'])];t=mm(w['thickness'])/2
 need(x1==x2 or y1==y2,'orthogonal wall')
 b=(min(x1,x2)-t,min(y1,y2)-t,max(x1,x2)+t,max(y1,y2)+t)
 walls.append({'id':w['id'],'rectMm':list(b)})
routes=[{'id':a[0],'label':a[1],'rectMm':list(bound(a[2])),'targetWidthMm':a[3]} for a in p['routes']]
a=bound(g['oldReservationMm']);b=bound(g['proposedReservationMm']);body=bound(g['nominalBodyMm']);fixed=bound(g['fixedReferenceFootprintMm'])
need(a==(4950,300,6150,1500) and b==(4950,300,6220,1600),'exact reference reservations')
need(body==(5150,450,5920,1095) and fixed==(5150,420,5955,1160),'reference nominal and fixed placement coordinates')
need((body[0]-b[0],b[2]-body[2],body[1]-b[1],b[3]-body[3])==(200,300,150,505),'source maintenance and door arithmetic')
need(contains(a,fixed) and contains(b,fixed) and not contains(a,b),'static fits old; combined source arithmetic exceeds old')
production=next(z for z in d['zones'] if z['id'].endswith('-production'))
need(contains(bound([mm(production[k]) for k in ('x','y','width','depth')]),b),'B within actual production zone')
tests={}
for key,rect in [('A0_original',a),('B_enlarged',b),('nominalBody',body),('closedFixed',fixed)]:
 groups={}
 for kind,entries in [('floorFixtures',rows),('walls',walls),('designRoutes',routes)]:
  hits=[e['id'] for e in entries if overlap(rect,e['rectMm'])>0.01]
  need(not hits,'positive plan overlap '+key+' '+kind);groups[kind]={'count':len(entries),'positiveOverlapIds':hits}
 tests[key]=groups
k=next(q for q in routes if q['id']=='kitchen-cross')
need(k['rectMm'][1]-b[3]==200,'exact remaining planar gap to design route')
out.mkdir()
# source-only comparative drawing. Same non-target underlying SVG text; only
# reference overlay changes. 1:50 at A3, no JIS/construction/normal-app claim.
def esc(t):return html.escape(str(t))
def rr0(bb,fill,stroke='none',extra=''):
 x,y,x2,y2=bb;u=18+x/50;v=35+y/50
 return f'<rect x="{u:.5f}" y="{v:.5f}" width="{(x2-x)/50:.5f}" height="{(y2-y)/50:.5f}" fill="{fill}" stroke="{stroke}" {extra}/>'
def tx(x,y,t,size=2.8,color='#263241',weight='normal'):
 return f'<text x="{x}" y="{y}" font-size="{size}" fill="{color}" font-weight="{weight}">{esc(t)}</text>'
base=['<g id="frozen-native-base">']
base.append(rr0((0,0,9600,5300),'#fff','#9ca3af','stroke-width=".24"'))
for q in walls:
 if min(q['rectMm'][1],q['rectMm'][3])<=5300:
  bb=q['rectMm'];bb=(bb[0],max(-80,bb[1]),bb[2],min(5370,bb[3]));base.append(rr0(bb,'#b0b0b0'))
for q in routes:
 if q['rectMm'][1]<5300:base.append(rr0(q['rectMm'],'#e0eef0','#70a4a8','stroke-width=".18"'))
for q in rows:
 if q['rectMm'][1]<5300:
  bb=q['rectMm'];base.append(rr0(bb,'#d8dfe5','#627483','stroke-width=".22"'));base.append(tx(round(18+bb[0]/50+.8,3),round(35+bb[1]/50+3.5,3),q['model'],2.25))
base.append('</g>');base=''.join(base);baseSHA=hashlib.sha256(base.encode()).hexdigest()
for arm,rect in [('A0',a),('B',b)]:
 svg=['<svg xmlns="http://www.w3.org/2000/svg" width="420mm" height="297mm" viewBox="0 0 420 297" font-family="sans-serif"><rect width="420" height="297" fill="white"/>',tx(18,13,'MUGI BAKERY / BL024 / PLANNING REFERENCE ONLY',5,'#18344b','bold'),tx(18,20,arm+' - existing native D, no product added, no installation admission',3.3),tx(18,27,'Production plan / 1:50 at A3 (reference, not certified drawing)',3),base]
 svg.append('<g id="reservation-overlay">');svg.append(rr0(rect,'#ffecd0','#bd7830','opacity=".52" stroke-width=".6" stroke-dasharray="2 1"'))
 svg.append(rr0(fixed,'none','#c0672d','stroke-width=".45" stroke-dasharray="1 .6"'))
 svg.append(rr0(body,'none','#a34d22','stroke-width=".22"'))
 svg.append('</g>')
 svg.append(tx(223,38,'SOURCE CASE AND SEPARATE DIAGRAM ARITHMETIC',3.5,'#18344b','bold'))
 left=[f'Original reservation: 1200 x 1200 mm',f'Current {arm} reference: {rect[2]-rect[0]} x {rect[3]-rect[1]} mm',
 'MBCO-4E case: 770 x 645 x 610 mm','Fixed reference envelope: 805 x 740 x 610 mm','Left 200 / right 300 / rear 150 / door endpoint 505 mm',
 'Arithmetic rectangle: 1270 x 1300 mm','Original deficit: 70 width / 100 depth mm',
 'B extends reference only, not actual thermal or door sweep','Plan route start y1800; B ends y1600 (200 mm gap)','Existing fixture/route/wall overlap: all zero (rectangles only)',
 'Host and FL unspecified; no oven placed or supported','3-phase 200V, 4.5kW, switch 15A (source only)','Water 15A / drain 20A / exhaust 25A / mass 88kg',
 'Power, drainage, ventilation, heat, loading unknown','MBK-4 stand and MBKH-4E proofer not assigned support',
 'Use original MBCO-4E v0.1.1 raw only after visual/registration','Do not treat registered MIC-3A or SSC-05MSD as same oven']
 for i,t in enumerate(left): svg.append(tx(223,48+i*7,t,2.9))
 svg.append(tx(18,157,'BASE GEOMETRY: frozen source, 17 floor fixtures / 12 ceiling lights remain native',3.3,'#18344b','bold'))
 for i,t in enumerate(['Plan rectangle overlay excludes ceiling; actual overhead support/thermal clearance remains unknown.',
 'Open door diagram is an endpoint only. The combined rectangle is arithmetic, not a certified operating envelope.',
 'No stock quantity, vendor quote, support, physical fixture, utility routing or real construction approval.',
 'Manufacturer: https://www.maruzen-kitchen.co.jp/product/bakery-machine/bakery-oven/item-bakery_050/',
 'Drawing: https://www.epoch88.com/wp-content/item_spec/MBCO-4E%28L%29.pdf#page=1 (06916, Feb 2017)']):svg.append(tx(18,166+i*6,t,3))
 svg.append(tx(18,210,'Legend: grey = existing fixture / teal = source planning route / orange dashed = reservation / inner outline = raw reference',2.8))
 svg.append('<path d="M18 222h20m-20 -1v2m10 -2v2m10 -2v2" stroke="#263241" fill="none" stroke-width=".3"/>')
 svg.append(tx(18,227,'0                 1 m (1:50)',2.8));svg.append(tx(18,245,'Source: original native D and source plans exact SHA (see receipt). Not normal app CAD/JSON or JIS certification.',3))
 svg.append('</svg>')
 (out/(arm+'-planning-reference.svg')).write_text(''.join(svg)+'\n')
need(sha(nat)==s['nativeSha256'] and sha(pl)==s['planSha256'] and sha(rr)==s['currentRawReceiptSha256'],'source unchanged after docs')
proof={'terminal':'MUGI_BL024_ENLARGED_RESERVATION_ARITHMETIC_REFERENCE_PASS_ONLY','nativeSha256':s['nativeSha256'],'canonicalSha256':s['canonicalSha256'],'rawSHA':s['currentRawSha256'],'oldReservationMm':g['oldReservationMm'],'newReservationMm':g['proposedReservationMm'],'sourceCaseMm':g['nominalBodyMm'],'sourceClosedMm':g['fixedReferenceFootprintMm'],'staticResidualOldMm':[395,460],'sourceArithmeticShortfallOldMm':[70,100],'newRoutePlanGapMm':200,'overlaps':tests,'actualFloorFixtureRows':rows,'frozenBaseSvgSHA':baseSHA,'output':{f:sha(out/f) for f in ['A0-planning-reference.svg','B-planning-reference.svg']},'originalNativeUnchanged':True,'allAdmissions':o['admissions'],'scope':'separate planning-only native-source reference. No native write or product generated. No JIS or actual installation/operational claim.'}
(out/'receipt.json').write_text(json.dumps(proof,ensure_ascii=False,indent=2)+'\n')
