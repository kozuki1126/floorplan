"""SHELL1 A/B/C same-writer independent causal audit. No browser/app.
Usage: python -B triplet_audit.py ORIGINAL_ACTUAL_DIR OUT_DIR 300
600 only after strict all-pair outside-zero 300 receipt and separate root grant.
Exit 2 for preserved HOLD (including identified cause or unresolved cause); no positive adoption claim.
"""
from pathlib import Path
import sys,json,hashlib,zlib,re,math,xml.etree.ElementTree as ET
import fitz,numpy as np
O=Path(sys.argv[1]);P=Path(sys.argv[2]);DPI=int(sys.argv[3]);assert DPI in (300,600)
H=lambda b:hashlib.sha256(b).hexdigest()
def req(v,m):
 if not v:raise AssertionError(m)
def read(d,n):return (d/n).read_bytes()
def close(x,y,tol):return np.shape(x)==np.shape(y) and np.max(np.abs(np.asarray(x)-np.asarray(y)))<=tol
writer=json.loads(read(P,'writer.json'));prior=json.loads(read(O,'receipt.json'));ev=json.loads(read(O,'evidence.json'))
req(writer['profile']=='SHELL1-ABC-SAME-WRITER-v1' and writer['options']=={'precision':10,'compress':True,'putOnlyUsedFonts':True},'same writer profile')
req(prior['outcome']=='HOLD' and '300 dpi outside fixed source mask' in prior['failure'] and H(read(O,'receipt.json'))=='1ade01b1b0cdd1166259c83f15237868e45a6f9237f9247e515d392467375281','immutable prior HOLD')
req(all(H(read(O,n))==h for n,h in writer['sourcePin'].items()),'all pinned original input bytes')
req(writer['sourcePin']['source.svg']=='da5522f37a54c487001e088ba2f20ab2475bf59872f0b71831e2322a079eb00b','exact source SHA')
if DPI==600:
 q=json.loads(read(P,'audit-300.json'));req(q['outcome']=='HOLD_CAUSE_UNRESOLVED_STRICT_OUTSIDE_ZERO' and q['strictOutsideZero'] and q['writerSha']==H(read(P,'writer.json')),'300 strict terminal precedes independent 600')
src=ET.fromstring(read(O,'source.svg'));d=json.loads(read(O,'source.json'));a=src.attrib
req(a['width']=='420mm' and a['height']=='297mm' and a['viewBox']=='0 0 1400 990' and a['data-scale-denominator']=='50' and a['data-project-id']==d['project']['id'],'source paper')
paths=[n for n in src.iter() if n.get('data-role')=='footprint-shell-outline'];req(len(paths)==1,'one shell')
t=paths[0];path=t.get('d');req(t.attrib=={'data-role':'footprint-shell-outline','d':path,'fill':'none','fill-rule':'evenodd','stroke':'#2d3936','stroke-width':'3','stroke-linejoin':'round'},'literal source style')
words=path.split(' ');req(len(words)==13 and words[-1]=='Z' and [words[3*i] for i in range(4)]==['M','L','L','L'],'literal M/L/Z')
p=np.array([(float(words[3*i+1])*.3,float(words[3*i+2])*.3) for i in range(4)])
req(close(p,[(86.1,77.5),(206.1,77.5),(206.1,177.5),(86.1,177.5)],1e-6) and close(p,[(q['x'],q['y']) for q in writer['points']],1e-8),'source paper coordinates')
W,HGT=3360,2376;rawA=zlib.decompress(read(O,'control.rgb.zlib'));rawB=zlib.decompress(read(O,'candidate.rgb.zlib'))
req(len(rawA)==len(rawB)==W*HGT*3 and H(rawA)==ev['controlSha'] and H(rawB)==ev['candidateSha'],'raw source RGB')
pdfs={k:fitz.open(P/(k+'.pdf')) for k in ['A','B','C']};pages={};streams={};ops={}
def parse(s):
 args=[];out=[]
 for token in s.decode('ascii').split():
  if re.fullmatch(r'[+-]?(?:\d+(?:\.\d*)?|\.\d+)',token) or token.startswith('/'):args.append(token)
  else:
   req(token in {'q','Q','cm','Do','w','G','RG','J','j','m','l','h','S'},'unexpected PDF operator '+token);out.append((token,args));args=[]
 req(not args,'dangling operands');return out
