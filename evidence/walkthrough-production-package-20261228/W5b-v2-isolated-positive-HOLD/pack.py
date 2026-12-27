import pathlib,hashlib,gzip,json,stat,base64,sys,zipfile,struct,io
r=pathlib.Path(sys.argv[1]);H=lambda x:hashlib.sha256(x).hexdigest();G=lambda x:hashlib.sha1(b'blob '+str(len(x)).encode()+b'\0'+x).hexdigest()
prior=json.loads("{\"032286a266e952ef90f0c1d3af5971f38dc39d1743f59bcd1cc21cfe98d39fcc\":{\"path\":\"A0/HOLD.png\",\"bytes\":271646,\"manifestGit\":\"462b793482f46571e509b34ddef261980b11b789\"},\"aec588b47f6c03ed158607fb77dd1e27f6a4357614fe856427b5c10d80ee1359\":{\"path\":\"A0/undo-current.sidecar.json\",\"bytes\":3308,\"manifestGit\":\"462b793482f46571e509b34ddef261980b11b789\"},\"649eb8d6487a540cca3c6f0b43faf10366175b1d8d658344ae98dba1a4afd626\":{\"path\":\"A0/before.dxf\",\"bytes\":59205,\"manifestGit\":\"462b793482f46571e509b34ddef261980b11b789\"},\"d06863318e8df903cb4716eecb05aa288cb49e2843fa6c4433b9718534b48d80\":{\"path\":\"A0/before.fixtures.csv\",\"bytes\":11570,\"manifestGit\":\"462b793482f46571e509b34ddef261980b11b789\"},\"0b24bdc84d970325d574377b1c782f63da02c7cbbbdb234bdf35aa9913806d60\":{\"path\":\"A0/before.json\",\"bytes\":56457,\"manifestGit\":\"462b793482f46571e509b34ddef261980b11b789\"},\"966e4902d5bcfe9e6965ea8dbe2b154ec70250714c8a9e625c8e8cb3633fa936\":{\"path\":\"A0/before.pdf\",\"bytes\":465921,\"manifestGit\":\"462b793482f46571e509b34ddef261980b11b789\"},\"a55cd9c5d42449f60501e8d5b08980a3db83464b951a63359f893d0488064f5a\":{\"path\":\"A0/before.png\",\"bytes\":399131,\"manifestGit\":\"462b793482f46571e509b34ddef261980b11b789\"},\"3768ff75c31a653550b09480458d88415b33b05781dd7d190c3711940c4bff5f\":{\"path\":\"A0/before.specifications.csv\",\"bytes\":18542,\"manifestGit\":\"462b793482f46571e509b34ddef261980b11b789\"},\"92b33b5d815b04be754227d422dc2503afb062609d216db18a9022b7890b88df\":{\"path\":\"A0/before.svg\",\"bytes\":78741,\"manifestGit\":\"462b793482f46571e509b34ddef261980b11b789\"},\"b06024f04e754acbad003625512e503b313c3f550748694da1743417b86b3ba0\":{\"path\":\"A0/before.zones.csv\",\"bytes\":1186,\"manifestGit\":\"462b793482f46571e509b34ddef261980b11b789\"},\"6d1ad9558e4e65a6e37d961ac97c493c8fa5d6fc9d616aa4c6980f1711cd5d87\":{\"path\":\"A0/direct-include-registered.glb\",\"bytes\":10983440,\"manifestGit\":\"462b793482f46571e509b34ddef261980b11b789\"},\"4094b0b7592f003dba1073436a9981926f7d2c4018b4e2d276aa43477836d950\":{\"path\":\"A0/direct-omit-cutaway.glb\",\"bytes\":10983436,\"manifestGit\":\"462b793482f46571e509b34ddef261980b11b789\"},\"019e1eb4a9bbc3bec3f462a6679dac2b1a9bada38edba82e405bfa44be86738e\":{\"path\":\"A0/edited.json\",\"bytes\":56458,\"manifestGit\":\"462b793482f46571e509b34ddef261980b11b789\"},\"08692bf9844ed4648f121ea9f34aed905fd92f1419524855c8d22276b21740d7\":{\"path\":\"A0/ordinary-before.glb\",\"bytes\":10986900,\"manifestGit\":\"462b793482f46571e509b34ddef261980b11b789\"},\"af358221cc3c1302cd54d617bc0d57b6be9d16a7af474cdd5e6b8f2e08585766\":{\"path\":\"report.json\",\"bytes\":16454,\"manifestGit\":\"462b793482f46571e509b34ddef261980b11b789\"}}")
if len(sys.argv)>2 and sys.argv[2]=='chunk':
 recipe=json.loads(sys.argv[3]);b=(r/recipe['path']).read_bytes()
 if recipe['kind']=='zip-minus-exact-stored-glb':b=b[:recipe['start']]+b[recipe['end']:]
 z=gzip.compress(b,compresslevel=9,mtime=0);i=int(sys.argv[4]);print(base64.b64encode(z[i*327680:(i+1)*327680]).decode());sys.exit(0)
