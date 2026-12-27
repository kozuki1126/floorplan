"""Independent SHELL1 source/XML/PDF/300+600dpi oracle. No browser/build.
Usage: python audit.py OUT KEY. The browser runner retains raw artifacts first."""
from pathlib import Path
import sys, json, zlib, hashlib, re, math, xml.etree.ElementTree as ET
import numpy as np, fitz
from PIL import Image
P=Path(sys.argv[1]); KEY=sys.argv[2]; E=json.loads((P/'evidence.json').read_text())
W,H=3360,2376; MM=25.4/72
PIN={'dwp-50':'487106896679dd65cb8fd780713a99d7e8a4bc54aafc5492cdb6b24ca20bd44f','dwp-100':'c8b04a6edcba7b68a292088a7c56c568abbcc9bd5ffc55f8e9804926c9c0a6e2','e01':'c4d17b68f98119f04a4dc83938c0f4af933838680a08829dd023b6df71cccbc8'}
EXPECTED={'dwp-50':(50,[(86.1,77.5),(206.1,77.5),(206.1,177.5),(86.1,177.5)]),'dwp-100':(100,[(106.1,67.5),(186.1,67.5),(186.1,187.5),(106.1,187.5)]),'oblique':(100,[(106.1,67.5),(166.1,67.5),(186.1,117.5),(156.1,177.5),(106.1,147.5)])}
def req(v,m):
 if not v:raise AssertionError(m)
def h(v):return hashlib.sha256(v).hexdigest()
def read(n):return (P/n).read_bytes()
def close(a,b,tol=1e-6):return np.shape(a)==np.shape(b) and np.max(np.abs(np.asarray(a)-np.asarray(b)))<=tol
def one(xs,m):
 xs=list(xs);req(len(xs)==1,'unique '+m);return xs[0]
def xy(v):return (v['x'],v['y'])
def loc(n):return n.tag.split('}')[-1]
NEG=KEY.startswith('negative-');NAME=KEY[9:] if NEG else KEY
R={'case':KEY,'scope':'independent parser, no app/ordinary/AOP3 certification','outcome':'HOLD'}
doc=json.loads(read('source.json'));src=ET.fromstring(read('source.svg'));a=src.attrib
req((P/'prepared-source.json').read_bytes()==read('source.json') and (P/'prepared-source.svg').read_bytes()==read('source.svg'),'pre-run exact input')
if NAME!='oblique':
 original=read('original-source.json');req(h(original)==PIN[NAME],'immutable fixture bytes');o=json.loads(original)
 if NEG:req(doc==o,'negative source original document unchanged')
 else:
  o['project']['id']='shell1-'+NAME+'-n';o['project']['name']='SHELL1 annotation-off reference '+NAME;o['viewSettings']['layers']['annotations']=False
  req(doc==o,'explicit isolated clone only ID/name/annotation flag')
req(a['width']=='420mm' and a['height']=='297mm' and a['viewBox']=='0 0 1400 990' and a['data-scale-mode']=='jis' and a['data-dimension-unit']=='mm','physical source A3')
req(a['data-project-id']==doc['project']['id'] and a['data-level-id']==doc['levels'][0]['id'] and a['data-document-revision']==doc['updatedAt'],'source identity')
if NEG and NAME=='e01':
 req(E['outcome']=='EXPECTED_HOLD' and re.search('segmented|unique shell',E['reason']) and any(n.get('data-role')=='storefront-shell-outline' for n in src.iter()) and not any(n.get('data-role')=='footprint-shell-outline' for n in src.iter()),'derived E01 segmented source HOLD')
 req(not list(P.glob('*.pdf')),'negative must not deliver PDF');R.update(outcome='PASS_EXPECTED_SEGMENTED_HOLD',sourceSha=h(read('source.svg')))
 (P/'audit.json').write_text(json.dumps(R,indent=2)+'\n');print(json.dumps(R));sys.exit(0)