for k,pdf in pdfs.items():
 req(H(read(P,k+'.pdf'))==writer['arms'][k]['sha256'] and len(pdf)==1,'exact arm artifact')
 pg=pdf[0];pages[k]=pg
 req(abs(pg.rect.width*25.4/72-420)<.01 and abs(pg.rect.height*25.4/72-297)<.01 and not pg.get_text().strip() and not pg.get_fonts(),'A3 no text/fonts')
 ims=pg.get_images(full=True);req(len(ims)==1,'one image');im=ims[0];xr=im[0]
 req(im[1]==0 and im[2:5]==(W,HGT,8) and pdf.xref_get_key(xr,'ColorSpace')==('name','/DeviceRGB') and pdf.xref_get_key(xr,'Filter')==('name','/FlateDecode'),'same opaque RGB image')
 req(pdf.xref_stream(xr)==(rawA if k=='A' else rawB),'actual XObject equals exact input')
 streams[k]=b'\n'.join(pdf.xref_stream(x) for x in pg.get_contents());ops[k]=parse(streams[k])
 req(sum(o=='Do' for o,a in ops[k])==1,'one image Do')
req(pages['A'].rect==pages['B'].rect==pages['C'].rect,'identical PDF page')
req(streams['A']==streams['B'] and streams['C'].startswith(streams['A']+b'\n'),'byte exact raster content prefix A/B/C')
req(ops['A']==ops['B']==ops['C'][:len(ops['A'])],'identical image matrix and painter sequence')
req(not pages['A'].get_drawings() and not pages['B'].get_drawings() and len(pages['C'].get_drawings())==1,'A/B no native, C one path')
native=ops['C'][len(ops['A']):];req([k for k,a in native]==['q','RG','w','J','j','m','l','l','l','h','S','Q'],'exact native closed path and state')
req(close(list(map(float,native[1][1])),np.array([45,57,54])/255,1e-8) and abs(float(native[2][1][0])*25.4/72-.9)<.001 and native[3][1]==['0'] and native[4][1]==['1'],'native color/width/round join')
for (op,args),pt in zip(native[5:9],p):
 req(close(list(map(float,args)),[pt[0]*72/25.4,(297-pt[1])*72/25.4],.01*72/25.4),'native PDF paper coordinate')
ppm=DPI/25.4;radius=.45+2/ppm
pix={k:pg.get_pixmap(dpi=DPI,alpha=False) for k,pg in pages.items()};shape={(v.width,v.height,v.x,v.y,v.n) for v in pix.values()};req(len(shape)==1 and next(iter(shape))[-1]==3,'same render pixel transform')
width,height,xoff,yoff,n=next(iter(shape));img={k:np.frombuffer(v.samples_mv,np.uint8).reshape(height,width,3) for k,v in pix.items()}
pairs=['AB','BC','AC'];counts={k:{'changed':0,'outside':0,'maxRgbDeltaOutside':0,'maxDistanceMmOutside':0,'bbox':None} for k in pairs}
alloutside=[];outsidehash=hashlib.sha256();pairhash={k:hashlib.sha256() for k in pairs};unioncount=0
def dist2(x,y):
 best=np.full(len(x),np.inf)
 for b,c in zip(p,np.roll(p,-1,axis=0)):
  dx,dy=c-b;t=np.clip(((x-b[0])*dx+(y-b[1])*dy)/(dx*dx+dy*dy),0,1);best=np.minimum(best,(x-b[0]-t*dx)**2+(y-b[1]-t*dy)**2)
 return best
