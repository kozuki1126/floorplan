"""Independent audit of actual pure wall work envelope source evidence.
Uses analytic vector/rectangle clipping; no production geometry functions.
Writes a source-data schematic SVG only after all checks pass. No browser.
"""
import argparse,hashlib,json,math
from pathlib import Path
from xml.sax.saxutils import escape
p=argparse.ArgumentParser();p.add_argument('evidence',type=Path);a=p.parse_args();root=a.evidence.resolve()
sha=lambda f:hashlib.sha256(f.read_bytes()).hexdigest()
receipt=json.loads((root/'receipt.json').read_text());assert receipt['sourceHash']=='2176810c0a901373a201c7438592a52d139a98fe8f661f2a665e2908217b83c1' and receipt['sourceMutations']==0
cases={}
for tag,r in receipt['cases'].items():
 f=root/r['file'];assert sha(f)==r['sha256'];cases[tag]=json.loads(f.read_text())
expected={'overview','lease-inside-01','lease-touch','lease-outside-01','lease-outside','common-touch','common-overlap-01','beam-under-01','beam-touch','beam-overlap-01','diagonal','diagonal-reversed','notch','unknown-phase','invalid-wall','duplicate-id','other-level','standalone','invalid-context','duplicate-level'}
assert set(cases)==expected
checks={}
def ck(name,v):
 assert v,name
 checks[name]=True
def close(x,y,tol=1e-6):return isinstance(x,(int,float))and abs(x-y)<=tol
def xy(p):return(p['x'],p['y'])
def reconstruct(w):
 ax,ay=xy(w['start']);bx,by=xy(w['end']);dx,dy=bx-ax,by-ay;L=math.hypot(dx,dy)
 nx,ny=-dy/L*w['thickness']/2,dx/L*w['thickness']/2
 return [(ax+nx,ay+ny),(bx+nx,by+ny),(bx-nx,by-ny),(ax-nx,ay-ny)]
def area(points):return abs(sum(a[0]*b[1]-b[0]*a[1]for a,b in zip(points,points[1:]+points[:1])))/2 if len(points)>=3 else 0
def clip(points,axis,bound,sense):
 out=[]
 for a,b in zip(points,points[1:]+points[:1]):
  A=(a[axis]-bound)*sense>=0;B=(b[axis]-bound)*sense>=0
  if A:out.append(a)
  if A!=B:
   t=(bound-a[axis])/(b[axis]-a[axis]);out.append(tuple(a[i]+t*(b[i]-a[i]) for i in (0,1)))
 return out
def intersection_rect(points,rect):
 xmin,ymin,xmax,ymax=rect
 for axis,bound,sense in [(0,xmin,1),(0,xmax,-1),(1,ymin,1),(1,ymax,-1)]:
  if points:points=clip(points,axis,bound,sense)
 return area(points)
def rect_bounds(poly):
 xs,ys=zip(*map(xy,poly));return min(xs),min(ys),max(xs),max(ys)
def rows(tag):return cases[tag]['result']['rows']
def row(tag):return rows(tag)[0]
for tag,c in cases.items():
 r=c['result'];inp=c['input'];old=c['oldFixtureControl']
 ck(tag+' original empty fixture audit unchanged shape',old['rows']==[] and (old['state']!='reference-only' or old['scope']=='authored-fixture-footprints-and-fl-only'))
 ck(tag+' receipt state/rows',r['state']==receipt['cases'][tag]['state'] and len(r['rows'])==receipt['cases'][tag]['rows'])
 if r['state']!='reference-only':continue
 ck(tag+' source-only scope',r['scope']=='authored-wall-work-envelopes-only'and r['approval']=='not-assessed' and r['heightLimitsAssessed']is False and r['openingsSubtracted']is False)
 ck(tag+' rows order', [x['wallId']for x in r['rows']]==[w['id']for w in inp['walls']if w['levelId']==inp['activeLevelId']])
 for idx,v in enumerate(r['rows']):
  key=f'{tag}/{idx}';w=[w for w in inp['walls']if w['levelId']==inp['activeLevelId']][idx]
  ck(key+' no ownership/authorization',v['owner']=='unrecorded'and v['approval']==v['coordination']=='not-assessed'and v['locked']==w['locked'])
  if v['footprintM']is None:
   ck(key+' rejected or unknown',v['state']=='review-required'and v['sourceGeometry']is None and not v['intersections']and bool(v['reviewReasons']));continue
  points=reconstruct(w);calc=[xy(x)for x in v['footprintM']]
  ck(key+' independent corners',len(calc)==4 and all(close(x,u,1e-10)and close(y,z,1e-10) for (x,y),(u,z)in zip(points,calc)))
  z=v['sourceGeometry'];ck(key+' original centerline/length/thickness/FL',z['start']==w['start']and z['end']==w['end'] and close(z['lengthMm'],math.dist(xy(w['start']),xy(w['end']))*1000)and close(z['thicknessMm'],w['thickness']*1000)and close(z['bottomFlMm'],w['baseOffset']*1000)and close(z['topFlMm'],(w['baseOffset']+w['height'])*1000))
  cxs=inp['context']
  # Notched lease union analytical, all other inputs rectangular.
  lease_rects=[(0,0,8,3),(0,3,3,8),(5,3,8,8)]if tag=='notch'else [rect_bounds(cxs['vertices'])]
  outside=max(0,area(points)-sum(intersection_rect(points,b)for b in lease_rects))*1e6
  ck(key+' independent lease exterior area',close(v['lease']['outsideAreaMm2'],outside,1e-3))
  for k in ('common','fixed'):
   srcs=cxs['commonAreas'if k=='common'else'fixedReferences']
   ck(key+' '+k+' IDs',[x['referenceId']for x in v[k]]==[x['id']for x in srcs])
   for x,s in zip(v[k],srcs):
    expected_area=intersection_rect(points,rect_bounds(s['polygon']))*1e6
    ck(key+' '+s['id']+' independent area',close(x['overlapMm2'],expected_area,1e-3))
    if expected_area>1e-5:ck(key+' '+s['id']+' positive overlap',x['relation']=='overlap')
    if k=='fixed'and x['relation']!='separated':
     if s['bottomFlM']is None or s['topFlM']is None:ck(key+' '+s['id']+' unknown FL',x['vertical']=='unknown'and x['overlapFlMm']is None)
     else:
      overlap=min((w['baseOffset']+w['height'])*1000,s['topFlM']*1000)-max(w['baseOffset']*1000,s['bottomFlM']*1000)
      state='overlap'if overlap>1e-6 else 'separated'if overlap<-1e-6 else 'touching'
      ck(key+' '+s['id']+' independent FL relation',x['vertical']==state and close(x['overlapFlMm'],max(0,overlap)))