target=one((n for n in src.iter() if n.get('data-role')=='footprint-shell-outline'),'shell outline')
d=target.get('d');req(target in list(src) and loc(target)=='path' and target.attrib=={'data-role':'footprint-shell-outline','d':d,'fill':'none','fill-rule':'evenodd','stroke':'#2d3936','stroke-width':'3','stroke-linejoin':'round'},'literal closed native source')
f=one((n for n in src.iter() if n.get('data-role')=='footprint-floor'),'floor');c=one((n for n in src.iter() if n.get('id')=='plan-shell-clip'),'clip')
req(f.get('d')==d and len(c)==1 and c[0].get('d')==d,'floor/clip same path')
words=d.split(' ');req(words[-1]=='Z' and (len(words)-1)%3==0 and len(words)>=10,'exact M/L/Z words')
n=(len(words)-1)//3;req(all(words[i*3]==('M' if i==0 else 'L') for i in range(n)),'exact source command order')
v=np.array([(float(words[3*i+1]),float(words[3*i+2])) for i in range(n)]);paper=v*.3
fp=doc['project']['footprint'];req(fp['schemaVersion']==4 and not fp['levelOverrides'] and len(fp['base']['regions'])==1 and not fp['base']['regions'][0]['holes'],'one authoritative source outer')
ring=np.array([xy(q) for q in fp['base']['regions'][0]['outer']['points']]);den=int(a['data-scale-denominator']);k=1000/den/.3
req(n==len(ring) and close(v,v[0]-ring[0]*k+ring*k),'source geometry independently matches exact order and scale')
req(np.sum(ring[:,0]*np.roll(ring[:,1],-1)-np.roll(ring[:,0],-1)*ring[:,1])>0,'source positive winding')
req(abs(float(a['data-scale-svg-units-per-meter'])-k)<=.500001e-6 and abs(float(a['data-physical-mm-per-meter'])-1000/den)<=.500001e-6,'source scale metadata')
req(h(read('source.svg'))==E['sourceSha'] and h(read('source.json'))==E['docSha'],'receipt source hash')
def distance(x,y,b,c):
 dx,dy=c-b;t=np.clip(((x-b[0])*dx+(y-b[1])*dy)/(dx*dx+dy*dy),0,1)
 return (x-b[0]-t*dx)**2+(y-b[1]-t*dy)**2,t
def stroke_mask(p,ppm,w,h):
 radius=.45+2/ppm;ans=np.zeros((h,w),bool)
 for b,c in zip(p,np.roll(p,-1,axis=0)):
  x0=max(0,math.floor((min(b[0],c[0])-radius)*ppm));x1=min(w-1,math.ceil((max(b[0],c[0])+radius)*ppm))
  y0=max(0,math.floor((min(b[1],c[1])-radius)*ppm));y1=min(h-1,math.ceil((max(b[1],c[1])+radius)*ppm))
  x=(np.arange(x0,x1+1)[None,:]+.5)/ppm;y=(np.arange(y0,y1+1)[:,None]+.5)/ppm
  ans[y0:y1+1,x0:x1+1]|=distance(x,y,b,c)[0]<=radius**2
 return ans
mask=stroke_mask(paper,8,W,H);mask_raw=zlib.decompress(read('mask.zlib'))
req(len(mask_raw)==W*H and h(mask_raw)==E['maskSha'] and np.array_equal(np.frombuffer(mask_raw,np.uint8).reshape(H,W),mask),'independent fixed analytic mask exact')
late=zlib.decompress(read('late.rgba.zlib'));req(len(late)==W*H*4 and h(late)==E['lateSha'],'raw late RGBA exact')
late_hit=int(np.count_nonzero(np.frombuffer(late,np.uint8).reshape(H,W,4)[:,:,3][mask]));req(late_hit==E['lateHit'],'independent late alpha count')
R.update(sourceSha=E['sourceSha'],paperPoints=paper.tolist(),denominator=den,maskPixels=int(mask.sum()),lateHit=late_hit)
if NEG:
 req(E['outcome']=='EXPECTED_HOLD' and late_hit>0 and any(x.get('data-role')=='facade-design-plan' for x in list(src)[list(src).index(target)+1:]),'actual default facade late painter HOLD')
 req(not list(P.glob('*.pdf')),'negative must not deliver PDF');R['outcome']='PASS_EXPECTED_LATE_ALPHA_HOLD'
 (P/'audit.json').write_text(json.dumps(R,indent=2)+'\n');print(json.dumps(R));sys.exit(0)
