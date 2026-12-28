#!/usr/bin/env python3
"""Independent raw comparison, no Three private APIs or output mutation.
Candidate current1258 public stage vs historical same-native private preencode B.
Logical material-slot comparator is restricted to explicit candidate only, never legacy byte gate.
"""
import pathlib,hashlib,struct,json,zlib,io,collections,sys
from PIL import Image
P=pathlib.Path;H=lambda b:hashlib.sha256(b).hexdigest()
A=P('/tmp/hibiki-retail-1255-A-preencode-B-raw');B=P('/tmp/hibiki-retail-1258-facade-fallback-isolation-native-raw-v2')
OUT=P('/tmp/hibiki-retail-1258-facade-fallback-isolation-native-raw-v2-independent-compare.json')
PIN='0cf97960e1081dd14c012aa3f8a8ee84c0ec26b7cc81cccffbfc431e7de72f63'
REF='1620cde65d016947df9df24cb8c11fae547c5c11cbd777ebe5ffe9c1a1784758'
def need(x,m):
 if not x:raise ValueError(m)
def load(p):
 return json.loads(p.read_bytes())
def index(i,n,label):
 need(type(i) is int and 0<=i<n,label);return i
def png(data):
 need(data[:8]==b'\x89PNG\r\n\x1a\n','PNG signature')
 pos=8;chunks=[];meta=[];iend=False
 while pos+12<=len(data):
  n=struct.unpack_from('>I',data,pos)[0];k=data[pos+4:pos+8];e=pos+12+n;need(e<=len(data),'PNG chunk bounds')
  b=data[pos+8:pos+8+n];crc=struct.unpack_from('>I',data,pos+8+n)[0];need(zlib.crc32(k+b)&0xffffffff==crc,'PNG CRC '+str(k))
  chunks.append(k)
  if k not in (b'IDAT',b'IEND'):meta.append((k.decode('ascii'),H(b),len(b)))
  pos=e
  if k==b'IEND':need(n==0,'PNG IEND length');iend=True;break
 need(iend and chunks[0]==b'IHDR' and b'IDAT'in chunks and len(data)-pos<=3 and all(v==0 for v in data[pos:]),'PNG exact IEND and only zero GLB padding')
 with Image.open(io.BytesIO(data[:pos]))as im:
  need(im.format=='PNG' and 0<im.width<=2048 and 0<im.height<=2048,'PNG actual dimensions')
  decoded=im.convert('RGBA').tobytes();result={'width':im.width,'height':im.height,'format':'image/png','decodedRgbaSha256':H(decoded),'nonIdatChunks':meta}
 return result,H(data[:pos])
def parse(raw):
 need(len(raw)>=28 and struct.unpack_from('<4sII',raw)==(b'glTF',2,len(raw)),'GLB header')
 n,typ=struct.unpack_from('<I4s',raw,12);need(n%4==0 and typ==b'JSON' and 20+n+8<=len(raw),'JSON chunk')
 j=json.loads(raw[20:20+n].decode('utf-8'));sz,bt=struct.unpack_from('<I4s',raw,20+n)
 need(bt==b'BIN\0' and sz%4==0 and 28+n+sz==len(raw),'BIN chunk')
 bin=raw[28+n:];buf=j['buffers'];need(len(buf)==1 and 'uri' not in buf[0] and set(buf[0])=={'byteLength'} and 0<=len(bin)-buf[0]['byteLength']<=3,'single buffer')
 views=j['bufferViews'];payloads=[];ranges=[]
 for i,v in enumerate(views):
  a=v.get('byteOffset',0);l=v['byteLength'];need(v.get('buffer')==0 and type(a)is int and type(l)is int and a>=0 and a%4==0 and l>0 and a+l<=buf[0]['byteLength'],'view bounds')
  need(set(v)<= {'buffer','byteOffset','byteLength','target','byteStride'},'unexpected bufferView metadata')
  payloads.append(bin[a:a+l]);ranges.append((a,a+l))
 end=0
 for a,b in sorted(ranges):
  need(a>=end and a-end<=3 and not any(bin[end:a]),'nonpadding gap/overlap');end=b
 need(len(bin)-end<=3 and not any(bin[end:]),'terminal padding')
 return j,views,payloads
