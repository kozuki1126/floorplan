"""Losslessly dedup A1 PNG against A0 by exact PNG chunk bytes.
Only 4 tEXt date/render-time chunks differ per view; IDAT and all other chunks exact.
Record whole A1 chunk bytes with CRC and prove reconstruction byte-exact."""
import pathlib,struct,hashlib,zlib,base64,json,sys
p=pathlib.Path(sys.argv[1])
def sha(b):return hashlib.sha256(b).hexdigest()
def chunks(b):
 assert b[:8]==b'\x89PNG\r\n\x1a\n';off=8;ls=[]
 while off<len(b):
  n=struct.unpack_from('>I',b,off)[0];c=b[off+4:off+8];d=b[off+8:off+8+n];crc=b[off+8+n:off+12+n]
  assert int.from_bytes(crc,'big')==zlib.crc32(c+d)&0xffffffff
  ls.append(b[off:off+n+12]);off+=n+12
 assert off==len(b)
 return ls
rows=[]
for name in ['front-oblique','rear-oblique']:
 a=(p/'studio'/(name+'.png')).read_bytes();b=(p/'studio-v3-A1'/(name+'.png')).read_bytes();aa=chunks(a);bb=chunks(b)
 assert len(aa)==len(bb)
 diffs=[]
 for i,(x,y) in enumerate(zip(aa,bb)):
  if x==y:continue
  assert x[4:8]==y[4:8]==b'tEXt'
  key=x[8:-4].split(b'\x00')[0]
  assert key==y[8:-4].split(b'\x00')[0] and key in [b'Date',b'RenderTime',b'cycles.ViewLayer.total_time',b'cycles.ViewLayer.render_time']
  diffs.append({'index':i,'key':key.decode(),'oldChunkSha256':sha(x),'newChunkSha256':sha(y),'newChunkBase64':base64.b64encode(y).decode()})
 assert len(diffs)==4
 restored=aa.copy()
 for d in diffs:
  assert sha(restored[d['index']])==d['oldChunkSha256']
  restored[d['index']]=base64.b64decode(d['newChunkBase64']);assert sha(restored[d['index']])==d['newChunkSha256']
 recovered=a[:8]+b''.join(restored);assert recovered==b;assert chunks(recovered)==bb
 (p/'studio-v3-A1'/(name+'.reconstructed.png')).write_bytes(recovered)
 rows.append({'view':name,'A0Sha256':sha(a),'A1Sha256':sha(b),'A1Bytes':len(b),'chunkCount':len(aa),'unchangedChunkCount':len(aa)-4,'allIDATExact':True,'patches':diffs,'reconstructedByteExact':True})
print(json.dumps({'terminal':'LOSSLESS_A1_PNG_CHUNK_DEDUP_PASS','baseA0ManifestGit':'af1b7a07ae57b77ca81b901be85d7a34a3e7df94','reconstruct':'read exact A0 PNG, parse chunks, verify old hash for each index, replace with decoded new chunk bytes; join PNG signature + all chunks, verify A1 SHA256','rows':rows},indent=2))