req(late_hit==0 and E['sourceSame'] and E['repeatLateExact'] and E['profile']=='architectural-A3-shell-outline-native-v1' and E['mode']=='annotation-off-reference','M1 strict admission')
req(den==EXPECTED[NAME][0] and close(paper,EXPECTED[NAME][1],1e-5) and close(paper,[xy(x) for x in E['points']]),'predeclared paper points')
req(read('candidate.pdf')[:5]==b'%PDF-' and h(read('candidate.pdf'))==E['candidatePdfSha'] and h(read('control.pdf'))==E['controlPdfSha'],'raw artifact identity')
control=zlib.decompress(read('control.rgb.zlib'));candidate=zlib.decompress(read('candidate.rgb.zlib'))
req(len(control)==len(candidate)==W*H*3 and h(control)==E['controlSha'] and h(candidate)==E['candidateSha'],'raw RGB receipt')
x=np.frombuffer(control,np.uint8).reshape(H,W,3);y=np.frombuffer(candidate,np.uint8).reshape(H,W,3)
diff=np.any(x!=y,axis=2);req(not np.any(diff&~mask) and int(diff.sum())==E['changed'],'raw exact outside mask and change count')
yy,xx=np.nonzero(diff);px=(xx+.5)/8;py=(yy+.5)/8
edge_counts=[]
for b,c in zip(paper,np.roll(paper,-1,axis=0)):
 dd,t=distance(px,py,b,c);edge_counts.append(int(np.count_nonzero((dd<=(.45+2/8)**2)&(t>=.1)&(t<=.9))))
req(edge_counts==E['changedPerEdge'] and min(edge_counts)>0,'every edge actual changed raw')
A=fitz.open(P/'control.pdf');B=fitz.open(P/'candidate.pdf')
def pdf_raw(pdf,expected):
 req(len(pdf)==1,'one page');pg=pdf[0]
 req(abs(pg.rect.width*MM-420)<.01 and abs(pg.rect.height*MM-297)<.01 and not pg.get_text().strip(),'A3 and no native text')
 im=one(pg.get_images(full=True),'PDF RGB image');xr=im[0]
 req(im[1]==0 and im[2:5]==(W,H,8) and pdf.xref_get_key(xr,'ColorSpace')==('name','/DeviceRGB') and pdf.xref_get_key(xr,'Filter')==('name','/FlateDecode'),'one actual opaque DeviceRGB Flate object')
 req(pdf.xref_stream(xr)==expected,'actual decompressed XObject equals raw RGB')
 return pg
pa=pdf_raw(A,control);pb=pdf_raw(B,candidate);req(pa.rect==pb.rect and not pa.get_drawings() and not pb.get_fonts(),'normal isolated raster control / native candidate no fonts')
# Tokenize all actual decoded page content, no unknown operators or text.
def ops(pdf,pg):
 raw=b'\n'.join(pdf.xref_stream(x) for x in pg.get_contents());result=[];args=[]
 for token in raw.decode('ascii').split():
  if re.fullmatch(r'[+-]?(?:\d+(?:\.\d*)?|\.\d+)',token) or token.startswith('/'):args.append(token)
  else:
   req(token in {'q','Q','cm','Do','w','G','RG','J','j','m','l','h','S'},'unexpected PDF operator '+token);result.append((token,args));args=[]
 req(not args,'dangling PDF operands');return result
