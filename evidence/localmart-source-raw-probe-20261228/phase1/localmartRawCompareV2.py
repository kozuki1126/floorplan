#!/usr/bin/env python3
"""Independent read-only LOCAL MART phase1 A0/A1 raw geometry and whole-byte comparison. No rendering/admission."""
import argparse, hashlib, json, math, struct, sys, zlib
from pathlib import Path
SOURCE='7e1015248c99e6cfac7ca9e8b62042c447e33e1e5d850673be0eeea2a579aa07'
NATIVE='c386f9cf7ae453360be704bf6ed663dd489e4d9380c2030c9fa6ed41715988c0'
CANONICAL='71c0b53f8dfe0a62960cdffbc367381b9b32fcc7e16e83951a697e21097ac068'
PHASE0='217cb93ad25025d2dd92f4b1b40bce816b8939ef67a0d78343ea878124a68e34'
EXPORTER_SHA='318c588c527d03528a60610a4fc420018375a5c1bcf520e48f3666c5bc28d90d'
EXPORTER=Path('/tmp/offline-cg-source-localmart-1226-raw/node_modules/three/examples/jsm/exporters/GLTFExporter.js')
OPENINGS=['opening-mart-entry','opening-mart-glass-left','opening-mart-glass-right','opening-mart-receiving','opening-mart-stock']
MAX=32*1024*1024
sha=lambda b:hashlib.sha256(b).hexdigest()
def read(p,limit=MAX):
 if not p.is_file() or p.is_symlink() or p.resolve()!=p or not 0<p.stat().st_size<=limit:raise ValueError('nonregular/size '+str(p))
 b=p.read_bytes()
 if len(b)!=p.stat().st_size:raise ValueError('changed input '+str(p))
 return b
def need(v,m):
 if not v:raise ValueError(m)
def matrix(n):
 if 'matrix' in n:
  a=n['matrix'];need(len(a)==16 and all(math.isfinite(x) for x in a),'matrix');return a
 x,y,z,w=n.get('rotation',[0,0,0,1]);sx,sy,sz=n.get('scale',[1,1,1]);tx,ty,tz=n.get('translation',[0,0,0])
 need(all(math.isfinite(a) for a in [x,y,z,w,sx,sy,sz,tx,ty,tz]),'TRS')
 return [(1-2*y*y-2*z*z)*sx,(2*x*y+2*z*w)*sx,(2*x*z-2*y*w)*sx,0,(2*x*y-2*z*w)*sy,(1-2*x*x-2*z*z)*sy,(2*y*z+2*x*w)*sy,0,(2*x*z+2*y*w)*sz,(2*y*z-2*x*w)*sz,(1-2*x*x-2*y*y)*sz,0,tx,ty,tz,1]
def mul(a,b):return [sum(a[k*4+r]*b[c*4+k] for k in range(4)) for c in range(4) for r in range(4)]
I=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]
def transform(m,p):return [sum(m[k*4+r]*p[k] for k in range(3))+m[12+r] for r in range(3)]
def glb(raw):
 need(len(raw)>=28 and struct.unpack_from('<III',raw)==(0x46546c67,2,len(raw)),'GLB header')
 l,k=struct.unpack_from('<II',raw,12);need(l%4==0 and k==0x4e4f534a and l+28<=len(raw),'GLB JSON chunk');j=json.loads(raw[20:20+l]);bl,k=struct.unpack_from('<II',raw,20+l);need(k==0x004e4942 and 28+l+bl==len(raw),'GLB BIN length');data=memoryview(raw)[28+l:]
 need(len(j.get('buffers',[]))==1 and 'uri' not in j['buffers'][0] and 0<=len(data)-j['buffers'][0]['byteLength']<=3,'embedded buffer')
 def view(i):
  v=j['bufferViews'][i];start=v.get('byteOffset',0);n=v['byteLength'];need(v['buffer']==0 and 0<=start<=start+n<=len(data),'buffer view');return data[start:start+n]
 for i in range(len(j['bufferViews'])):view(i)
 return j,view
def png(b,offset):
 need(bytes(b[:8])==b'\x89PNG\r\n\x1a\n','PNG sig');p=8;ihdr=None;end=False;idat=0
 while p<len(b):
  need(p+12<=len(b),'PNG chunk');n=struct.unpack_from('>I',b,p)[0];need(p+n+12<=len(b),'PNG chunk length');k=bytes(b[p+4:p+8]);payload=b[p+8:p+8+n]
  need(zlib.crc32(bytes(b[p+4:p+8+n]))==struct.unpack_from('>I',b,p+8+n)[0],'PNG CRC')
  if p==8:need(k==b'IHDR' and n==13,'PNG IHDR');ihdr=struct.unpack_from('>II',payload)
  if k==b'IDAT':idat+=1
  p+=n+12
  if k==b'IEND':need(n==0,'PNG IEND zero data');end=True;break
 need(end and idat and ihdr and 0<ihdr[0]<=2048 and 0<ihdr[1]<=2048,'PNG dimensions')
 # Pinned Three r185 processBufferViewImage copies the complete PNG Blob into
 # getPaddedArrayBuffer, stores padded byteLength. Payload must end at IEND;
 # only exact derived zero-fill alignment bytes in the *GLB envelope* remain.
 pad=(4-p%4)%4;need(offset%4==0 and len(b)%4==0 and len(b)-p==pad and bytes(b[p:])==bytes(pad),'exact pinned exporter zero alignment')
 return {'width':ihdr[0],'height':ihdr[1],'bufferViewSha256':sha(b),'bufferViewBytes':len(b),'payloadSha256':sha(b[:p]),'payloadBytes':p,'zeroAlignmentBytes':pad}
