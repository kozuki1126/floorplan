"""Native PDF operator audit, independent of TS/jsPDF emitter.
Requires prior exact tape/XML PASS. Does not rasterize or approve the trial."""
from pathlib import Path as P
from collections import Counter
from pypdf import PdfReader
from pypdf.generic import ContentStream,ArrayObject
from fontTools.ttLib import TTFont
import json,hashlib,base64,io,re,math,sys,subprocess
D=P(sys.argv[1]);T=P(sys.argv[2]);F=P(sys.argv[3]);OUT=D/'independent-native-operators.json';assert not OUT.exists()
H=lambda b:hashlib.sha256(b).hexdigest()
sr=json.loads((T/'independent-tape.json').read_bytes());tape=json.loads((T/'actual-tape.json').read_bytes());ar=json.loads((D/'actual-receipt.json').read_bytes());result=json.loads((D/'actual-result.json').read_bytes());m=result['manifest']
assert sr['terminal']=='YORU_NATIVE_TAPE_EXACT_XML_SCOPE_ONLY'and H((T/'actual-tape.json').read_bytes())==sr['actualTapeSHA256']and sr['paintedLeavesCompared']==276 and sr['allSourceXmlPathsExact']and sr['allMetadataExact']and sr['clippedPaintLeaves']==21
assert ar['terminal']=='YORU_NATIVE_PDF_CANDIDATE_PENDING_INDEPENDENT'and ar['deterministicRepeat']and ar['sourceTapeReceiptSHA256']==H((T/'independent-tape.json').read_bytes())and result['ok']
svg=(D/'source-FP-01.svg').read_bytes();assert svg==(T/'source-FP-01.svg').read_bytes() and H(svg)==m['sourceSvgSHA256']=='35ca23fe47cbb01402928b0b9150b859feb77e61ccf14fc142902a63702ee296'
pdf=D/'FP-01-native-trial.pdf';raw=pdf.read_bytes();assert raw.startswith(b'%PDF-1.4')and H(raw)==ar['pdfSHA256']and len(raw)==ar['pdfBytes']
font_raw=F.read_bytes();assert H(font_raw)==m['fontSHA256']=='4f8e83e1608b4b670f13b30cc1c719cbcad6f83d3c14c01a6aaa6c0557b13071'
pack=json.loads(font_raw);tt={False:TTFont(io.BytesIO(base64.b64decode(pack['regularBase64']))),True:TTFont(io.BytesIO(base64.b64decode(pack['boldBase64'])))}
for f in tt.values():assert f['head'].unitsPerEm==1000 and f['hhea'].ascent==1160 and f['hhea'].descent==-288
r=PdfReader(pdf);assert len(r.pages)==1;page=r.pages[0];K=.3*72/25.4;TOP=990*K;EPS=.01*72/25.4
near=lambda a,b,tol=EPS:abs(float(a)-float(b))<=tol
def eqvec(a,b,tol=EPS):return len(a)==len(b)and all(near(x,y,tol)for x,y in zip(a,b))
box=list(map(float,page.mediabox));assert eqvec(box,[0,0,420*72/25.4,297*72/25.4],1e-6)and eqvec(list(map(float,page.cropbox)),box,1e-6)
assert int(page.get('/Rotate',0))%360==0 and float(page.get('/UserUnit',1))==1
res=page['/Resources'].get_object();assert not res.get('/XObject')and not res.get('/Shading')and not res.get('/Pattern')
def cmap(raw):
 s=raw.decode('ascii');out={}
 for b in re.findall(r'beginbfchar(.*?)endbfchar',s,re.S):
  for a,c in re.findall(r'<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>',b):assert int(a,16)not in out;out[int(a,16)]=bytes.fromhex(c).decode('utf-16-be')
 for b in re.findall(r'beginbfrange(.*?)endbfrange',s,re.S):
  for a,z,c in re.findall(r'<([0-9A-Fa-f]+)>\s*<([0-9A-Fa-f]+)>\s*(<[^>]+>|\[[^\]]+\])',b,re.S):
   lo,hi=int(a,16),int(z,16)
   if c.startswith('['):values=[bytes.fromhex(v).decode('utf-16-be')for v in re.findall(r'<([0-9A-Fa-f]+)>',c)]
   else:x=c[1:-1];values=[(int(x,16)+i).to_bytes(len(x)//2,'big').decode('utf-16-be')for i in range(hi-lo+1)]
   assert len(values)==hi-lo+1
   for k,v in zip(range(lo,hi+1),values):assert k not in out;out[k]=v
 assert out and len(set(out.values()))==len(out);return out
def widths(cid):
 w=cid.get('/W',[]);out={};i=0
 while i<len(w):
  first=int(w[i]);n=w[i+1];i+=2
  if isinstance(n,ArrayObject):
   for j,x in enumerate(n):out[first+j]=float(x)
  else:
   last=int(n);v=float(w[i]);i+=1
   for j in range(first,last+1):out[j]=v
 return out,float(cid.get('/DW',1000))
fonts={}
for alias,ref in res['/Font'].get_object().items():
 f=ref.get_object();assert f['/Subtype']=='/Type0'and f['/Encoding']=='/Identity-H'and '/ToUnicode'in f
 cid=f['/DescendantFonts'][0].get_object();fd=cid['/FontDescriptor'].get_object();assert cid['/Subtype']=='/CIDFontType2'and '/FontFile2'in fd and fd['/FontFile2'].get_object().get_data()
 name=str(f['/BaseFont']);bold='Bold'in name;w,d=widths(cid);fonts[str(alias)]={'bold':bold,'map':cmap(f['/ToUnicode'].get_object().get_data()),'widths':w,'default':d}
assert len(fonts)==2 and {x['bold']for x in fonts.values()}=={False,True}
states={str(k):v.get_object()for k,v in res['/ExtGState'].get_object().items()};assert states and all('/ca'in v and '/CA'in v for v in states.values())
assert m['sourceIds']==tape['sourceIds'] and m['sourceReferences']==[o['sourcePath']for o in tape['ops']]
source_map=json.dumps([[o['sourcePath'],o['sourceReferences']]for o in tape['ops']],ensure_ascii=False,separators=(',',':')).encode();assert H(source_map)==m['sourceMapSHA256'] and m['sourceMapSHA256'] in r.metadata.subject
assert m['paperMm']==[420,297]and m['scale']=='1:100'and m['physicalMmPerMeter']==10 and m['maxCurveErrorBoundMm']<=.02 and m['fontMetrics']['centralBaselineShiftFraction']==.38 and m['fontMetrics']['centralBaselineBasis']=='ideographic-em-box'
assert not result['primaryReferenceApproved']and not m['publicExport']and not m['jisCertification']and not m['physicalAdmission']
# Parse exactly one graphics state block per source leaf, no nested q/Q.
blocks=[];cur=None
for args,op in ContentStream(page.get_contents(),r).operations:
 if op==b'q':assert cur is None;cur=[]
 elif op==b'Q':assert cur is not None;blocks.append(cur);cur=None
 elif cur is None:assert op in (b'w',b'G'),('unscoped',op,args)
 else:cur.append((args,op))
assert cur is None and len(blocks)==len(tape['ops'])==276
def point(M,x,y):a,b,c,d,e,f=M;return a*x+c*y+e,b*x+d*y+f
def ppdf(M,x,y):x,y=point(M,x,y);return[x*K,TOP-y*K]
def srcpath(c):return[(b'h',[])if x['op']=='Z'else(b'm'if x['op']=='M'else b'l',x['point'])for x in c]
def pdfpath(path,M):return[(op,[v for i in range(0,len(x),2)for v in ppdf(M,x[i],x[i+1])])for op,x in path]
ID=[1,0,0,1,0,0];clip=pdfpath(srcpath(tape['clip']['commands']),ID)
qk=4*(math.sqrt(2)-1)/3
M=lambda x,y:(b'm',[x,y]);L=lambda x,y:(b'l',[x,y]);C=lambda *x:(b'c',list(x));Z=(b'h',[])
def path(o):
 k=o['kind']
 if k=='line':return [M(*o['from']),L(*o['to'])]
 if k=='path':return srcpath(o['commands'])
 if k=='polygon':return [M(*o['points'][0]),*[L(*p)for p in o['points'][1:]],Z]
 if k=='rect':
  x,y,w,h,rr=(o[k]for k in ('x','y','width','height','rx'));u,v=x+w,y+h;rx,ry=min(rr,w/2),min(rr,h/2)
  if not rx or not ry:return[M(x,y),L(u,y),L(u,v),L(x,v),Z]
  return [M(x+rx,y),L(u-rx,y),C(u-rx+qk*rx,y,u,y+ry-qk*ry,u,y+ry),L(u,v-ry),C(u,v-ry+qk*ry,u-rx+qk*rx,v,u-rx,v),L(x+rx,v),C(x+rx-qk*rx,v,x,v-ry+qk*ry,x,v-ry),L(x,y+ry),C(x,y+ry-qk*ry,x+rx-qk*rx,y,x+rx,y),Z]
 if k=='ellipse':
  x,y=o['center'];rx,ry=o['rx'],o['ry']
  return[M(x+rx,y),C(x+rx,y+qk*ry,x+qk*rx,y+ry,x,y+ry),C(x-qk*rx,y+ry,x-rx,y+qk*ry,x-rx,y),C(x-rx,y-qk*ry,x-qk*rx,y-ry,x,y-ry),C(x+qk*rx,y-ry,x+rx,y-qk*ry,x+rx,y),Z]
 raise AssertionError(k)
def eqpath(got,want):
 assert len(got)==len(want),(len(got),len(want))
 for (a,x),(b,y)in zip(got,want):assert a==b and eqvec(x,y,EPS),(a,x,b,y)
def paint_type(o):
 s=o['style'];fill=s['fill']is not None and o['kind']!='line';stroke=s['stroke']is not None and s['strokeWidth']>0
 return (b'B*'if s['fillRule']=='evenodd'else b'B')if fill and stroke else ((b'f*'if s['fillRule']=='evenodd'else b'f')if fill else (b'S'if stroke else b'n'))
def textbytes(v):
 if hasattr(v,'original_bytes'):return v.original_bytes
 if isinstance(v,bytes):return bytes(v)
 raise AssertionError(type(v))
def rgbclose(actual,want):return actual is not None and eqvec(actual,[x/255 for x in want],2/255)
def glyph_outline(f,glyph):
 coords,ends,flags=f['glyf'][glyph].getCoordinates(f['glyf']);out=[];i=0
 for end in ends:
  pts=[(float(x),float(y),bool(flags[j]&1))for j,(x,y)in enumerate(coords[i:end+1],start=i)];i=end+1
  midpoint=lambda a,b:((a[0]+b[0])/2,(a[1]+b[1])/2,True)
  first,last=pts[0],pts[-1];start=first if first[2]else last if last[2]else midpoint(last,first)
  seq=pts[1:]if first[2]else pts[:-1]if last[2]else pts
  out.append(M(*start[:2]));prev=start;j=0
  while j<len(seq):
   current=seq[j]
   if current[2]:out.append(L(*current[:2]));prev=current;j+=1;continue
   nextpoint=seq[j+1]if j+1<len(seq)else start;endp=nextpoint if nextpoint[2]else midpoint(current,nextpoint)
   out.append(C(prev[0]+2*(current[0]-prev[0])/3,prev[1]+2*(current[1]-prev[1])/3,endp[0]+2*(current[0]-endp[0])/3,endp[1]+2*(current[1]-endp[1])/3,*endp[:2]))
   prev=endp;j+=2 if nextpoint[2]and j+1<len(seq)else 1
  out.append(Z)
 return out
def text_expected(o):
 s=o['style'];lines=[]
 # Independent run partition from position boundaries. Coalesce only
 # contiguous exact font/paint matches, retain original source paths.
 for q in o['spans']:
  if 'x' in q or not lines:lines.append({'x':q.get('x',o['x']),'y':q.get('y',o['y']),'groups':[]})
  groups=lines[-1]['groups'];key=(q['bold'],q['fill'])
  if groups and (groups[-1]['bold'],groups[-1]['fill'])==key:
   groups[-1]['text']+=q['text'];groups[-1]['paths'].append(q['sourceSpanPath'])
  else:groups.append({'text':q['text'],'bold':q['bold'],'fill':q['fill'],'paths':[q['sourceSpanPath']]})
 out=[]
 for li,l in enumerate(lines):
  measured=[]
  for q in l['groups']:
   f=tt[q['bold']];mp=f.getBestCmap();glyphs=[mp[ord(c)]for c in q['text']];ids=[f.getGlyphID(g)for g in glyphs];advances=[f['hmtx'][g][0]for g in glyphs];scale=s['fontSize']/f['head'].unitsPerEm;advance=sum(advances)*scale
   measured.append((q,f,glyphs,ids,advances,scale,advance))
  total=sum(x[-1]for x in measured);left=l['x']-(total/2 if s['anchor']=='middle'else total if s['anchor']=='end'else 0)
  for si,(q,f,glyphs,ids,advances,scale,advance)in enumerate(measured):
   baseline=l['y']+((f['OS/2'].sTypoAscender+f['OS/2'].sTypoDescender)*scale/2 if s['baseline']=='central'else 0)
   halo=[];at=0
   for g,adv in zip(glyphs,advances):
    for op,v in glyph_outline(f,g):
     xy=[]
     for i in range(0,len(v),2):xy.extend([left+(at+v[i])*scale,baseline-v[i+1]*scale])
     halo.append((op,xy))
    at+=adv
   out.append({'text':q['text'],'bold':q['bold'],'fill':q['fill'],'paths':q['paths'],'line':li,'segment':si,'lineAnchor':l['x'],'lineWidth':total,'ids':ids,'advance':advance,'left':left,'baseline':baseline,'halo':pdfpath(halo,o['matrix'])})
   left+=advance
 return out
styles=0;geometry=0;text_count=0;halos=0;clips=0;points=0;curve_count=0;alltext=[];text_audit=[]
for o,block in zip(tape['ops'],blocks):
 s=o['style'];fill=stroke=None;lw=None;cap=join=miter=dash=None;alpha=None;paths=[];current=[];intext=False;texts=[];active=None;size=None;pos=None;tm=None;mode=None;cliprule=None
 for a,op in block:
  if op==b'gs':alpha=states[str(a[0])]
  elif op==b'RG':stroke=list(map(float,a))
  elif op==b'rg':fill=list(map(float,a))
  elif op==b'G':stroke=[float(a[0])]*3
  elif op==b'g':fill=[float(a[0])]*3
  elif op==b'w':lw=float(a[0])
  elif op==b'J':cap=int(a[0])
  elif op==b'j':join=int(a[0])
  elif op==b'M':miter=float(a[0])
  elif op==b'd':dash=[list(map(float,a[0])),float(a[1])]
  elif op in (b'm',b'l',b'c',b'h'):assert not intext;current.append((op,list(map(float,a))))
  elif op in (b'W',b'W*'):assert current and cliprule is None;cliprule=op
  elif op in (b'S',b'f',b'f*',b'B',b'B*',b'n'):
   assert current and not intext;paths.append((op,current,cliprule,fill,stroke));current=[];cliprule=None
  elif op==b'BT':assert not intext;intext=True;active=size=pos=tm=mode=None
  elif op==b'ET':assert intext and active is not None and size is not None;intext=False
  elif op==b'Tf':assert intext;active=str(a[0]);size=float(a[1])
  elif op in (b'Td',b'TD'):assert intext;pos=list(map(float,a));tm=[1,0,0,1,*pos]
  elif op==b'Tm':assert intext;tm=list(map(float,a));pos=tm[4:]
  elif op==b'Tr':assert intext;mode=int(a[0])
  elif op==b'Tj':
   assert intext and active in fonts and size is not None and pos is not None and tm is not None and mode==0
   f=fonts[active];wire=textbytes(a[0]);assert len(wire)%2==0
   ids=[int.from_bytes(wire[i:i+2],'big')for i in range(0,len(wire),2)];assert all(x in f['map']for x in ids)
   txt=''.join(f['map'][x]for x in ids);advance=sum(f['widths'].get(x,f['default'])for x in ids)*size/1000
   texts.append({'text':txt,'ids':ids,'bold':f['bold'],'size':size,'tm':tm,'advancePt':advance,'fill':fill,'precedingPaths':len(paths)})
  elif op in (b'TL',b'Tc',b'Tz'):assert intext
  else:raise AssertionError(('unapproved operator',op,a,o['sourcePath']))
 assert not intext and not current and alpha is not None and cliprule is None
 assert near(alpha['/ca'],s['fillAlpha'],1e-9)and near(alpha['/CA'],s['strokeAlpha'],1e-9)and near(lw,s['strokeWidth']*K)
 assert cap=={'butt':0,'round':1,'square':2}[s['lineCap']]and join=={'miter':0,'round':1,'bevel':2}[s['lineJoin']]and near(miter,4,1e-8)and dash is not None and eqvec(dash[0],[x*K for x in s['dash']])and near(dash[1],0)
 styles+=7
 if o['clip']:
  assert paths and paths[0][0]==b'n'and paths[0][2]==b'W*';eqpath(paths[0][1],clip);paths=paths[1:];clips+=1
 if o['kind']!='text':
  assert not texts and len(paths)==1;paint,actual,rule,fc,sc=paths[0];assert rule is None and paint==paint_type(o)
  if paint in (b'f',b'f*',b'B',b'B*'):assert rgbclose(fc,s['fill'])
  if paint in (b'S',b'B',b'B*'):assert rgbclose(sc,s['stroke'])
  want=pdfpath(path(o),o['matrix']);eqpath(actual,want);geometry+=1;points+=sum(len(a)//2 for _,a in actual);curve_count+=sum(k==b'c'for k,a in actual)
 else:
  expected=text_expected(o);assert len(texts)==len(expected)
  assert len(paths)==(len(expected)if s['stroke']is not None and s['strokeWidth']>0 else 0)
  for i,(got,want)in enumerate(zip(texts,expected)):
   assert got['text']==want['text']and got['ids']==want['ids']and got['bold']==want['bold'] and near(got['size'],s['fontSize']*K)and near(got['advancePt'],want['advance']*K,1e-6*K)and rgbclose(got['fill'],want['fill'])
   a,b,c,d,_,_=o['matrix'];xy=ppdf(o['matrix'],want['left'],want['baseline']);assert eqvec(got['tm'],[a,-b,-c,d,*xy])
   if paths:
    paint,actual,rule,_,sc=paths[i];assert paint==b'S'and rule is None and rgbclose(sc,s['stroke']);eqpath(actual,want['halo']);halos+=1
    assert got['precedingPaths']==i+1+(1 if o['clip']else 0)
   text_count+=1;alltext.append(got['text']);text_audit.append((o['sourcePath'],got['text'],got['ids'],want))
assert geometry==212 and text_count==71 and halos==8 and clips==m['clipApplications']==21 and m['nativeGeometryOps']==geometry and m['nativeTextRuns']==text_count and m['nativeHaloPaths']==halos
assert len(m['textAudit'])==len(text_audit)
for a,b in zip(m['textAudit'],text_audit):
 w=b[3];assert (a['sourcePath'],a['text'],a['glyphIds'])==b[:3]and eqvec([a['leftSvg'],a['baselineSvg'],a['advanceSvg'],a['lineAnchorSvg'],a['lineWidthSvg']],[w['left'],w['baseline'],w['advance'],w['lineAnchor'],w['lineWidth']],1e-8)
 assert (a['sourceSpanPaths'],a['bold'],a['fill'],a['line'],a['segment'])==(w['paths'],w['bold'],w['fill'],w['line'],w['segment'])
assert m['mixedStyledLines']==3 and m['logicalTextLines']==68 and m['inheritedSourceLimit']==tape['inheritedSourceLimit']
# V1 HOLD line203 selected by glyph/style alone; exact SVG legitimately
# contains BOTH plan tag and schedule ID. Prove one of each by source path
# and authored machine identity, not by dropping either native text.
ops_by_path={o['sourcePath']:o for o in tape['ops']}
identity_pairs={}
for code,tag_path,schedule_path in [('D01','33/0/2','39/3/4/1'),('W01','33/1/2','39/3/4/2'),('W02','33/2/2','39/3/4/3')]:
 matches=[a for a in m['textAudit']if a['text']==code and a['bold'] and a['fill']==[41,71,63]]
 assert len(matches)==2 and [a['sourcePath']for a in matches]==[tag_path,schedule_path]
 tag_refs=ops_by_path[tag_path]['sourceReferences'];schedule_refs=ops_by_path[schedule_path]['sourceReferences']
 assert any(x['attributes'].get('data-opening-tag')==code and x['attributes'].get('data-role')=='opening-tag'for x in tag_refs)
 assert any(x['attributes'].get('data-opening-schedule-row')==code and x['element']=='text' for x in schedule_refs)
 tag_runs=[a for a in m['textAudit']if a['sourcePath']==tag_path]
 same=[a for a in m['textAudit']if a['sourcePath']==schedule_path]
 assert len(tag_runs)==1 and tag_runs[0]['sourceBaseline']=='central' and tag_runs[0]['line']==tag_runs[0]['segment']==0
 assert len(same)==3 and same[0]['line']==same[0]['segment']==0 and same[1]['segment']==1 and same[1]['fill']==[76,92,85]and same[1]['bold'] is False and near(same[1]['leftSvg'],same[0]['leftSvg']+same[0]['advanceSvg'],1e-8)and same[2]['line']==1
 identity_pairs[code]={'planTagSourcePath':tag_path,'scheduleRowSourcePath':schedule_path,'bothExact':True}

for tool,args in [('pdffonts',[str(pdf)]),('pdftotext',['-raw',str(pdf),'-']),('pdfinfo',[str(pdf)])]:
 data=subprocess.check_output([tool,*args]);(D/(tool+'.txt')).write_bytes(data)
 if tool=='pdffonts':
  lines=[x for x in data.decode().splitlines()[2:]if x.strip()];assert len(lines)==2 and all(re.search(r'\byes\s+(?:yes|no)\s+yes\s+\d+\s+\d+\s*$',x)for x in lines)
 if tool=='pdftotext':assert Counter(c for c in data.decode('utf8')if not c.isspace())==Counter(c for t in alltext for c in t if not c.isspace())
# Exact physical dimension witnesses compare source tape and already verified native path operators.
dim={}
for o in tape['ops']:
 roles=[x['attributes'].get('data-role')for x in o['sourceReferences']]
 if 'frontage-dimension-line'in roles or 'depth-dimension-line'in roles:
  k='frontage8000mm'if 'frontage-dimension-line'in roles else'depth11500mm';dim[k]=math.dist(o['from'],o['to'])*.3
segments=[o for o in tape['ops']if any(x['attributes'].get('data-role')=='scale-bar-segment'for x in o['sourceReferences'])];assert len(segments)==5;dim['scaleBar5m']=sum(o['width']for o in segments)*.3
assert all(near(dim[k],v,1e-9)for k,v in {'frontage8000mm':80,'depth11500mm':115,'scaleBar5m':50}.items())
with OUT.open('x')as f:json.dump({'terminal':'YORU_NATIVE_PDF_OPERATOR_SCOPE_ONLY','sourceSvgSHA256':H(svg),'pdfSHA256':H(raw),'mediaBoxPt':box,'paperMm':[420,297],'physicalScaleWitnessMm':dim,'nativeGeometryOps':geometry,'nativeTextRuns':text_count,'mixedStyledLines':3,'logicalTextLines':68,'allSourceSpanStylesAndLinePositionsExact':True,'verifierRevision':'V2-exact-plan-tag-and-schedule-row-identity','sourceOpeningIdentityPairs':identity_pairs,'nativeHaloPaths':halos,'allPdfTextExactUnicode':True,'allSourceIdsAndReferencesExact':True,'fontEmbeddings':len(fonts),'externalTextExtractionExact':True,'images':0,'clipApplications':clips,'styleFieldsVerified':styles,'geometryPointsVerified':points,'cubicShapeSegments':curve_count,'independentVisualRequired':True,'primaryReferenceApproved':False,'jisCertification':False,'physicalPrintTested':False},f,indent=2);f.write('\n')
print('YORU_NATIVE_PDF_OPERATOR_SCOPE_ONLY')