for tag,rel,area_value in [('lease-inside-01','inside',0),('lease-touch','touching',0),('lease-outside-01','crossing',200),('lease-outside','outside',240000),('notch','crossing',200000)]:
 ck(tag+' exact relation',row(tag)['lease']['relation']==rel and close(row(tag)['lease']['outsideAreaMm2'],area_value,1e-3))
ck('0.1mm inside edge',close(row('lease-inside-01')['lease']['edges'][1]['distanceMm'],.1))
ck('0.1mm common work envelope',row('common-touch')['common'][0]['relation']=='touching'and row('common-overlap-01')['common'][0]['relation']=='overlap'and close(row('common-overlap-01')['common'][0]['overlapMm2'],200,1e-3))
for tag,v,mm in [('beam-under-01','separated',0),('beam-touch','touching',0),('beam-overlap-01','overlap',.1)]:
 beam=row(tag)['fixed'][1];ck(tag+' explicit FL sequence',beam['vertical']==v and close(beam['overlapFlMm'],mm))
ck('diagonal reversal',all(close(x,y,1e-10)for a,b in zip(map(xy,row('diagonal')['footprintM']),map(xy,row('diagonal-reversed')['footprintM'][2:]+row('diagonal-reversed')['footprintM'][:2]))for x,y in zip(a,b)))
for tag in ['unknown-phase','invalid-wall','duplicate-id']:ck(tag+' no guessed geometry',row(tag)['sourceGeometry']is None and row(tag)['state']=='review-required')
for tag,state,reason in [('other-level','not-applicable','different-level'),('standalone','not-applicable','standalone'),('invalid-context','hold','invalid-context'),('duplicate-level','hold','invalid-level')]:
 ck(tag+' exact refusal',cases[tag]['result']=={'state':state,'reason':reason,'rows':[]})
ov=cases['overview'];rs=ov['result']['rows'];by={r['wallId']:r for r in rs}
ck('overview other level separate',ov['result']['otherLevelWallIds']==['other-floor'])
ck('overview demolish pillar envelope',by['demolish-pillar']['phase']=='demolish'and by['demolish-pillar']['fixed'][0]['vertical']=='overlap'and close(by['demolish-pillar']['fixed'][0]['overlapMm2'],120000,1e-3))
ck('overview shaft unknown',by['new-shaft']['fixed'][2]['vertical']=='unknown'and not by['new-shaft']['intersections'])
# A source-derived QA schematic, NOT an application screenshot or formal drawing.
# Fixed 1:80 display from original m units; 0.1mm differences listed numerically,
# not visibly inflated. Context/phase geometries come from audited receipt only.
def txt(x,y,s,size=14,fill='#243640',weight='400'):
 return f'<text x="{x}" y="{y}" font-size="{size}" fill="{fill}" font-weight="{weight}">{escape(str(s))}</text>'
X,Y,S=55,80,28
def poly(ps,fill,stroke,st=1,dash=''):
 points=' '.join(f'{X+p["x"]*S:.5f},{Y+p["y"]*S:.5f}'for p in ps)
 return f'<polygon points="{points}" fill="{fill}" stroke="{stroke}" stroke-width="{st}"'+(f' stroke-dasharray="{dash}"'if dash else'')+'/>'
