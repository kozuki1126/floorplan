#!/usr/bin/env python3
"""Independent actual HIBIKI schedule-only XML/source/bounds audit.
No raster/font measurement or primary drawing claim."""
import argparse,hashlib,json,math,re,traceback,xml.etree.ElementTree as ET
from pathlib import Path
INPUT='1b7fec7027a4beaf35c559b470f0f95e8a6090404cdaffeedb02930ed58a7ddd'
HOLD='製図表の収容不可：ゾーン表の続き図面が必要です（出力保留）'
NS='{http://www.w3.org/2000/svg}'
def sha(p):return hashlib.sha256(p.read_bytes()).hexdigest()
def text_width(s,size=14):
 return sum(size*(.34 if c in ' \t' else 1 if c=='\u3000' else .64 if re.fullmatch('[A-Z0-9]',c) else .56 if re.fullmatch('[a-z]',c) else .38 if c in ".,:;!?'\"\x60|/\\()[]{}+-=" else .68 if ' '<=c<='~' else 1)for c in s)
def source_area(z):
 pts=z.get('polygon') or [{'x':0,'y':0},{'x':z['width'],'y':0},{'x':z['width'],'y':z['depth']},{'x':0,'y':z['depth']}]
 xy=[(z['x']+p['x'],z['y']+p['y'])for p in pts]
 return abs(sum(x*v-y*u for (x,y),(u,v)in zip(xy,xy[1:]+xy[:1])))/2
