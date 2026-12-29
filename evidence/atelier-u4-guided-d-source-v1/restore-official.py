"""Exact authorized official OIDN restoration only; does not filter any image."""
import pathlib,json,hashlib,os,sys,shutil,subprocess,tarfile,stat
P=pathlib.Path;D=P('/tmp/atelier-u4-guided-d-source-v1');R=P('/tmp/oidn-v2.5.1-isolated')
def need(v,m):
 if not v:raise ValueError(m)
def sha(p):
 h=hashlib.sha256()
 with p.open('rb')as f:
  while b:=f.read(1024*1024):h.update(b)
 return h.hexdigest()
def safety():
 k=int(next(l.split()[1]for l in P('/proc/meminfo').read_text().splitlines()if l.startswith('MemAvailable:')));f=shutil.disk_usage('/tmp').free
 need(k>=4194304 and f>=1024**3,'PRELAUNCH HOLD <4GiB host or <1GiB /tmp')
 return {'MemAvailableKiB':k,'tmpFreeBytes':f}
def main():
 need(sys.argv[1:]==['--root-authorized-exact-official-oidn-restoration'],'root exact restoration token')
 p=D/'prior-official-acquisition.json';b=p.read_bytes();need(hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()=='551c2d9f231e944bd570ab32b549ee476860e3d3','exact prior official receipt Git')
 r=json.loads(b);before=safety();need(not R.exists(),'fresh isolated root');R.mkdir(mode=0o700)
 archive=R/'oidn-2.5.1.x86_64.linux.tar.gz';url='https://github.com/RenderKit/oidn/releases/download/v2.5.1/oidn-2.5.1.x86_64.linux.tar.gz';need(r['url']==url,'exact official URL')
 cmd=['curl','--fail','--show-error','--silent','--location','--proto','=https','--proto-redir','=https','--max-time','180','--output',str(archive),url]
 q=subprocess.run(cmd,capture_output=True,text=True);(R/'curl.log').write_text(q.stdout+q.stderr);need(q.returncode==0,'official network/download HOLD, no retry or bypass')
 need(archive.stat().st_size==r['archiveBytes']==66613458 and sha(archive)==r['officialSHA256']==r['actualSHA256']=='743c3e2aff8c220d5d70fe6cb970fb3d36f2702d2693c61d1d148e404cf37cd6','exact official archive bytes and SHA before open')
 afterDownload=safety();out=R/'unpacked';out.mkdir()
 expected={x['path']:x for x in r['fileManifest']};need(len(expected)==r['entries']==56,'exact manifest count')
 with tarfile.open(archive,'r:gz')as t:
  members=t.getmembers();need(len(members)==56 and len(set(x.name for x in members))==56,'exact member count')
  need(sum(x.size for x in members if x.isfile())==r['unpackedRegularFileBytes']==111984016,'exact unpacked size')
  for m in members:
   p=P(m.name);need(not p.is_absolute()and '..' not in p.parts and p.parts[0]=='oidn-2.5.1.x86_64.linux' and m.name in expected,'safe relative single root')
   e=expected[m.name];need(not m.mode&(stat.S_ISUID|stat.S_ISGID) and (m.isfile()or m.isdir()or m.issym()),'no device/hardlink/suid')
   if m.issym():
    q=P(m.linkname);need(e['type']=='symlink'and q.name==m.linkname and e['target']==m.linkname,'exact local symlink')
   elif m.isfile():need(e['type']=='file'and m.size==e['size'],'exact regular size')
   else:need(e['type']=='directory','exact directory')
  t.extractall(out,filter='data')
 for x in expected.values():
  p=out/x['path']
  if x['type']=='directory':need(p.is_dir()and not p.is_symlink(),'directory exact')
  elif x['type']=='symlink':need(p.is_symlink()and os.readlink(p)==x['target'] and p.resolve().is_relative_to(out),'symlink exact')
  else:need(p.is_file()and not p.is_symlink()and p.stat().st_size==x['size']and sha(p)==x['sha256'],'all regular files exact')
 root=out/'oidn-2.5.1.x86_64.linux';bin=root/'bin/oidnDenoise';need(sha(bin)==r['cliSha256']and sha(root/'lib/libOpenImageDenoise.so.2.5.1')==r['coreLibrarySha256'],'CLI/core exact')
 beforeCpu=safety()
 ldd=subprocess.run(['ldd',str(bin)],capture_output=True,text=True);need(ldd.returncode==0 and 'not found'not in ldd.stdout+ldd.stderr,'all dynamic libs resolved')
 for l in ldd.stdout.splitlines():
  if '=> 'in l:
   x=l.split('=> ',1)[1].split()[0]
   if 'OpenImageDenoise' in l or 'tbb' in l:need(P(x).resolve().is_relative_to(root),'OIDN/TBB local verified libs')
 dev=subprocess.run([str(bin),'--list_devices'],capture_output=True,text=True);need(dev.returncode==0 and 'Type: CPU'in dev.stdout,'actual CPU device list')
 h=subprocess.run([str(bin),'--help'],capture_output=True,text=True);need(all(x in h.stdout+h.stderr for x in ('--hdr','--alb','--nrm','--quality','--type','--threads','--affinity','--maxmem')),'exact supported CLI flags')
 o={'terminal':'PASS_EXACT_OFFICIAL_OIDN_RESTORATION_CPU_METADATA_ONLY','archiveSHA256':sha(archive),'archiveBytes':archive.stat().st_size,'cliSHA256':sha(bin),'coreLibrarySHA256':sha(root/'lib/libOpenImageDenoise.so.2.5.1'),'priorAcquisitionGit':'551c2d9f231e944bd570ab32b549ee476860e3d3','all56ManifestEntriesExact':True,'ldd':ldd.stdout,'cpuDeviceList':dev.stdout,'help':h.stdout+h.stderr,'safety':[before,afterDownload,beforeCpu],'noFilter':True};(R/'restoration-receipt.json').write_text(json.dumps(o,indent=2)+'\n');print(o['terminal'])
if __name__=='__main__':
 try:main()
 except Exception as e:
  if R.is_dir() and not (R/'restoration-receipt.json').exists():(R/'restore-HOLD.json').write_text(json.dumps({'terminal':'HOLD_EXACT_OFFICIAL_OIDN_RESTORATION','failure':str(e),'noFilter':True},indent=2)+'\n')
  print('HOLD',str(e));raise SystemExit(2)