oa,ob=ops(A,pa),ops(B,pb);req(sum(k=='Do' for k,v in oa)==sum(k=='Do' for k,v in ob)==1,'one image Do')
path=[(op,v) for op,v in ob if op in {'m','l','h','S'}]
req([op for op,v in path]==['m']+['l']*(n-1)+['h','S'] and not any(op in {'m','l','h','S'} for op,v in oa),'native exact m/l/h/S only')
idx=next(i for i,(op,v) in enumerate(ob) if op=='m');end=next(i for i,(op,v) in enumerate(ob) if op=='S')
req([op for op,v in ob[idx:end+1]]==[op for op,v in path] and next(i for i,(op,v) in enumerate(ob) if op=='Do')<idx,'native painter order after image, contiguous closed path')
for (op,args),p in zip(path,paper):
 req(len(args)==2 and close(list(map(float,args)),[p[0]/MM,(297-p[1])/MM],.01/MM),'PDF operator coordinate/orientation')
req(path[-2][1]==path[-1][1]==[],'close and stroke operands')
def lastop(k):return [v for op,v in ob[:idx] if op==k][-1]
req(lastop('j')==['1'] and abs(float(lastop('w')[0])*MM-.9)<.001 and close(list(map(float,lastop('RG'))),np.array([45,57,54])/255,1/255),'round join, stroke width, RGB')
draw=one(pb.get_drawings(),'independent native path');req(draw['type']=='s' and abs(draw['width']*MM-.9)<.001 and close(draw['color'],np.array([45,57,54])/255,1/255),'independent path primitive')
R.update(rawChanged=int(diff.sum()),rawChangedPerEdge=edge_counts,operatorSequence=[o for o,v in path],physicalStrokeMm=float(lastop('w')[0])*MM,pdfImageSha=[h(control),h(candidate)])
# Independent view comparison, fixed analytic masks with margin 2 output pixels.
renders={}
for dpi in [300,600]:
 ppm=dpi/25.4;pixA=pa.get_pixmap(dpi=dpi,alpha=False);pixB=pb.get_pixmap(dpi=dpi,alpha=False)
 req((pixA.width,pixA.height,pixA.x,pixA.y,pixA.n)==(pixB.width,pixB.height,pixB.x,pixB.y,pixB.n) and pixA.n==3,'native raster shape')
 vA=np.frombuffer(pixA.samples_mv,np.uint8).reshape(pixA.height,pixA.width,3);vB=np.frombuffer(pixB.samples_mv,np.uint8).reshape(pixB.height,pixB.width,3)
 total=0;edges=np.zeros(n,np.int64);radius=.45+2/ppm
 for row in range(0,pixA.height,128):
  yy,xx=np.nonzero(np.any(vA[row:row+128]!=vB[row:row+128],axis=2));total+=len(xx)
  px=(xx+pixA.x+.5)/ppm;py=(yy+row+pixA.y+.5)/ppm
  allowed=np.zeros(len(px),bool)
  for j,(b,c) in enumerate(zip(paper,np.roll(paper,-1,axis=0))):
   dd,t=distance(px,py,b,c);allowed|=dd<=radius**2;edges[j]+=np.count_nonzero((dd<=radius**2)&(t>=.1)&(t<=.9))
  req(np.all(allowed),f'{dpi} dpi outside fixed source mask')
 req(total>0 and min(edges)>0,f'{dpi} dpi native change per edge')
 renders[str(dpi)]={'changed':int(total),'changedPerEdge':edges.tolist(),'outside':0,'width':pixA.width,'height':pixA.height}
 if dpi==300:pixB.save(P/'candidate-full-300.png');pixA.save(P/'control-full-300.png')
 else:
  p=paper[0];cx=int(p[0]*ppm);cy=int(p[1]*ppm);margin=int(12*ppm)
  Image.fromarray(vB[max(0,cy-margin):cy+margin,max(0,cx-margin):cx+margin].copy()).save(P/'candidate-corner-600.png')
  Image.fromarray(vA[max(0,cy-margin):cy+margin,max(0,cx-margin):cx+margin].copy()).save(P/'control-corner-600.png')
 del vA,vB,pixA,pixB
R.update(outcome='PASS_SHELL1_M1_INDEPENDENT_ACTUAL',render=renders)
(P/'audit.json').write_text(json.dumps(R,indent=2)+'\n');print(json.dumps(R))
