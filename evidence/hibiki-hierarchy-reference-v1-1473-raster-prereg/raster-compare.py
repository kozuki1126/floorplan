"""H1 actual SVG raster scope; fixed prereg masks and glyph margins, no PDF."""
from pathlib import Path as P
from lxml import etree as E
from PIL import Image,ImageDraw
import numpy as np,hashlib,json,sys,subprocess,re
D=P(sys.argv[1]);O=P(sys.argv[2]);PIN=P(__file__).resolve().parent/'prereg.json';H=lambda f:hashlib.sha256(f.read_bytes()).hexdigest();assert H(PIN)=='1c6fbf6fa0bb45878037ab165dec2c4e22bd114aaa9b9547eac2f536846c7a08';p=json.loads(PIN.read_bytes());assert not O.exists();r=json.loads((D/'independent.json').read_bytes());assert r['terminal']=='HIBIKI_H1_INDEPENDENT_SOURCE_REFERENCE_SCOPE_ONLY' and r['allOtherSvgNodesExact'] and r['ordinaryPrimaryHoldPreserved'] and r['continuationsExact2'];S=D/'source-v4-primary.svg';B=D/'reference-FP-01.svg';assert H(S)==p['sourceOriginalSHA256'] and H(B)==p['expectedReferenceSHA256'];O.mkdir()
def exact(s,x,y):assert s.count(x)==1 and x!=y;return s.replace(x,y,1)
def group(s,n):
 needle=f'<g data-zone-label="{n}"'.encode();assert s.count(needle)==1;start=s.index(needle);stop=s.index(b'</g>',start)+4;return s[start:stop]
a,b=S.read_bytes(),B.read_bytes();inv=exact(b,b[:b.index(b'>')+1],a[:a.index(b'>')+1]);
for n in [1,2,3,4,5,8,9]:inv=exact(inv,group(b,n),group(a,n))
oldstart=b'<line x1="878" y1="148" x2="1306" y2="148" stroke="#d4dad7"/>';newstart=b'<line x1="878" y1="145" x2="1306" y2="145" stroke="#d4dad7"/>';end=b'<line x1="870" y1="712" x2="1314" y2="712" stroke="#d4dad7"/>';assert a.count(oldstart)==b.count(newstart)==a.count(end)==b.count(end)==1;inv=exact(inv,b[b.index(newstart):b.index(end)],a[a.index(oldstart):a.index(end)]);assert inv==a;I=O/'inverse-source.svg';I.write_bytes(inv)
root=E.fromstring(b);texts=root.findall('.//{*}text');targets={}
for q in p['targets']:
 if 'sourceNumber'in q:groups=root.xpath('//*[@data-zone-label="'+str(q['sourceNumber'])+'"]');assert len(groups)==1;found=groups[0].xpath('./*[local-name()="text"]')
 else:found=root.xpath('//*[@data-role="hibiki-h1-index-line" and @data-h1-index-line="'+str(q['index'])+'"]')
 assert len(found)==1 and found[0].text==q['expected'] and 'id'not in found[0].attrib;targets[q['key']]={**q,'ordinal':texts.index(found[0])}
assert len(targets)==len({q['ordinal']for q in targets.values()})==22
matches=list(re.finditer(rb'<text(?=\s|>)[^>]*>',b));assert len(matches)==len(texts);qraw=b
for k,q in sorted(targets.items(),key=lambda v:v[1]['ordinal'],reverse=True):
 at=matches[q['ordinal']].start()+len(b'<text');qraw=qraw[:at]+b' id="q-h1-'+k.encode()+b'"'+qraw[at:]
back=qraw
for k in targets:
 token=b' id="q-h1-'+k.encode()+b'"';assert back.count(token)==1;back=back.replace(token,b'',1)
assert back==b;Q=O/'query-id-only.svg';Q.write_bytes(qraw);qt=E.fromstring(qraw)
for k,q in targets.items():found=qt.xpath('//*[@id="q-h1-'+k+'"]');assert len(found)==1 and found[0].text==q['expected']
cpu=re.search(r'^Cpus_allowed_list:\s*(\d+)',P('/proc/self/status').read_text(),re.M)[1]
def run(args,log):
 m=int(re.search(r'^MemAvailable:\s+(\d+) kB$',P('/proc/meminfo').read_text(),re.M)[1]);assert m>=4194304,'HOLD_BEFORE_RASTER_MEMORY_GATE'
 with log.open('xb')as f:ret=subprocess.run(['taskset','-c',cpu,*args],stdout=f,stderr=subprocess.STDOUT)
 assert ret.returncode==0;return m
def render(src,dst):
 m=run(['inkscape',str(src),'--export-type=png','--export-filename='+str(dst),'--export-width=1400','--export-height=990'],dst.with_suffix('.log'));im=Image.open(dst).convert('RGBA');assert im.size==(1400,990);return np.asarray(im),m
