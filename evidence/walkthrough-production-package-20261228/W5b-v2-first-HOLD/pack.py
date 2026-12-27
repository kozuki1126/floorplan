import pathlib,hashlib,gzip,json,os,stat,base64,sys
r=pathlib.Path('/tmp/W5b-MUGI-v2-1440')
H=lambda x:hashlib.sha256(x).hexdigest()
G=lambda x:hashlib.sha1(b'blob '+str(len(x)).encode()+b'\0'+x).hexdigest()
old=pathlib.Path('/tmp/cg-CSV-actual-CAS-manifest.json').read_bytes();m=json.loads(old)
idx={v['sha256']:(k,v) for k,v in m['paths'].items()}
paths={};objects={}
for p in sorted(r.rglob('*')):
 if not p.is_file():continue
 b=p.read_bytes();s=H(b);k=p.relative_to(r).as_posix();st=p.stat();row={'sha256':s,'bytes':len(b),'mode':stat.S_IMODE(st.st_mode),'mtimeNs':st.st_mtime_ns}
 if s in idx:row['priorCGPath']=idx[s][0];assert idx[s][1]['bytes']==len(b)
 else:
  row['object']=s
  if s not in objects:
   z=gzip.compress(b,compresslevel=9,mtime=0);assert gzip.decompress(z)==b
   parts=[z[i:i+327680]for i in range(0,len(z),327680)]
   objects[s]={'rawPath':k,'encoding':'gzip9-mtime0','compressedSHA':H(z),'compressedBytes':len(z),'parts':[{'index':i,'sha256':H(x),'git':G(x),'bytes':len(x)}for i,x in enumerate(parts)]}
 paths[k]=row
if len(sys.argv)>1:
 p=r/objects[sys.argv[1]]['rawPath'];z=gzip.compress(p.read_bytes(),compresslevel=9,mtime=0);i=int(sys.argv[2]);print(base64.b64encode(z[i*327680:(i+1)*327680]).decode())
else:print(json.dumps({'scope':'W5b V2 first genuine A0 HOLD; no B/A1; exact original raw','priorCGManifestGit':G(old),'priorCGArchiveGit':m['archiveGit'],'priorCGArchiveSHA':m['archiveSHA256'],'pathCount':len(paths),'paths':paths,'objects':objects,'exactGzipRestoreVerified':True},indent=2))