def analyze(p,arm,p0):
 sb=read(p/'supervisor.json',65536);s=json.loads(sb);rb=read(p/'worker'/'receipt.json',16*1024*1024);r=json.loads(rb);mb=read(p/'manifest.json',65536);m=json.loads(mb);raw=read(p/'worker'/'offline-diagnostic.glb')
 need(s['terminal']=='LOCALMART_PHASE1_SUPERVISOR_RAW_DISCOVERY_ONLY' and s['workerExit']['code']==0 and s['arm']==arm and r['arm']==arm and m['arm']==arm,'terminal arm')
 need(s['manifestSha']==r['manifestSha']==sha(mb) and s['workerReceiptSha']==sha(rb) and s['rawObserved']['sha256']==r['output']['fileSha']==sha(raw) and r['output']['size']==len(raw),'raw exact observed receipt')
 need(s['sourceInventory']==s['sourceAfter']==r['sourceInventory'] and r['sourceInventory']['sha256']==SOURCE and r['nativeSha']==NATIVE and r['canonicalSha']==CANONICAL and r['phase0ReceiptSha']==PHASE0,'source lineage')
 need(all(x[k] is False for x in [s,r] for k in ['rendererAdmission','videoAdmission','packageAdmission']),'admission flags')
 j,view=glb(raw);nodes=j['nodes'];world={};parent={}
 def visit(i,m,par):
  need(i not in world,'duplicate or cycle raw node');n=nodes[i];w=mul(m,matrix(n));world[i]=w;parent[i]=par
  for c in n.get('children',[]):visit(c,w,i)
 for i in j['scenes'][j.get('scene',0)]['nodes']:visit(i,I,None)
 need(len(world)==len(nodes),'unreachable raw node')
 actual={}
 for i,n in enumerate(nodes):
  u=n.get('extras',{})
  if 'importedAssetVerifiedSha256' in u:
   fid=u.get('selectableId');need(fid not in actual,'duplicate fixture root');actual[fid]=i
 expected={x['id']:x for x in p0['importRows']};need(actual.keys()==expected.keys() and len(actual)==21,'exact21 fixture IDs')
 alltri=0;maxe=0;outrows=[]
 def descend(i):
  yield i
  for c in nodes[i].get('children',[]):yield from descend(c)
 for fid,i in sorted(actual.items()):
  x=expected[fid];u=nodes[i]['extras'];need(u['importedAssetVerifiedSha256']==x['assetSha'] and u['importedAssetId']==x['assetId'] and u['importedAssetVerifiedLod']=='near' and u['importedAssetUniformScaleMicrounits']==1000000 and u['levelId']=='level_ground','raw fixture identity '+fid)
  lo=[math.inf]*3;hi=[-math.inf]*3;tri=0;vertices=0
  for t in descend(i):
   n=nodes[t]
   if 'mesh' not in n:continue
   for prim in j['meshes'][n['mesh']]['primitives']:
    need(prim.get('mode',4)==4,'triangle primitive')
    a=j['accessors'][prim['attributes']['POSITION']];need(a['componentType']==5126 and a['type']=='VEC3' and not a.get('sparse'),'source float POSITION accessor')
    v=j['bufferViews'][a['bufferView']];b=view(a['bufferView']);off=a.get('byteOffset',0);stride=v.get('byteStride',12);count=a['count'];need(count>0 and stride>=12 and off>=0 and off+(count-1)*stride+12<=len(b),'POSITION buffer bounds')
    c=j['accessors'][prim['indices']]['count'] if 'indices'in prim else count;need(c%3==0,'triangle index count');tri+=c//3
    for k in range(count):
     q=transform(world[t],struct.unpack_from('<fff',b,off+k*stride));need(all(math.isfinite(v) for v in q),'finite transformed vertices');vertices+=1
     lo=[min(a,v) for a,v in zip(lo,q)];hi=[max(a,v) for a,v in zip(hi,q)]
  e=x['expectedWorldAabb'];err=max(abs(a-b)*1000 for aa,bb in [(lo,e['min']),(hi,e['max'])] for a,b in zip(aa,bb));need(vertices>0 and err<=.1 and tri==x['rootEvidence']['triangles'],'raw transformed fixture AABB/triangles '+fid);alltri+=tri;maxe=max(maxe,err);outrows.append({'id':fid,'rawTriangles':tri,'worldAabb':{'min':lo,'max':hi},'maxErrorMm':err,'vertices':vertices})
 need(alltri==46066,'raw fixture triangle sum')
 opens=sorted(u.get('selectableId') for n in nodes if (u:=n.get('extras',{})).get('selectableType')=='opening' and 'mesh' not in n);need(opens==OPENINGS,'raw unique authored five opening groups')
 roots=[n for n in nodes if n.get('name')=='Floorplan_DetailedExportModel'];need(len(roots)==1,'raw detailed root');g=roots[0]['extras']['cgExport'];need(g['ceilingPolicy']=='include-registered' and g['registeredCeilingIds']==g['includedCeilingIds']==[] and 'tenantAuthoredReference' not in g,'no registered ceiling or tenant override')
 imgs=[];imageViews={im['bufferView'] for im in j.get('images',[])}
 def otherrefs(x):
  if isinstance(x,dict):
   for k,v in x.items():
    if k=='bufferView':yield v
    else:yield from otherrefs(v)
  elif isinstance(x,list):
   for v in x:yield from otherrefs(v)
 refs=set(otherrefs({k:v for k,v in j.items() if k!='images'}));need(not imageViews&refs,'image-exclusive bufferView references')
 views=j['bufferViews']
 for i in imageViews:
  a=views[i];a0=a.get('byteOffset',0);a1=a0+a['byteLength'];need(set(a)<= {'buffer','byteOffset','byteLength'},'exact image view shape')
  for k,b in enumerate(views):
   if k==i:continue
   b0=b.get('byteOffset',0);b1=b0+b['byteLength'];need(a1<=b0 or b1<=a0,'image view exclusive byte interval')
 for im in j.get('images',[]):
  need(im.get('mimeType')=='image/png' and 'uri' not in im,'embedded PNG only');i=im['bufferView'];imgs.append({'bufferView':i,**png(view(i),views[i].get('byteOffset',0))})
 need(0<len(imgs)<=512 and len(imgs)==r['output']['imageCount'],'actual raw image count')
 return raw,rb,{'arm':arm,'rawSha':sha(raw),'rawBytes':len(raw),'workerReceiptSha':sha(rb),'manifestSha':sha(mb),'rawFixtureTriangles':alltri,'maxAabbErrorMm':maxe,'fixtures':outrows,'openingIds':opens,'rawNodeCount':len(nodes),'images':imgs,'rawMaterialCount':len(j.get('materials',[])),'rawMeshes':len(j.get('meshes',[])),'uniqueImageBufferViews':len(imageViews),'imageViewsExclusive':True,'imageExporterSha256':EXPORTER_SHA}
