import json,struct,hashlib,io,collections,sys
from PIL import Image,ImageChops
def sha(b):return hashlib.sha256(b).hexdigest()
def load(p):
 raw=open(p,'rb').read();assert raw[:4]==b'glTF' and struct.unpack_from('<II',raw,4)==(2,len(raw))
 n=struct.unpack_from('<I',raw,12)[0];assert raw[16:20]==b'JSON' and raw[24+n:28+n]==b'BIN\0'
 j=json.loads(raw[20:20+n]);return j,raw[28+n:],sha(raw)
def view(j,b,i):
 v=j['bufferViews'][i]; assert v['buffer']==0;off=v.get('byteOffset',0);assert 0<=off<=len(b) and off+v['byteLength']<=len(b);return b[off:off+v['byteLength']]
def roles(j,i):
 tt={k for k,t in enumerate(j['textures']) if t.get('source')==i}; out=[]
 def walk(d,path,mat):
  if isinstance(d,dict):
   if path and path[-1].endswith('Texture') and d.get('index') in tt:out.append({'material':mat,'role':'.'.join(path),'texture':d['index']})
   for k,v in d.items():walk(v,path+[k],mat)
  elif isinstance(d,list):
   for x,v in enumerate(d):walk(v,path+[str(x)],mat)
 for k,m in enumerate(j['materials']):walk(m,[],{'index':k,'name':m.get('name')})
 return out
j0,b0,h0=load(sys.argv[1]);j1,b1,h1=load(sys.argv[2]);assert h0=='6d1ad9558e4e65a6e37d961ac97c493c8fa5d6fc9d616aa4c6980f1711cd5d87' and h1=='7391c4c8e878bc4d2f87f19fc72016d8dbec93b1423083b11866c261ff048a89'
fields={k:j0.get(k)==j1.get(k) for k in sorted(set(j0)|set(j1))}
i0={i['bufferView'] for i in j0['images']};i1={i['bufferView'] for i in j1['images']}
non0=[i for i in range(len(j0['bufferViews'])) if i not in i0];non1=[i for i in range(len(j1['bufferViews'])) if i not in i1]
assert non0==non1
nonimageExact=[i for i in non0 if j0['bufferViews'][i]==j1['bufferViews'][i] and view(j0,b0,i)==view(j1,b1,i)]
assert len(j0['images'])==len(j1['images'])
groups=collections.defaultdict(list)
for i in range(len(j0['images'])):
 a=view(j0,b0,j0['images'][i]['bufferView']);b=view(j1,b1,j1['images'][i]['bufferView']);groups[(sha(a),sha(b))].append(i)
rows=[]
for (sa,sb),ii in groups.items():
 i=ii[0];x=Image.open(io.BytesIO(view(j0,b0,j0['images'][i]['bufferView']))).convert('RGBA');y=Image.open(io.BytesIO(view(j1,b1,j1['images'][i]['bufferView']))).convert('RGBA');assert x.size==y.size
 diff=ImageChops.difference(x,y);ext=diff.getextrema();cnt=sum(1 for px in diff.getdata() if any(px));exact=x.tobytes()==y.tobytes()
 rows.append({'indices':ii,'oldRawSha':sa,'offlineRawSha':sb,'size':x.size,'decodedExact':exact,'oldRgbaSha':sha(x.tobytes()),'offlineRgbaSha':sha(y.tobytes()),'differentPixels':cnt,'maxChannelDelta':max(e[1] for e in ext),'channelRanges':ext,'roles':roles(j0,i) if not exact else []})
out={'scope':'independent Pillow RGBA comparison historical public direct GLB vs offline Skia actual; not browser equivalence or render/package admission','rawHashes':[h0,h1],'jsonFieldExact':fields,'nonimageBufferViews':len(non0),'nonimageBufferViewsExact':len(nonimageExact),'imageLogicalCount':len(j0['images']),'encodedImageExactCount':sum(len(x['indices']) for x in rows if x['oldRawSha']==x['offlineRawSha']),'decodedImageExactCount':sum(len(x['indices']) for x in rows if x['decodedExact']),'imageGroups':rows,'terminal':'OFFLINE_GLTF_GEOMETRY_EXACT_TEXTURE_BACKEND_DIFFERENCES_NO_APP_EQUIVALENCE'}
print(json.dumps(out,ensure_ascii=False,indent=2))