svg=['<svg xmlns="http://www.w3.org/2000/svg" width="1024" height="630" viewBox="0 0 1024 630" font-family="Noto Sans CJK JP, sans-serif">','<rect width="1024" height="630" fill="#fbfcfd"/>',txt(34,32,'壁工事包絡・貸主条件の照合（合成QAデータ）',22,weight='700'),txt(34,55,'純ソース実測算術の可視化。画面・正式図面・施工・承認の認証ではありません。',13)]
context=ov['input']['context']
for c in context['commonAreas']:svg.extend([poly(c['polygon'],'#e5e8eb','#8596a4'),txt(66,443,'共用資料',14)])
svg.append(poly(context['vertices'],'#edf4f2','#435463',1.3))
for c in context['fixedReferences']:
 svg.append(poly(c['polygon'],'#d8e2ef','#446688',1.1,'4 2'if c['bottomFlM']is None else ''));pos=c['polygon'][0]
 svg.append(txt(X+pos['x']*S-2,Y+pos['y']*S-5,{'pillar':'柱','beam':'梁','shaft':'シャフト FL不明'}[c['id']],12))
styles={'existing':('#9eaaad','#4f5e66'),'new':('#2a9a83','#226e60'),'demolish':('#f5c0bc','#ae332e')}
for i,v in enumerate(rs,1):
 fill,stroke=styles[v['phase']];svg.append(poly(v['footprintM'],fill,stroke,.75,'4 2'if v['phase']=='demolish'else ''))
 pts=v['footprintM'];cx=sum(p['x']for p in pts)/4;cy=sum(p['y']for p in pts)/4
 svg.extend([f'<circle cx="{X+cx*S:.3f}" cy="{Y+cy*S:.3f}" r="10" fill="#fff" stroke="{stroke}" stroke-width="1.3"/>',f'<text x="{X+cx*S:.3f}" y="{Y+cy*S+4:.3f}" text-anchor="middle" font-size="11" fill="{stroke}" font-weight="700">{i}</text>'])
svg.extend([txt(55,548,'0',12),f'<path d="M55 532H111M55 527V537M111 527V537" stroke="#243640" stroke-width="2"/>',txt(96,548,'2m',12),txt(55,580,'既存＝灰　新設＝緑　撤去＝赤',13),txt(55,600,'借区画・共用は資料境界。壁所有は未記録。',12)])
svg.append(txt(340,92,'工事包絡の照合結果',19,weight='700'))
labels=['既存壁（ロック ≠ 権限）','撤去壁／貸主柱の包絡交差','新設壁／貸主境界を越える','新設壁／共用資料と重なる','新設壁／梁のFLと重なる','新設壁／シャフトFL不明']
answers=['該当交差なし（参考）','平面 120,000 mm²・FL 2,600 mm','外側面積 200 mm²（外面 +0.1mm）','平面 200 mm²（外面 +0.1mm）','FL 0.1 mm 重なり（平面交差あり）','高さ未確認・立体交差とは判定せず']
for i,(lab,ans)in enumerate(zip(labels,answers)):
 y=112+i*50
 svg.extend([f'<rect x="340" y="{y}" width="650" height="44" rx="5" fill="#eef2f6" stroke="#c9d4de"/>',txt(350,y+17,f'{i+1}  {lab}',14,weight='700'),txt(350,y+35,ans,13,'#435564')])
svg.extend([txt(340,440,'0.1mm境界判定を数値で表示（微小差の描画誇張なし）',16,weight='700'),txt(350,470,'壁外面： 7,999.9mm［内側］ → 8,000mm［接触］ → 8,000.1mm［越境］',14),txt(350,496,'梁FL： 2,799.9mm［離隔］ → 2,800mm［接触］ → 2,800.1mm［重複］',14),txt(350,523,'階基準FL 0。建物基準+4,250.5mmとは別。',13),txt(340,563,'開口は差し引かない全包絡・高さ制限未評価・数量/積算/配置は変更なし',13),txt(340,586,'施工、法令、貸主承認、構造、実体積は未判定。',13),'</svg>'])
svg_path=root/'wall-work-audit-schematic.svg';assert not svg_path.exists();svg_path.write_text('\n'.join(svg))
report={'pass':True,'scope':'independent analytic rectangle clipping/vector and FL checks; source-only synthetic evidence; schematic not public app screenshot or JIS sheet','checks':checks,'verifiedCaseCount':len(cases),'sourceReceiptSha256':sha(root/'receipt.json'),'schematicSha256':sha(svg_path),'schematic':svg_path.name}
f=root/'independent-audit.json';assert not f.exists();f.write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
print(json.dumps({'pass':True,'cases':len(cases),'checks':len(checks),'schematic':str(svg_path)},ensure_ascii=False))