paths={};objects={};objbytes={}
allpaths={p.relative_to(r).as_posix():p for p in sorted(r.rglob('*')) if p.is_file()}
hashes={k:H(p.read_bytes()) for k,p in allpaths.items()}
glbs={hashes[k]:k for k in allpaths if k.endswith('.glb')}
def add(b,recipe):
 s=H(b)
 if s not in objects:
  z=gzip.compress(b,compresslevel=9,mtime=0);assert gzip.decompress(z)==b
  parts=[z[i:i+327680]for i in range(0,len(z),327680)]
  objects[s]={'rawRecipe':recipe,'encoding':'gzip9-mtime0','rawBytes':len(b),'compressedSHA':H(z),'compressedBytes':len(z),'parts':[{'index':i,'sha256':H(x),'git':G(x),'bytes':len(x)}for i,x in enumerate(parts)]}
  if len(sys.argv)>2 and s==sys.argv[2]:objbytes[s]=z
 return s
for k,p in allpaths.items():
 b=p.read_bytes();s=hashes[k];st=p.stat();row={'sha256':s,'bytes':len(b),'mode':stat.S_IMODE(st.st_mode),'mtimeNs':st.st_mtime_ns}
 if s in prior:
  assert prior[s]['bytes']==len(b);row['priorW5']=prior[s]
 elif k.endswith('.zip'):
  try:
   with zipfile.ZipFile(io.BytesIO(b)) as zz:
    i=zz.getinfo('scene.cg.glb');raw=zz.read(i);assert i.compress_type==zipfile.ZIP_STORED and not i.flag_bits&1 and zz.testzip()is None
    start=i.header_offset+30+sum(struct.unpack_from('<HH',b,i.header_offset+26));end=start+i.file_size
    assert b[start:end]==raw and H(raw) in glbs and allpaths[glbs[H(raw)]].read_bytes()==raw
    rem=b[:start]+b[end:];assert rem[:start]+raw+rem[start:]==b
    row.update({'storedZipExact':{'remainingObject':add(rem,{'kind':'zip-minus-exact-stored-glb','path':k,'start':start,'end':end}),'prefixBytes':start,'glbPath':glbs[H(raw)],'glbSHA':H(raw),'glbBytes':len(raw)}})
  except (KeyError,AssertionError,zipfile.BadZipFile,ValueError,struct.error):row['object']=add(b,{'kind':'raw-file','path':k})
 else:row['object']=add(b,{'kind':'raw-file','path':k})
 paths[k]=row
if len(sys.argv)>2:
 s=sys.argv[2];i=int(sys.argv[3]);z=objbytes[s];print(base64.b64encode(z[i*327680:(i+1)*327680]).decode())
else:print(json.dumps({'scope':'W5 independent exact terminal raw, no omitted paths; STORE ZIP reconstruction exact (not re-export)','root':r.name,'pathCount':len(paths),'paths':paths,'objects':objects,'exactRestoreVerified':True},indent=2))