def main():
 ap=argparse.ArgumentParser();ap.add_argument('--actual',type=Path,required=True);ap.add_argument('--native',type=Path,required=True);ap.add_argument('--out',type=Path,required=True);a=ap.parse_args()
 assert a.out.resolve().is_relative_to(Path('/tmp'))and not a.out.exists()
 r={'terminal':'HOLD','checks':[],'scope':'actual standalone reference schedule SVG XML, source rows and deterministic text bounds, not actual raster/font visual review, primary plan, complete drawing set, CAD/JIS/physical certification'}
 def save():a.out.write_text(json.dumps(r,ensure_ascii=False,indent=2)+'\n')
 def ck(n,v):r['checks'].append({'name':n,'pass':bool(v)});save();assert v,n
 save()
 try:
  p=a.actual;rc=json.loads((p/'receipt.json').read_bytes());r['workerReceiptSHA']=sha(p/'receipt.json')
  ck('exact actual worker terminal and source pin',rc['terminal']=='CONTINUATION_SCHEDULE_SVG_RAW_ONLY_PENDING_INDEPENDENT'and rc['source']in [[1281,'a9cd27aa6aa2f4a0e06f8971ec8c840ed967e6848cec2973a9af3234e3251853'],[1284,'e48943333648f2e245fd432933d96ab05deb106b714e3ad7eba16de1079ecaeb']]and rc['sourceInputSHA']==INPUT and sha(a.native)==INPUT)
  d=json.loads(a.native.read_bytes());m=json.loads((p/'schedule-manifest.json').read_bytes())
  ck('source and scope exact',m['source']['projectId']==d['project']['id']and m['source']['levelId']=='level_ground'and m['source']['documentSHA256']==rc['canonicalSourceSHA']and m['source']['revision']==d['updatedAt']and m['primaryPlanRendered']is m['drawingSetComplete']is m['physicalAdmission']is m['jisCertification']is False)
  expected={'schedule-manifest.json','A0-ordinary.dxf','A1-ordinary.dxf'}|{s['filename']for s in m['sheets']};ck('actual output identity complete and no primary plan file',set(rc['outputs'])==expected)
  for name in sorted(expected):
   e=rc['outputs'][name];ck('actual raw exact '+name,sha(p/name)==e['sha256']and(p/name).stat().st_size==e['bytes'])
  ck('ordinary legacy A0/A1 same literal HOLD and DXF bytes exact',rc['ordinaryA0Hold']==rc['ordinaryA1Hold']==HOLD and(p/'A0-ordinary.dxf').read_bytes()==(p/'A1-ordinary.dxf').read_bytes())
  rows=m['rows'];zr=[q for q in rows if q['role']=='zone-native'];op=[q for q in rows if q['role']=='opening-native'];derived=[q for q in rows if q['role']=='opening-derived-reference']
  ck('all9 native zone and7 authored opening rows exact order, derived distinct',len(zr)==9 and len(op)==7 and [x['id']for x in d['zones']]==[x['sourceId']for x in zr]and[x['id']for x in d['openings']]==[x['sourceId']for x in op]and len(rows)==len(zr)+len(op)+len(derived)and len({q['rowId']for q in rows})==len(rows)and not{q['sourceId']for q in derived}&{q['sourceId']for q in op})
  ck('manifest source counts match native and separately derived',m['counts']=={'nativeZones':9,'nativeOpenings':7,'derivedOpeningReferences':len(derived)})
  zones={z['id']:z for z in d['zones']};walls={w['id']:w for w in d['walls']};opens={o['id']:o for o in d['openings']}
  for q in zr:
   z=zones[q['sourceId']];s=q['source'];ck('native zone raw source '+z['id'],s['name']==z['name']and s['kind']==z['kind']and s['widthM']==z['width']and s['depthM']==z['depth']and abs(s['areaM2']-source_area(z))<=1e-9 and s['polygon']==z.get('polygon')and q['sourceText'][0].endswith(z['name']))
  for q in op:
   o=opens[q['sourceId']];s=q['source'];ck('native opening raw source '+o['id'],s['name']==o['name']and s['kind']==o['kind']and s['hostWallId']==o['hostWallId']and s['hostWallName']==walls[o['hostWallId']]['name']and [s[k]for k in ['offsetM','widthM','heightM','sillHeightM','operation','handing','leafCount','opensToward']]==[o.get(k)for k in ['offset','width','height','sillHeight','operation','handing','leafCount','opensToward']]and q['sourceText'][0]=='正本開口 · '+o['name'])
  for q in derived:ck('derived reference role distinct '+q['sourceId'],q['source']['zoneId']in zones and q['sourceText'][0].startswith('計画由来参考（正本開口なし） · '))
  ck('crossreference IDs/ordered sheets exact',m['primary']['sheetNumber']=='A-01'and m['primary']['crossreferences']==[{k:s[k]for k in ('sheetId','sheetNumber','kind')}for s in m['sheets']])
  found=[];max_width=0.;all_lines=0;level=next(x for x in d['levels']if x['id']==m['source']['levelId'])
  for ix,sheet in enumerate(m['sheets']):
   filename=sheet['filename'];ck('sheet filename and raw source SHA '+filename,re.fullmatch(r'A-01-[ZO]\d{2,3}\.svg',filename)is not None and sha(p/filename)==sheet['sha256']and(p/filename).stat().st_size==sheet['bytes'])
   root=ET.fromstring((p/filename).read_bytes());ck('A3 NTS/schedule-only identity '+filename,root.tag==NS+'svg' and[ root.get(k)for k in ('width','height','viewBox','data-sheet-id','data-sheet-number','data-schedule-kind','data-source-document-sha256','data-level-id','data-scale-label','data-primary-plan-rendered','data-drawing-set-complete')]==['420mm','297mm','0 0 1400 990',sheet['sheetId'],sheet['sheetNumber'],sheet['kind'],m['source']['documentSHA256'],level['id'],'NTS','false','false'])
   ck('no geometry/clip/scale/external content '+filename,all(el.tag.split('}')[-1]in {'svg','g','rect','text','line'}and not any(k.split('}')[-1]in {'transform','textLength','lengthAdjust','clip-path','href','style','display','visibility'}for k in el.attrib)for el in root.iter()))
   header=next(e for e in root if e.get('data-role')=='continuation-header')
   project=''.join(e.text or '' for e in header if e.get('data-role')=='project-title-line')
   level_text=''.join(e.text or '' for e in header if e.get('data-role')=='level-title-line')
   ck('full source project/level text preserved '+filename,project=='店舗：'+d['project']['name']and level_text=='対象階：'+level['name'])
   for e in header:
    if e.tag!=NS+'text':continue
    size=float(e.get('font-size'));x=float(e.get('x'));y=float(e.get('y'));w=text_width(e.text or '',size)
    ck('header text bounds '+filename+':'+(e.text or '')[:16],size>=14 and y-size>=0 and y+size*.3<140 and (x-w>=70-1e-8 if e.get('text-anchor')=='end'else x+w<=1330+1e-8)and (x-w>=718-1e-8 if e.get('text-anchor')=='end'else x+w<=682+1e-8))
   groups=[e for e in root if e.get('data-role')=='continuation-row']
   srows=[q for q in rows if q['sheetId']==sheet['sheetId']]
   ck('sheet rows exact ordered identity '+filename,[g.get('data-row-id')for g in groups]==sheet['rowIds']==[q['rowId']for q in srows])
   last=[140.,140.]
   for g,q in zip(groups,srows):
    col=int(g.get('data-column'));x=float(g.get('data-row-x'));y=float(g.get('data-row-y'));w=float(g.get('data-row-width'));h=float(g.get('data-row-height'))
    ck('row rectangle and ordered nonoverlap '+q['sourceId'],col in (0,1)and col==q['column']and x==70+col*648 and y==q['y']and h==q['height']and w==612 and y>=last[col]and y+h<=835 and g.get('data-source-id')==q['sourceId']and g.get('data-source-role')==q['role'])
    last[col]=y+h;rects=[e for e in g if e.tag==NS+'rect'];assert len(rects)==1
    ck('row actual rectangle matches layout '+q['sourceId'],[float(rects[0].get(k))for k in ('x','y','width','height')]==[x,y,w,h])
    lines=[e for e in g if e.get('data-role')=='continuation-row-line'];expected=[(gi,li,t)for gi,group in enumerate(q['lines'])for li,t in enumerate(group)]
    ck('all exact unabridged row text groups '+q['sourceId'],[(int(e.get('data-group-index')),int(e.get('data-line-index')),e.text or '')for e in lines]==expected and [''.join(group)for group in q['lines']]==q['sourceText'])
    ck('actual row height and line count '+q['sourceId'],h==max(38,len(lines)*17+12))
    for n,e in enumerate(lines):
     size=float(e.get('font-size'));xx=float(e.get('x'));yy=float(e.get('y'));width=text_width(e.text or '',size);max_width=max(max_width,width);all_lines+=1
     ck('row line width/no shrink and bounds '+q['sourceId']+':'+str(n),size==14 and xx==x+17 and yy==y+20+n*17 and yy-size>=y and yy+4<=y+h and width<=578+1e-8 and xx+width<=x+w-17+1e-8 and e.get('{http://www.w3.org/XML/1998/namespace}space')=='preserve')
    found.append(q['rowId'])
   footer=next(e for e in root if e.get('data-role')=='continuation-footer')
   for e in footer:
    if e.tag==NS+'text':
     size=float(e.get('font-size'));x=float(e.get('x'));y=float(e.get('y'));width=text_width(e.text or '',size)
     ck('footer independent text bounds '+filename,size==14 and y-size>835 and y+4<990 and(x-width>=70 if e.get('text-anchor')=='end'else x+width<=1330))
  ck('all actual rows exactly once in all schedule sheets',found==[q['rowId']for q in rows]and len(found)==len(set(found)))
  r['actual']={'sheets':len(m['sheets']),'nativeZoneRows':len(zr),'nativeOpeningRows':len(op),'derivedReferenceRows':len(derived),'textLines':all_lines,'maxDeterministicRowTextWidthSvgUnits':max_width,'fontSvgUnits':14,'paperMm':[420,297],'ordinaryLegacySvgHoldPreserved':True,'ordinaryDxfByteExact':True}
  r['terminal']='CONTINUATION_SCHEDULE_SVG_SOURCE_ROW_AND_BOUNDS_PASS_ONLY';save();return 0
 except Exception as e:r['failure']=str(e);r['traceback']=traceback.format_exc();save();return 1
if __name__=='__main__':raise SystemExit(main())