def logical(raw):
 j,views,ps=parse(raw)
 images=j['images'];textures=j['textures'];samplers=j['samplers'];accessors=j['accessors']
 imageViews=set();iv={};imRows=[];encRows=[]
 for im in images:
  need(set(im)=={'mimeType','bufferView'} and im['mimeType']=='image/png','embedded image metadata')
  i=index(im['bufferView'],len(views),'image view');v=views[i];need(set(v)<= {'buffer','byteOffset','byteLength'},'exclusive image view')
  imageViews.add(i)
  if i not in iv:iv[i]=png(ps[i])
  imRows.append(iv[i][0]);encRows.append(iv[i][1])
 referencedViews=set();acc=[]
 for a in accessors:
  need('bufferView'in a and 'sparse' not in a,'unsupported accessor layout')
  i=index(a['bufferView'],len(views),'accessor view');need(i not in imageViews,'image/accessor sharing')
  referencedViews.add(i);v=views[i]
  acc.append({**{k:x for k,x in a.items()if k!='bufferView'},'logicalView':{**{k:x for k,x in v.items()if k!='byteOffset'},'bytesSha256':H(ps[i])}})
 need(referencedViews|imageViews==set(range(len(views))) and not referencedViews&imageViews,'all bufferViews accounted for')
 # No other bufferView reference can be silently normalized.
 def checkRefs(x,path=()):
  if isinstance(x,list):
   for i,a in enumerate(x):checkRefs(a,path+(i,))
  elif isinstance(x,dict):
   for k,v in x.items():
    if k=='extras':continue
    if k=='bufferView':need(path[0]in ('accessors','images'),'unsupported bufferView reference')
    elif k!='bufferViews':checkRefs(v,path+(k,))
 checkRefs(j)
 usedT=set();usedS=set();usedI=set();slots=[];encodedSlots=[]
 def tex(i,path):
  i=index(i,len(textures),'texture index');usedT.add(i);t=textures[i]
  need(set(t)<= {'sampler','source','name'} and 'sampler'in t and 'source'in t,'unsupported texture extension')
  im=index(t['source'],len(images),'texture source');sa=index(t['sampler'],len(samplers),'texture sampler');usedI.add(im);usedS.add(sa)
  value={**{k:v for k,v in t.items()if k not in ('source','sampler')},'logicalSampler':samplers[sa],'logicalImage':imRows[im]}
  slots.append((path,value));encodedSlots.append((path,encRows[im]));return value
 def material(x,path):
  if isinstance(x,list):return [material(v,path+(i,))for i,v in enumerate(x)]
  if not isinstance(x,dict):return x
  out={}
  for k,v in x.items():
   if k=='extras':out[k]=v
   elif k.endswith('Texture') and isinstance(v,dict) and 'index'in v:
    out[k]={**{a:b for a,b in v.items()if a!='index'},'logicalTexture':tex(v['index'],path+(k,))}
   else:out[k]=material(v,path+(k,))
  return out
 mats=[material(m,(i,))for i,m in enumerate(j['materials'])]
 need(usedT==set(range(len(textures))) and usedI==set(range(len(images))) and usedS==set(range(len(samplers))),'unreferenced texture/image/sampler, do not omit')
 leave={k:v for k,v in j.items()if k not in ('materials','textures','images','samplers','bufferViews','buffers','accessors')}
 return {'rawOther':leave,'accessors':acc,'materials':mats,'logicalSlots':slots,'encodedSlots':encodedSlots,'images':len(images),'textures':len(textures),'samplers':len(samplers),'uniqueImageViews':len(imageViews)}
