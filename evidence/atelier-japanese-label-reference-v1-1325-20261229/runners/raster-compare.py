"""Independent actual Japanese-label scope, fixed measured union; glyph fit and source semantics."""
from pathlib import Path as P
import hashlib,json,re,subprocess,math,sys
import numpy as np
from PIL import Image
from lxml import etree as E
OUT=P('/tmp/atelier-japanese-label-v1-actual');UP=P('/tmp/atelier-p01-nearby-tag-v1-actual')
N={'s':'http://www.w3.org/2000/svg'};H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest();F=420*96/25.4/1400
MASKS={'passage':[464,553,509,575],'facade1':[339,627,635,649],'facade2':[213,649,761,671],'zones':[1256,87,1316,105],'opening-header':[968,467,1308,485],'p01-line2':[968,539,1013,557],'w01-line2':[968,571,1167,589],'w02-line2':[968,603,1167,621],'vertical-header':[968,640,1305,658],'ceiling-header':[968,704,1205,722]}
M={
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
EX={'P01-line1':'//s:text[@data-opening-schedule-row="P01"]/s:tspan[1]','W01-line1':'//s:text[@data-opening-schedule-row="W01"]/s:tspan[1]','W02-line1':'//s:text[@data-opening-schedule-row="W02"]/s:tspan[1]','street':'//s:text[@data-role="street-label"]','dimension':'//s:text[@data-role="frontage-dimension"]','p01-tag':'//*[@data-opening-tag="P01"]','p01-leader':'//*[@data-opening-tag-leader="P01"]','zone7-card':'//*[@data-zone-label="7"]/s:rect','zone7-leader':'//*[@data-zone-leader="7"]','w01-tag':'//*[@data-opening-tag="W01"]','w02-tag':'//*[@data-opening-tag="W02"]','zones-heading':'//s:text[normalize-space(.)="ゾーン表"]','vertical-empty':'//s:text[normalize-space(.)="垂直動線なし"]','ceiling-line1':'//s:text[@data-ceiling-schedule-row="C01"]/s:tspan[1]'}
Q=OUT/'raster-receipt.json';assert not Q.exists()
receipt=json.loads((OUT/'adapter-receipt.json').read_bytes());assert receipt['terminal']=='EXACT_JAPANESE_LABEL_SOURCE_ADAPTER_A0_B_A1_ONLY'
cmdprefix=['taskset','-c',re.search(r'^Cpus_allowed_list:\s*(\d+)',P('/proc/self/status').read_text(),re.M).group(1)]
def run(args,log):
 with log.open('xb')as f:cp=subprocess.run(cmdprefix+args,stdout=f,stderr=subprocess.STDOUT)
 assert cp.returncode==0,(args,cp.returncode);return log.read_text()
def png(src,dst):
 assert not dst.exists();run(['inkscape',str(src),'--export-type=png','--export-filename='+str(dst),'--export-width=1400','--export-height=990'],dst.with_suffix('.log'))
 with Image.open(dst)as im:assert im.size==(1400,990);return np.array(im.convert('RGBA'))
def parse(p):return E.parse(str(p),E.XMLParser(resolve_entities=False,no_network=True))
def xp(t,q):return t.xpath(q,namespaces=N)
def one(t,q):
 a=xp(t,q);assert len(a)==1,(q,len(a));return a[0]
def canon(n):return E.tostring(n,method='c14n',with_comments=True)
def roi(im,b):x,y,X,Y=b;return im[y:Y,x:X]
def sel(t,k,candidate):
 q,old,new=M[k]
 if candidate:
  # Source attributes localize uniquely by visible text, except the passage's OPEN source shared with schedule.
  a=xp(t,'//*[@data-reference-visible-text="'+new+'"]');assert len(a)==1,(k,len(a));n=a[0];assert n.text==new and n.get('data-source-display-text')==old
 else:n=one(t,q);assert n.text==old
 return n
def bbox(p,role,candidate):
 t=parse(p)
 for k in M:sel(t,k,candidate).set('id','q-'+k)
 for k,q in EX.items():one(t,q).set('id','q-'+k)
 path=OUT/(role+'-glyph-query.svg');assert not path.exists();t.write(str(path),encoding='utf-8')
 raw=run(['inkscape',str(path),'--query-all'],OUT/(role+'-glyph-query.log'));o={}
 for l in raw.splitlines():
  if l.startswith('q-'):
   k,*v=l.split(',');x,y,w,h=[float(q)/F for q in v];o[k[2:]]=[x,y,x+w,y+h]
 assert set(o)==set(M)|set(EX);return o
def srcchecks(a,b,c,manifest):
 # Every geometry primitive, tag/leader/zone label, dimensions and warning remain exact.
 for q in ['//s:rect','//s:path','//s:line','//s:polygon','//s:circle','//*[@data-opening-tag]','//*[@data-opening-tag-leader]','//*[@data-zone-label]','//*[@data-zone-leader]','//s:g[@data-role="overall-dimensions"]','//s:text[@data-role="title-kallax-anchoring-warning"]','//s:metadata[@data-role="facade-material-signage-schedule"]']:
  x,y=xp(a,q),xp(b,q);assert len(x)==len(y)>0 and [canon(z)for z in x]==[canon(z)for z in y],q
 for k in M:
  x=sel(a,k,False);y=sel(b,k,True);assert x.get('font-size')==y.get('font-size')
  if k=='passage':assert x.get('y')=='567' and y.get('y')=='564' and y.get('data-source-display-y')=='567'
  else:assert x.get('x')==y.get('x') and x.get('y')==y.get('y')
  if k.endswith('line2'):
   assert x.get('data-line-text')==y.get('data-line-text') and x.get('data-estimated-width')==y.get('data-estimated-width') and y.get('data-estimated-width-basis')=='source-original-only'
   assert x.getparent().get('data-source-text')==y.getparent().get('data-source-text')
 # Exclude only ten authorized target nodes and their ancestor text wrappers, preserve all other visible text.
 targetsA={sel(a,k,False)for k in M};targetsB={sel(b,k,True)for k in M}
 def rest(t,targets):return [canon(n)for n in xp(t,'//s:text')if n not in targets and not any(x in targets for x in n.iterdescendants())]
 assert rest(a,targetsA)==rest(b,targetsB)
 m=json.loads(one(b,'//s:metadata[@data-role="private-japanese-label-source-map"]').text);assert m==manifest and len(m['mapping'])==10
 f=c['project']['facade'];v=m['sourceSemantics']['facade']
 for x in ('targetGlazingRatio','materialPreset','glassType','signText','signIllumination'):assert f[x]==v[x]
 assert f['signLetterHeight']==v['signLetterHeightM']==.42 and c['project']['frontage']*1000==v['widthMm']==8400
 for o in m['sourceSemantics']['openings']:
  x=next(k for k in c['openings']if k['id']==o['id'])
  for k in ('hostWallId','kind','operation'):assert x[k]==o[k]
  for k in ('width','height','offset','sillHeight'):assert x[k]==o[k+'M']
 assert len(c['zones'])==m['sourceSemantics']['zones']==7 and not m['physicalAdmission']
def dist(a,b):return math.hypot(max(a[0]-b[2],b[0]-a[2],0),max(a[1]-b[3],b[1]-a[3],0))
mask=np.zeros((990,1400),dtype=bool)
for x,y,X,Y in MASKS.values():mask[y:Y,x:X]=True
results={};errors=[];images={}
for arm in ('a0','b','a1'):
 try:
  src=OUT/(arm+'-upstream.svg');ref=OUT/(arm+'-reference.svg');inv=OUT/(arm+'-inverse.svg');can=OUT/(arm+'-canonical.json')
  rr=receipt['arms'][arm];assert H(src)==H(inv)==H(UP/(arm+'-reference.svg'))==rr['sourceNearbyTagSHA256'] and src.read_bytes()==inv.read_bytes()
  assert H(can)==H(UP/(arm+'-canonical.json'))==rr['sourceCanonicalSHA256'];assert H(ref)==rr['outputSHA256']
  manifest=json.loads((OUT/(arm+'-localization-source-map.json')).read_bytes());srcchecks(parse(src),parse(ref),json.loads(can.read_bytes()),manifest)
  pa=png(src,OUT/(arm+'-upstream.png'));pb=png(ref,OUT/(arm+'-reference.png'));pi=png(inv,OUT/(arm+'-inverse.png'))
  with Image.open(UP/(arm+'-reference.png'))as h:assert np.array_equal(pa,np.array(h.convert('RGBA'))),'historical P01 nearby decoded HOLD'
  assert np.array_equal(pa,pi)
  d=np.any(pa!=pb,axis=2);assert not np.any(d[~mask]),'outside fixed measured glyph unions changed'
  each={k:int(roi(d,v).sum())for k,v in MASKS.items()};assert min(each.values())>0
  ga=bbox(src,arm+'-upstream',False);gb=bbox(ref,arm+'-reference',True)
  for k in EX:assert np.max(np.abs(np.array(ga[k])-gb[k]))<.02,(k,ga[k],gb[k])
  for k,r in MASKS.items():
   for box in (ga[k],gb[k]):assert r[0]<=box[0] and r[1]<=box[1] and box[2]<=r[2] and box[3]<=r[3],(k,r,box)
  h=gb['passage'];g=gb
  margins={'passageToP01LeaderHalo':576.8-2.5-h[3],'passageToP01Tag':dist(h,g['p01-tag']),'passageToZone7Card':dist(h,g['zone7-card']),'passageToZone7LeaderOrAnchor':h[1]-(551.2 if arm=='b'else g['zone7-leader'][3]),'facade1ToWidthGlyph':g['facade1'][1]-g['dimension'][3],'facade1ToW01Tag':dist(g['facade1'],g['w01-tag']),'facade1ToW02Tag':dist(g['facade1'],g['w02-tag']),'facade2ToFacade1':g['facade2'][1]-g['facade1'][3],'streetToFacade2':g['street'][1]-g['facade2'][3],'openingHeaderRight':1313.5-g['opening-header'][2],'verticalHeaderRight':1313.5-g['vertical-header'][2],'ceilingHeaderRight':1313.5-g['ceiling-header'][2],'p01Line1ToLine2':g['p01-line2'][1]-g['P01-line1'][3],'p01Line2ToW01Line1':g['W01-line1'][1]-g['p01-line2'][3],'w01Line1ToLine2':g['w01-line2'][1]-g['W01-line1'][3],'w01Line2ToW02Line1':g['W02-line1'][1]-g['w01-line2'][3],'w02Line1ToLine2':g['w02-line2'][1]-g['W02-line1'][3],'verticalHeaderToEmpty':g['vertical-empty'][1]-g['vertical-header'][3],'ceilingHeaderToLine1':g['ceiling-line1'][1]-g['ceiling-header'][3]}
  assert min(margins.values())>=1.5,('glyph clearance HOLD',margins)
  results[arm]={'terminal':'PASS_SCOPED_ACTUAL','outsideChanged':0,'insideChanged':int(d[mask].sum()),'labelRoiChanges':each,'glyphsUpstream':ga,'glyphsReference':gb,'marginsSVG':margins,'minMarginSVG':min(margins.values()),'historicalDecodedExact':True,'inverseRawAndPixelExact':True,'sourceGeometrySafetyAndMachineMapExact':True};images[arm]=pb
 except Exception as e:errors.append([arm,type(e).__name__,str(e)]);results[arm]={'terminal':'HOLD','message':repr(e)}
if not errors:assert np.array_equal(images['a0'],images['a1'])
out={'terminal':'ATELIER_JAPANESE_LABEL_SCOPED_ACTUAL_PASS_ONLY'if not errors else'HOLD','source':receipt['sourceSHA'],'fixedMaskUnionHalfOpen':MASKS,'outsideChangedTolerance':0,'glyphMarginThresholdSVG':1.5,'results':results,'errors':errors,'wholeVisualReviewRequired':True,'adoption':False,'publicExport':False,'physicalAdmission':False,'jisCertification':False}
with Q.open('x')as f:json.dump(out,f,ensure_ascii=False,indent=2);f.write('\n')
print(out['terminal']);sys.exit(bool(errors))