ims={};mem={}
for name,src in [('A0-original',S),('B-reference',B),('A1-inverse',I),('B-query-id-only',Q)]:ims[name],mem[name]=render(src,O/(name+'.png'))
A0,BC,A1,QI=(ims[k]for k in ('A0-original','B-reference','A1-inverse','B-query-id-only'));errors=[]
if not np.array_equal(A0,A1):errors.append('A0/A1 decoded inverse mismatch')
if not np.array_equal(BC,QI):errors.append('query-id copy decoded mismatch')
mask=np.zeros((990,1400),bool)
for x0,y0,x1,y1 in p['masks'].values():mask[y0:y1,x0:x1]=True
delta=np.any(A0!=BC,axis=2);inside=int((delta&mask).sum());outside=int((delta&~mask).sum())
if outside!=0:errors.append('outside fixed mask changed')
if inside<p['minimumInsideChangedPixels']:errors.append('no intended visual difference')
run(['inkscape',str(Q),'--query-all'],O/'query-all.log');scale=420*96/25.4/1400;boxes={}
for line in (O/'query-all.log').read_text().splitlines():
 if line.startswith('q-h1-'):
  key,*v=line.split(',');assert len(v)==4;x,y,w,h=[float(q)/scale for q in v];boxes[key[5:]]=[x,y,x+w,y+h]
assert set(boxes)==set(targets);metrics={};separators=[]
for k,q in targets.items():
 x0,y0,x1,y1=boxes[k];c=q['cell'];margin=min(x0-c[0],y0-c[1],c[2]-x1,c[3]-y1);metrics[k]={'actualGlyphBBoxSvg':boxes[k],'fixedCell':c,'actualMinInset':margin,'requiredMinInset':q['minimum'],'text':q['expected']}
 if margin<q['minimum']:errors.append(k+': glyph inset')
 if k.startswith('index-') and x1>878 and x0<1306:
  for sy in p['separatorY']:
   gap=sy-y1 if y1<=sy else y0-sy if y0>=sy else -min(sy-y0,y1-sy);separators.append(gap)
   if gap<p['minimumSeparatorGlyphClearanceSvg']:errors.append(k+': index divider clearance '+str(sy))
hist=P(p['priorV4OriginalPngPath']);assert H(hist)==p['priorV4OriginalPngSHA256'];histExact=bool(np.array_equal(A0,np.asarray(Image.open(hist).convert('RGBA'))))
canvas=Image.new('RGB',(1400,1040),'white');d=ImageDraw.Draw(canvas);d.text((10,10),'HIBIKI original V4 source SVG',fill='black');d.text((710,10),'HIBIKI H1 private hierarchy reference SVG',fill='black')
for j,im in enumerate((A0,BC)):
 src=Image.fromarray(im).convert('RGB');canvas.paste(src.resize((700,495),Image.Resampling.LANCZOS),(j*700,30));crop=src.crop((854,70,1330,712));canvas.paste(crop.resize((350,472),Image.Resampling.LANCZOS),(j*700+175,555))
canvas.save(O/'actual-before-after.png')
out={'terminal':'HIBIKI_H1_RASTER_FIXED_SCOPE_PASS_VISUAL_PENDING' if not errors else 'HIBIKI_H1_RASTER_FIXED_SCOPE_HOLD','errors':errors,'sourceSHA256':H(S),'referenceSHA256':H(B),'inverseExact':H(I)==H(S),'sourceIndependentSHA256':H(D/'independent.json'),'fixedMasks':p['masks'],'insideChangedPixels':inside,'outsideChangedPixels':outside,'A0A1DecodedExact':bool(np.array_equal(A0,A1)),'queryIdDecodedExact':bool(np.array_equal(BC,QI)),'historicalA0ExactDiagnostic':histExact,'actualGlyphCount':len(metrics),'glyphMetrics':metrics,'minPlanGlyphInset':min(v['actualMinInset']for k,v in metrics.items()if k.startswith('plan-')),'minIndexGlyphInset':min(v['actualMinInset']for k,v in metrics.items()if k.startswith('index-')),'minSeparatorClearanceSvg':min(separators),'renderMemAvailableKiB':mem,'pngSHA256':{k:H(O/(k+'.png'))for k in ims},'comparisonSHA256':H(O/'actual-before-after.png'),'continueSheetsExact2':True,'nativePdfProduced':False,'publicExport':False,'jisCertification':False,'physicalPrintTested':False,'visualReviewRequired':True};(O/'raster-receipt.json').write_text(json.dumps(out,ensure_ascii=False,indent=2)+'\n');print(out['terminal'],inside,outside,errors);assert not errors,errors