def firstdiff(a,b,path=''):
 if type(a)!=type(b):return {'path':path,'priorType':type(a).__name__,'candidateType':type(b).__name__}
 if isinstance(a,dict):
  if a.keys()!=b.keys():return {'path':path,'priorKeys':list(a),'candidateKeys':list(b)}
  for k in a:
   d=firstdiff(a[k],b[k],path+'/'+str(k))
   if d:return d
 elif isinstance(a,(list,tuple)):
  if len(a)!=len(b):return {'path':path,'priorLen':len(a),'candidateLen':len(b)}
  for i,(x,y)in enumerate(zip(a,b)):
   d=firstdiff(x,y,path+'/'+str(i))
   if d:return d
 elif a!=b:return {'path':path,'prior':a,'candidate':b}
 return None
r={'terminal':'HOLD_HIBIKI_FACADE_FALLBACK_ISOLATION_NATIVE_RAW_INDEPENDENT_COMPARE','scope':'same-native private candidate raw logical per-slot reference vs prior private preencode B; not legacy raw byte waiver, no renderer/browser/production/video/package admission','rendererAdmission':False,'videoAdmission':False,'packageAdmission':False}
try:
 need(not OUT.exists(),'fresh proof path')
 a=(A/'offline-diagnostic.glb').read_bytes();b=(B/'offline-diagnostic.glb').read_bytes();ar=load(A/'receipt.json');br=load(B/'receipt.json')
 need(H(a)==REF and H((A/'receipt.json').read_bytes())=='b960812a065a76afd3a3553947cb93a1514097949294113ce13319f2e410a170','prior exact raw and receipt')
 need(br['terminal']=='HIBIKI_FACADE_FALLBACK_ISOLATION_NATIVE_RAW_DIAGNOSTIC_ONLY' and br['sourceInventory']=={'files':1258,'sha256':PIN,'algorithm':'sorted-src-path-NUL-size-NUL-sha256-LF-v1'} and H(b)==br['output']['fileSha'] and len(b)==br['output']['size'],'current actual raw terminal and source')
 need(br['memoReceiptSha']=='62b69fb5910343b70f36eceddb538b627b4627ea3d19134adad36a397d82a668' and br['memoRosterSha']=='25df8323bf50bcd8807e964543325e1706236758f357f8681678f1637b4c4e36' and br['privateReferenceReceiptSha']==H((A/'receipt.json').read_bytes()) and br['privateReferenceRawSha']==REF,'exact previous memo/private evidence')
 memo=load(P('/tmp/hibiki-retail-1258-memo-v2-noencode-census/receipt.json'))
 need(H(P('/tmp/hibiki-retail-1258-memo-v2-noencode-census/receipt.json').read_bytes())==br['memoReceiptSha'] and memo['terminal']=='HIBIKI_MEMO_V2_STAGE_PROSPECTIVE_BUDGET_PASS_NO_ENCODE_ONLY','prior no-encode prospective source')
 need(br['atomicSourceRestored'] is True and br['sourceRestoredBeforeTerminal'] is True and br['priorIdentityCensusExact'] is True and br['noEncodeBeforeProjectedGate'] is True and br['identityRosterSha']==br['memoRosterSha'] and br['projectedEncoder']==memo['projectedEncoder'] and {k:v for k,v in br['adapter'].items()if k!='facadeFallbackSourceIsolated'}==memo['adapter']and br['adapter']['facadeFallbackSourceIsolated']==1 and br['identityCensus']==memo['identityCensus'],'actual memo repeated exactly and source restored')
 need(H((B/'source-identity-roster.json').read_bytes())==br['memoRosterSha'],'identity roster bytes actual')
 q=br['serializedEncoder'];need(q=={'maxActive':1,'active':0,'enqueued':19,'resolved':19,'rejected':0,'encodedRgbaBudget':7094272} and br['output']['imageCount']==19 and q['enqueued']<=512 and q['encodedRgbaBudget']<=128*1024*1024,'actual exact19 and original cap')
 need(a==b,'whole actual raw bytes exact prior private B; no logical-only waiver')
 need(br['instrumentHoldReceiptSha']=='2ef788f62556c3daa2066f4e5286d4c9e20f435456f64669ad6038a63b7f3487','instrumented prior HOLD exact')
 obs=br['sourceMutationObservations'];need([q['changedCount']for q in obs]==[0,0,0,0] and [q['restoredExpected']for q in obs]==[False,True,True,True] and all(q['sourceSlots']==875 for q in obs),'all 875 original source references and versions exact at every boundary')
 fp=br['fallbackProofRows'];need(len(fp)==4 and [q['isolated']for q in fp]==[True,True,True,False] and [q['liveSlotRestored']for q in fp]==[False,True,True,True] and all(q['sourceProof']==fp[0]['sourceProof']for q in fp),'original fallback base/mip bytes and versions unchanged')
 need(fp[1]['writerSourceVersion']==fp[0]['writerSourceVersion']+1 and fp[2]['writerSourceVersion']==fp[1]['writerSourceVersion'] and fp[3]['writerSourceVersion']==fp[0]['sourceProof']['sourceVersion'],'only detached source writer version changes')
 need(br['fallbackProofReadBytes']==191180 and br['adapter']['rawReadBytes']+br['fallbackProofReadBytes']<=128*1024*1024,'source proof reads inside unchanged cap')
 r['wholeRawByteExact']=True;r['originalSourceMutationCount']=0;r['fallbackIsolationProof']=fp;r['sourceProofCombinedReadBytes']=br['adapter']['rawReadBytes']+br['fallbackProofReadBytes']
 need(not any(br[k]for k in ('rendererAdmission','videoAdmission','packageAdmission')),'no external admission')
 for k in ('nativeSha','rawRoster','canonicalSha','fixtureRows','assetRoster','cgEvidence','rawRoles'):
  need(ar[k]==br[k],'receipt exact '+k)
 for f in ('parsed-source.json','canonical-source.json'):need((A/f).read_bytes()==(B/f).read_bytes(),'source exact '+f)
 x=logical(a);y=logical(b)
 r.update({'priorRawSha':H(a),'candidateRawSha':H(b),'priorImages':x['images'],'candidateImages':y['images'],'priorTextures':x['textures'],'candidateTextures':y['textures'],'priorSamplers':x['samplers'],'candidateSamplers':y['samplers'],'priorUniqueViews':x['uniqueImageViews'],'candidateUniqueViews':y['uniqueImageViews'],'priorLogicalSlots':len(x['logicalSlots']),'candidateLogicalSlots':len(y['logicalSlots']),'priorEncodes':ar['serializedEncoder']['enqueued'],'candidateEncodes':br['serializedEncoder']['enqueued'],'actualAdapter':br['adapter'],'census':br['identityCensus']})
 for k in ('rawOther','accessors','materials','logicalSlots'):
  d=firstdiff(x[k],y[k],k)
  if d:r['firstDifference']=d;raise ValueError('semantic/geometry difference '+k)
 r['geometryAndLogicalSlotExact']=True;r['logicalEncodedPngByteMatches']=sum(a==b for a,b in zip(x['encodedSlots'],y['encodedSlots']))
 r['sameEncodedPngPerLogicalSlot']=x['encodedSlots']==y['encodedSlots']
 r['performanceGate']={'candidateEncodes':br['serializedEncoder']['enqueued'],'targetMax':32,'passed':br['serializedEncoder']['enqueued']<=32 and br['serializedEncoder']['rejected']==0,'note':'original private cap512 held; no threshold change; source-certified memo/normal/MR staging restricted to explicit candidate'}
 r['terminal']='HIBIKI_FACADE_FALLBACK_ISOLATION_REAL_RAW_EXACT_SOURCE_PASS_ONLY' if r['performanceGate']['passed'] else 'HIBIKI_FACADE_FALLBACK_ISOLATION_NATIVE_RAW_PERFORMANCE_HOLD'
except Exception as e:r['error']=str(e)
with open(OUT,'x')as f:f.write(json.dumps(r,ensure_ascii=False,indent=2)+'\n')
print(r['terminal']);sys.exit(0 if r['terminal'].endswith('PASS_ONLY') else 2)
