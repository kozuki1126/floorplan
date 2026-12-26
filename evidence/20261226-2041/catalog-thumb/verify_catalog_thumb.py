"""Independent pure-Python raw/source/pixel proof. No bpy or GLB renderer.
--preflight reads source only. --encode verifies source and each one rendered raw,
writes exact 128px WebP candidate files and receipt once. --verify rechecks the
existing candidate bytes and independent pixel/metadata gates without writing.
No image qualifies until entire independent gate passes and visual review separately.
"""
import argparse,csv,hashlib,io,json,math,re,struct,zipfile,zlib
from pathlib import Path
from PIL import Image,ImageChops,__version__ as PIL_VERSION,features
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
digest=lambda b:hashlib.sha256(b).hexdigest()
def close(a,b,tol):return len(a)==len(b) and all(abs(x-y)<=tol for x,y in zip(a,b))
def dot(a,b):return sum(x*y for x,y in zip(a,b))
def glb_positions(p):
 b=p.read_bytes();magic,version,l=struct.unpack_from('<4sII',b)
 assert magic==b'glTF' and version==2 and l==len(b)
 n,kind=struct.unpack_from('<I4s',b,12);assert kind==b'JSON'
 g=json.loads(b[20:20+n]);m,kind=struct.unpack_from('<I4s',b,20+n);assert kind==b'BIN\x00' and 28+n+m==len(b)
 bin=b[28+n:];assert not g.get('images') and len(g.get('buffers',[]))==1 and 'uri' not in g['buffers'][0]
 assert all(not any(k in o for k in ('matrix','translation','rotation','scale','skin')) for o in g['nodes'])
 assert all(x.get('alphaMode','OPAQUE')=='OPAQUE' for x in g['materials'])
 pts=[];tri=0
 for mesh in g['meshes']:
  for pr in mesh['primitives']:
   assert pr.get('mode',4)==4
   idx=g['accessors'][pr['indices']];assert idx['type']=='SCALAR' and idx['count']%3==0;tri+=idx['count']//3
   ac=g['accessors'][pr['attributes']['POSITION']];assert ac['type']=='VEC3' and ac['componentType']==5126 and not ac.get('sparse')
   bv=g['bufferViews'][ac['bufferView']];assert bv['buffer']==0
   start=bv.get('byteOffset',0)+ac.get('byteOffset',0);stride=bv.get('byteStride',12);assert stride>=12
   for k in range(ac['count']):
    x,y,z=struct.unpack_from('<fff',bin,start+k*stride)
    assert all(math.isfinite(v) for v in (x,y,z));pts.append((x,-z,y)) # glTF Y-up -> Blender Z-up.
 assert pts
 return pts,tri,len(g['materials'])
def projection(pts,r):
 az,el=map(math.radians,(r['azimuthDeg'],r['elevationDeg']))
 right=(math.cos(az),math.sin(az),0.)
 up=(-math.sin(az)*math.sin(el),math.cos(az)*math.sin(el),math.cos(el))
 x=[dot(p,right) for p in pts];y=[dot(p,up) for p in pts]
 spans=[max(x)-min(x),max(y)-min(y)];scale=max(spans)/r['projectedMaxSpanFraction']
 return right,up,spans,scale
def preflight(root,spec):
 for path,h in spec['sourcePins'].items():assert sha(root/path)==h,path
 ledger=list(csv.DictReader((root/'assets/catalog/asset-ledger.csv').open()))
 assert len(ledger)==len({x['preset_id'] for x in ledger})==157
 registry=(root/'src/lib/verifiedImportRegistry.ts').read_text();builtin=(root/'src/lib/builtinAssets.ts').read_text()
 source=[]
 for i in spec['items']:
  p=root/i['nearPath'];assert p.stat().st_size==i['nearBytes'] and sha(p)==i['nearSHA'],i['id']
  assert registry.count(i['nearSHA'])==1 and i['id'] in registry and p.name in builtin and re.search(r"record\('"+re.escape(i['id'])+r"','near'",builtin)
  a=[x for x in ledger if x['preset_id']==i['id']];assert len(a)==1;a=a[0]
  assert [a['preset_manufacturer'],a['preset_model'],a['model_revision'],a['appearance_certification'],a['installation_certification']]==[i['maker'],i['model'],i['revision'],'illustrative-unverified','unverified']
  assert [int(a['preset_'+k+'_mm']) for k in ('width','depth','height')]==i['closedMm']
  assert a['source_archive']==i['sourceArchive'] and sha(root/i['sourceArchive'])==i['sourceArchiveSHA']
  with zipfile.ZipFile(root/i['sourceArchive']) as z:
   assert z.read(i['sourceMember'])==p.read_bytes()
   script=z.read(i['sourceRenderScript']);assert b'-3' in script or b'-4' in script
  assert sha(root/i['evidenceArchive'])==i['evidenceArchiveSHA']
  with zipfile.ZipFile(root/i['evidenceArchive']) as z:assert digest(z.read(i['evidenceMember']))==i['evidenceSHA']
  pts,tri,mats=glb_positions(p);mn=[min(v[k] for v in pts) for k in range(3)];mx=[max(v[k] for v in pts) for k in range(3)]
  bounds=[1000*(mx[k]-mn[k]) for k in range(3)]
  assert close(bounds,i['closedMm'],.01) and abs(mn[2]*1000)<.01
  assert [tri,mats]==[i['tri'],i['materials']]
  right,up,spans,scale=projection(pts,spec['recipe'])
  source.append({'id':i['id'],'nearSHA':i['nearSHA'],'archiveNearExact':True,'priorEvidenceMemberExact':True,'sourceRenderScriptSHA':digest(script),'registryScope':'illustrative-unverified','sourceURL':i['sourceURL'],'nominalMm':i['nominalMm'],'closedReferenceMm':i['closedMm'],'rawBoundsMm':bounds,
   'right':right,'up':up,'projectedSpanM':spans,'orthoScale':scale,'triangles':tri,'materials':mats,'face':i['face']})
 return source