def main():
 a=argparse.ArgumentParser();a.add_argument('a0',type=Path);a.add_argument('a1',type=Path);a.add_argument('--phase0',type=Path,default=Path('/tmp/offline-cg-result-localmart-phase0-v1/worker/receipt.json'));z=a.parse_args();out={'terminal':'HOLD','scope':'independent raw pair and raw fixture coordinate math only; no visual or renderer admission','rendererAdmission':False,'videoAdmission':False,'packageAdmission':False,'arms':{}}
 try:
  eb=read(EXPORTER.resolve(),1024*1024);need(sha(eb)==EXPORTER_SHA,'pinned exporter padding implementation');out['pngEnvelopeContract']={'exporterSha256':EXPORTER_SHA,'source':str(EXPORTER),'scope':'PNG payload ends at IEND, exact 4-byte zero-aligned image bufferView envelope only; raw bytes unchanged; prior strict comparator HOLD preserved'};pb=read(z.phase0,2*1024*1024);need(sha(pb)==PHASE0,'actual phase0 receipt exact');p0=json.loads(pb)
  ra,wa,aa=analyze(z.a0,'A0',p0);out['arms']['A0']=aa;rb,wb,bb=analyze(z.a1,'A1',p0);out['arms']['A1']=bb
  out['wholeGlbByteExact']=ra==rb
  old=aa['manifestSha'].encode();new=bb['manifestSha'].encode();needle=b'"arm": "A0"';repl=b'"arm": "A1"'
  out['workerReceiptByteExactExceptDeclaredArmManifest']=wa.count(old)==1 and wa.count(needle)==1 and wa.replace(old,new).replace(needle,repl)==wb
  need(out['wholeGlbByteExact'] and out['workerReceiptByteExactExceptDeclaredArmManifest'],'whole raw and worker receipt exact pair gate')
  out['terminal']='LOCALMART_RAW_A0_A1_STATIC_REFERENCE_PASS_ONLY'
 except Exception as e:out['error']=str(e)
 print(json.dumps(out,ensure_ascii=False,indent=2));return 0 if out['terminal']=='LOCALMART_RAW_A0_A1_STATIC_REFERENCE_PASS_ONLY' else 2
if __name__=='__main__':sys.exit(main())
