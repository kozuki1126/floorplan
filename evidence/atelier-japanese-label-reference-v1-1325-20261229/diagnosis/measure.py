from pathlib import Path as P
from lxml import etree as E
import subprocess,json
D=P('/tmp/atelier-japanese-label-v1-diagnosis');A=P('/tmp/atelier-p01-nearby-tag-v1-actual');N={'s':'http://www.w3.org/2000/svg'};F=420*96/25.4/1400
m={
 'passage':('//s:text[@data-role="passage-label"]','OPEN','開放'),
 'facade1':('//s:text[@data-role="facade-design-label"]','FACADE 10 BAY · GL 68% · 8400mm','正面 10区画｜目標ガラス率68%｜幅8400mm'),
 'facade2':('//s:text[@data-role="facade-material-signage-schedule"]','MATERIAL warm-stone · GLASS clear-low-e · SIGN ATELIER 8.4 · halo · H420mm','外装 暖色石調（仮）｜透明Low-E（仮）｜サイン ATELIER 8.4 背面発光 文字高420mm'),
 'zones':('//s:text[normalize-space(.)="7 ZONES"]','7 ZONES','7件'),
 'opening-header':('//s:text[contains(.,"建具表　MARK")]','建具表　MARK / 名称・種別 / W×H / 壁端位置 / 仕様','建具表　記号／名称・種別／幅×高／壁端位置／仕様'),
 'p01-line2':('//s:text[@data-opening-schedule-row="P01"]/s:tspan[2]','OPEN','扉なし'),
 'w01-line2':('//s:text[@data-opening-schedule-row="W01"]/s:tspan[2]','@1500 / SL200 FIX','@1500／窓下端高200・固定窓'),
 'w02-line2':('//s:text[@data-opening-schedule-row="W02"]/s:tspan[2]','@6900 / SL200 FIX','@6900／窓下端高200・固定窓'),
 'vertical-header':('//s:text[contains(.,"垂直動線表 MARK")]','垂直動線表 MARK/種別・名称/外形W×D/施工仕様','垂直動線 記号・種別・名称／外寸幅×奥行／施工仕様'),
 'ceiling-header':('//s:text[contains(.,"天井表　MARK")]','天井表　MARK / 名称 / レベル / 厚さ','天井表　記号／名称／レベル／厚さ'),
}
out={}
for arm in ('a0','b'):
 for case in ('source','hypothesis'):
  t=E.parse(str(A/(arm+'-reference.svg')))
  for k,(q,o,r) in m.items():
   z=t.xpath(q,namespaces=N);assert len(z)==1,(k,len(z));n=z[0];assert n.text==o,(k,n.text,o);n.set('id','q-'+k)
   if case=='hypothesis':
    n.text=r
    if k=='passage':n.set('y','564');n.set('transform','rotate(0 487 564)')
  extras={'P01-line1':'//s:text[@data-opening-schedule-row="P01"]/s:tspan[1]','W01-line1':'//s:text[@data-opening-schedule-row="W01"]/s:tspan[1]','W02-line1':'//s:text[@data-opening-schedule-row="W02"]/s:tspan[1]','street':'//s:text[@data-role="street-label"]','dimension':'//s:text[@data-role="frontage-dimension"]','p01-tag':'//*[@data-opening-tag="P01"]','p01-leader':'//*[@data-opening-tag-leader="P01"]','zone7-card':'//*[@data-zone-label="7"]/s:rect','zone7-leader':'//*[@data-zone-leader="7"]','w01-tag':'//*[@data-opening-tag="W01"]','w02-tag':'//*[@data-opening-tag="W02"]','zones-heading':'//s:text[normalize-space(.)="ゾーン表"]','vertical-empty':'//s:text[normalize-space(.)="垂直動線なし"]','ceiling-line1':'//s:text[@data-ceiling-schedule-row="C01"]/s:tspan[1]'}
  for k,q in extras.items():
   a=t.xpath(q,namespaces=N);assert len(a)==1,(k,len(a));a[0].set('id','q-'+k)
  p=D/(arm+'-'+case+'-query.svg');t.write(str(p),encoding='utf-8')
  raw=subprocess.check_output(['inkscape',str(p),'--query-all'],stderr=subprocess.STDOUT,text=True);(D/(arm+'-'+case+'-query.log')).write_text(raw)
  r={}
  for l in raw.splitlines():
   if l.startswith('q-'):
    k,*v=l.split(',');x,y,w,h=[float(v)/F for v in v];r[k[2:]]=[x,y,x+w,y+h]
  assert set(r)==set(m)|set(extras)
  out[arm+'-'+case]=r
assert all(out['a0-source'][k]==out['b-source'][k] and out['a0-hypothesis'][k]==out['b-hypothesis'][k] for k in m)
(D/'glyph-query.json').write_text(json.dumps(out,ensure_ascii=False,indent=2)+'\n')
(D/'display-mapping.json').write_text(json.dumps({k:{'xpath':q,'source':o,'display':r}for k,(q,o,r)in m.items()},ensure_ascii=False,indent=2)+'\n')
for k in m:print(k,'OLD',out['a0-source'][k],'NEW',out['a0-hypothesis'][k])