def png_chunks(b):
 assert b[:8]==b'\x89PNG\r\n\x1a\n';pos=8;names=[]
 while pos<len(b):
  n=struct.unpack_from('>I',b,pos)[0];tag=b[pos+4:pos+8];payload=b[pos+8:pos+8+n];crc=struct.unpack_from('>I',b,pos+8+n)[0]
  assert zlib.crc32(tag+payload)&0xffffffff==crc
  names.append(tag.decode());pos+=12+n
  if tag==b'IEND':break
 assert pos==len(b) and names[0]=='IHDR' and names[-1]=='IEND'
 return names
def webp_chunks(b):
 assert b[:4]==b'RIFF' and b[8:12]==b'WEBP' and struct.unpack_from('<I',b,4)[0]+8==len(b)
 pos=12;names=[]
 while pos<len(b):
  tag=b[pos:pos+4];n=struct.unpack_from('<I',b,pos+4)[0];names.append(tag.decode());pos+=8+n+(n%2)
 assert pos==len(b) and names.count('VP8L')==1 and set(names)<= {'VP8X','VP8L'},names
 return names
def pixels(im,r,expect_span):
 assert im.mode=='RGBA' and im.size==(r['publishResolution'],)*2
 n=im.width;alpha=im.getchannel('A');mask=alpha.point(lambda x:255 if x>=r['alphaThreshold'] else 0)
 bb=mask.getbbox();assert bb is not None
 hist=alpha.histogram();coverage=sum(hist[r['alphaThreshold']:])/(n*n);opaque=sum(hist[r['alphaOpaqueThreshold']:])/(n*n)
 pad=[bb[0],bb[1],n-bb[2],n-bb[3]]
 measured=[bb[2]-bb[0],bb[3]-bb[1]]
 assert min(pad)>=r['minPaddingPx'],pad
 assert close(measured,expect_span,r['bboxTolerancePx']),(measured,expect_span)
 assert r['alphaSilhouetteFraction'][0]<=coverage<=r['alphaSilhouetteFraction'][1],('alpha coverage',coverage)
 assert hist[0]>0 and opaque>0 and hist[0]+hist[255]<n*n,('alpha edge/opaque',hist[0],hist[255])
 assert len({p[:3] for p in im.getdata() if p[3]>=247})>=16,'flat uniform content'
 return {'alphaBBoxPx':list(bb),'alphaPaddingPx':pad,'alphaCoverage':coverage,'opaqueCoverage':opaque,'transparentPixels':hist[0],'projectionSpanPx':expect_span,'measuredSpanPx':measured}