for row in range(0,height,128):
 a,b,c=(img[k][row:row+128] for k in 'ABC')
 diff={'AB':np.any(a!=b,axis=2),'BC':np.any(b!=c,axis=2),'AC':np.any(a!=c,axis=2)}
 for k in pairs:counts[k]['changed']+=int(diff[k].sum())
 yy,xx=np.nonzero(diff['AB']|diff['BC']|diff['AC']);yy+=row
 px=(xx+xoff+.5)/ppm;py=(yy+yoff+.5)/ppm;ds=dist2(px,py);outside=ds>radius**2
 xs,ys,dd=xx[outside],yy[outside],np.sqrt(ds[outside]);unioncount+=len(xs)
 for xi,yi,di in zip(xs,ys,dd):
  colors={k:img[k][yi,xi].tolist() for k in 'ABC'};item={'x':int(xi+xoff),'y':int(yi+yoff),'distanceMm':float(di),'rgb':colors,'pairs':[k for k in pairs if colors[k[0]]!=colors[k[1]]]}
  outsidehash.update((json.dumps(item,sort_keys=True,separators=(',',':'))+'\n').encode())
  if len(alloutside)<4096:alloutside.append(item)
  for k in item['pairs']:
   z=counts[k];z['outside']+=1;delta=max(abs(u-v) for u,v in zip(colors[k[0]],colors[k[1]]));z['maxRgbDeltaOutside']=max(z['maxRgbDeltaOutside'],delta);z['maxDistanceMmOutside']=max(z['maxDistanceMmOutside'],float(di));bbox=z['bbox']
   coord=[int(xi+xoff),int(yi+yoff),int(xi+xoff),int(yi+yoff)]
   z['bbox']=coord if bbox is None else [min(bbox[0],coord[0]),min(bbox[1],coord[1]),max(bbox[2],coord[2]),max(bbox[3],coord[3])]
   pairhash[k].update((json.dumps([coord[0],coord[1],colors[k[0]],colors[k[1]]],separators=(',',':'))+'\n').encode())
ab,bc,ac=(counts[k]['outside'] for k in pairs)
req(counts['AB']['changed']>0 and counts['BC']['changed']>0,'both source removal and native increment must actually change pixels')
strict=ab==bc==ac==0
if strict:outcome='HOLD_CAUSE_UNRESOLVED_STRICT_OUTSIDE_ZERO';cause='no outside reproduction under same writer; original cause unresolved';separable=False
elif ab>0 and bc==0 and ac==ab and pairhash['AB'].digest()==pairhash['AC'].digest():outcome='HOLD_RASTER_REMOVAL_ONLY';cause='raster removal contribution outside; native increment outside0';separable=True
elif bc>0 and ab==0 and ac==bc and pairhash['BC'].digest()==pairhash['AC'].digest():outcome='HOLD_NATIVE_ONLY';cause='native contribution outside; raster removal increment outside0';separable=True
else:outcome='HOLD_MIXED_UNSEPARABLE';cause='outside increments both/nonmatching; do not infer a cause or proceed';separable=False
# Source-pixel neighborhoods for first32 outside locations; evidence only,
# never modify mask/tolerance. Exact all outside coords retained if <=4096;
# full coordinate+RGB stream SHA and exact aggregate counts always retained.
sourceA=np.frombuffer(rawA,np.uint8).reshape(HGT,W,3);sourceB=np.frombuffer(rawB,np.uint8).reshape(HGT,W,3)
support=[]
for item in alloutside[:32]:
 sx=math.floor((item['x']+.5)/ppm*8);sy=math.floor((item['y']+.5)/ppm*8)
 x0=max(0,sx-1);x1=min(W,sx+2);y0=max(0,sy-1);y1=min(HGT,sy+2)
 support.append({'output':[item['x'],item['y']],'rawOrigin':[x0,y0],'control':sourceA[y0:y1,x0:x1].tolist(),'removed':sourceB[y0:y1,x0:x1].tolist()})
result={'outcome':outcome,'scope':'same writer causal split only, prior M1 7pixel HOLD permanent','cause':cause,'causalSeparable':separable,'strictOutsideZero':strict,'priorHoldReceipt':writer['sourcePin']['receipt.json'],'writerSha':H(read(P,'writer.json')),'dpi':DPI,'fixedRadiusMm':radius,'pagePixels':[width,height],'sameMatrix':True,'nativeOperatorProof':native,'counts':{k:{**v,'outsideRecordsSha':pairhash[k].hexdigest()} for k,v in counts.items()},'outsideUnionCount':unioncount,'outsideUnionRecordsSha':outsidehash.hexdigest(),'outsideRecordsComplete':unioncount<=4096,'outsideRecords':alloutside,'sourcePixelNeighborhoods':support,'noMaskWidening':True}
(P/('audit-'+str(DPI)+'.json')).write_text(json.dumps(result,indent=2)+'\n')
print(json.dumps({k:v for k,v in result.items() if k not in ('outsideRecords','sourcePixelNeighborhoods')},indent=2))
sys.exit(2) # independent causal scope; prior positive M1 remains HOLD