def main():
 ap=argparse.ArgumentParser();ap.add_argument('--root',type=Path,required=True);ap.add_argument('--pins',type=Path,required=True)
 group=ap.add_mutually_exclusive_group(required=True);group.add_argument('--preflight',action='store_true');group.add_argument('--encode',action='store_true');group.add_argument('--verify',action='store_true')
 ap.add_argument('--render-dir',type=Path);ap.add_argument('--out',type=Path);args=ap.parse_args()
 spec=json.loads(args.pins.read_text());r=spec['recipe'];source=preflight(args.root,spec)
 if args.preflight:
  print(json.dumps({'status':'SOURCE_PREFLIGHT_PASS_ONLY','pinsSHA':sha(args.pins),'source':source},indent=2));return
 assert args.render_dir and args.out
 assert PIL_VERSION==r['encoder']['pillowVersion'] and features.check('webp')
 rr=json.loads((args.render_dir/'render-receipt.json').read_text())
 assert rr['status']=='RENDER_COMPLETE_NOT_ADMISSION' and rr['pinsSHA256']==sha(args.pins) and rr['recipe']==r and rr['scope']==spec['scope']
 assert len(rr['items'])==len(source)==len(spec['items'])==3
 if args.encode:assert not args.out.exists();args.out.mkdir()
 else:assert args.out.is_dir()
 result={'status':'RUNNING','pinsSHA':sha(args.pins),'renderReceiptSHA':sha(args.render_dir/'render-receipt.json'),'encoder':{'pillow':PIL_VERSION,'libwebp':features.version_module('webp')},'source':source,'items':[],'scope':spec['scope'],'appearanceVerified':False,'admission':False}
 try:
  for i,p,s in zip(spec['items'],rr['items'],source):
   assert p['id']==s['id']==i['id'] and p['nearSHA']==s['nearSHA'] and p['geometryMaterialUnchanged'] is True and p['face']==s['face'] and p['triangles']==s['triangles'] and p['meshCount']==s['materials']
   assert re.fullmatch('[0-9a-f]{64}',p['geometryMaterialSHA256'])
   assert close(p['worldBoundsMm'],s['rawBoundsMm'],.01) and abs(p['floorMm'])<.01 and close(p['cameraRight'],s['right'],1e-6) and close(p['cameraUp'],s['up'],1e-6)
   assert abs(p['orthoScale']-s['orthoScale'])<1e-5 and close(p['projectedSpanM'],s['projectedSpanM'],1e-5)
   raw=args.render_dir/p['rawPNG'];assert raw.name==i['id']+'.raw.png' and raw.stat().st_size==p['rawBytes'] and sha(raw)==p['rawSHA256']
   chunks=png_chunks(raw.read_bytes())
   with Image.open(raw) as rawim:
    assert rawim.format=='PNG' and rawim.mode=='RGBA' and rawim.size==(r['sourceRawResolution'],)*2
    resized=rawim.resize((r['publishResolution'],)*2,Image.Resampling.LANCZOS)
    resized.info.clear() # strip metadata only; do not change RGB or alpha pixels
   # Deterministic encoder: compressed bytes must repeat exactly in memory (no re-render).
   def encode():
    buf=io.BytesIO();resized.save(buf,format='WEBP',lossless=True,method=6,quality=100,exact=True);return buf.getvalue()
   b=encode();assert b==encode(),'nondeterministic encoder'
   h=digest(b);name=i['id']+'-'+i['nearSHA'][:16]+'-'+h[:16]+'.webp';f=args.out/name
   if args.encode:assert not f.exists();f.write_bytes(b) # preserve encoded evidence even on later pixel gate failure
   else:assert f.read_bytes()==b
   row={'id':i['id'],'maker':i['maker'],'model':i['model'],'revision':i['revision'],'nearSHA':i['nearSHA'],'rawSHA':p['rawSHA256'],'imageSHA':h,'imageBytes':len(b),'path':name,'sourcePNGChunks':chunks,'state':'HOLD_UNVERIFIED'}
   result['items'].append(row)
   assert len(b)<=r['maxBytes'],('byte cap',len(b));row['webpChunks']=webp_chunks(b)
   with Image.open(io.BytesIO(b)) as im:
    im.load();assert im.format=='WEBP' and im.mode=='RGBA' and im.n_frames==1
    assert not set(im.info)&{'exif','icc_profile','xmp'},im.info.keys()
    assert im.tobytes()==resized.tobytes(),'WebP changed resized RGBA pixels'
    expect_span=[r['publishResolution']*v/s['orthoScale'] for v in s['projectedSpanM']]
    row.update(pixels(im,r,expect_span));row['rgbaSHA']=digest(im.tobytes());row['state']='PIXEL_SOURCE_PASS_VISUAL_REVIEW_PENDING'
  assert len({x['imageSHA'] for x in result['items']})==3
  assert sum(x['imageBytes'] for x in result['items'])<=r['totalMaxBytes']
  assert len(list(args.out.glob('*.webp')))==3 and not list(args.out.glob('*.svg')) and not list(args.out.glob('*.png'))
  result['status']='PASS_STATIC_THUMBNAIL_PIXELS_SOURCE_ONLY'
 except Exception as e:
  result['status']='HOLD';result['error']=repr(e);raise
 finally:
  if args.encode:(args.out/'image-proof.json').write_text(json.dumps(result,indent=2)+'\n')
  print(json.dumps(result,indent=2))
if __name__=='__main__':main()
