"""Official OIDN CPU1 HDR guided pass, fail closed and no fallback."""
import pathlib,json,hashlib,sys,subprocess,os,time,shutil,importlib.util,numpy as np
from PIL import Image
P=pathlib.Path;O=P('/tmp/atelier-w1-frame0-guides96-v1-actual');REF=P('/tmp/atelier-w1-frame0-linear192-v2-actual');R=P('/tmp/oidn-v2.5.1-isolated')
def need(v,m):
 if not v:raise ValueError(m)
def H(p):
 h=hashlib.sha256()
 with p.open('rb')as f:
  while b:=f.read(1024*1024):h.update(b)
 return h.hexdigest()
def readpfm(p):
 with p.open('rb')as f:
  need(f.readline()==b'PF\n'and f.readline()==b'320 180\n'and f.readline()==b'-1.0\n','fixed PFM header');b=f.read()
 need(len(b)==320*180*3*4,'PFM bytes');a=np.frombuffer(b,dtype='<f4').reshape(180,320,3);need(np.isfinite(a).all(),'PFM finite');return a
def png(p):
 with Image.open(p)as im:need(im.mode=='RGB'and im.size==(320,180),'PNG size');return np.asarray(im)
need(sys.argv[1:]==['--root-authorized-w1-guided-filter'],'explicit root gate')
k=int(next(l.split()[1]for l in P('/proc/meminfo').read_text().splitlines()if l.startswith('MemAvailable:')));need(k>=4194304 and shutil.disk_usage('/tmp').free>=512*1024**2,'strict prior official filter resource gate')
r=json.loads((O/'extract-receipt.json').read_text());need(r['terminal']=='PASS_W1_GENUINE_GUIDE96_INPUTS_ONLY'and all(r['gates'].values()),'valid genuine exact guides; no invalid input fallback')
a=json.loads((O/'display-A0.json').read_text());q=json.loads((O/'display-Q.json').read_text());need(a['terminal']==q['terminal']=='CAPTURED_W1_DISPLAY_ONLY'and a['config']==q['config']and a['noRender']and q['noRender'],'same exact display config')
for n,row in [('A0-replay',a['A0']),('Q-replay',q['Q']),('ref192-replay',a['reference192'])]:need(H(O/(n+'.png'))==row['pngSHA']and row['floatRoundtripExact'],'display receipt exact')
x=png(O/'A0-replay.png');y=png(O/'Q-replay.png');ref=png(O/'ref192-replay.png')
need(H(REF/'A0.png')=='81562d5337761e1956e5b684418d471f5ce03087aa3c06484f9710e4c39071f2'and H(REF/'B192.png')=='05926710f5e748d091e9cd2b63cb77fdb092c4af011541bbb76b9e07af328739','native reference PNG exact')
d0=np.abs(x.astype(int)-png(REF/'A0.png').astype(int));d1=np.abs(ref.astype(int)-png(REF/'B192.png').astype(int))
g={'matchedA0QDecodedExact':bool(np.array_equal(x,y)),'native96GeneratedMax2DN':int(d0.max())<=2,'native192GeneratedMax2DN':int(d1.max())<=2,'priorGuideAllGatesPass':all(r['gates'].values())}
qual={'terminal':'PASS_W1_MATCHED_REPLAY_QUALIFICATION_ONLY'if all(g.values())else'HOLD_W1_MATCHED_REPLAY_QUALIFICATION','gates':g,'native96Parity':not np.any(d0),'native192Parity':not np.any(d1),'native96DiffPixels':int(np.any(d0,axis=2).sum()),'native192DiffPixels':int(np.any(d1,axis=2).sum()),'native96MaxDN':int(d0.max()),'native192MaxDN':int(d1.max()),'nativeHistoricalParityNotRelaxed':True,'displayConfig':a['config'],'A0SHA':H(O/'A0-replay.png'),'QSHA':H(O/'Q-replay.png'),'reference192SHA':H(O/'ref192-replay.png')}
p0=O/'matched-replay.json';need(not p0.exists(),'fresh replay qualification');p0.write_text(json.dumps(qual,indent=2)+'\n');need(all(g.values()),'matched replay qualification HOLD; no filter')
sp=R/'restoration-receipt.json';need(H(sp)=='78aeb2f248e332ca552e5eacff0f8f79201cf627b1225ac8c10cd0065c81461d','exact official restoration receipt');s=json.loads(sp.read_text());need(s['terminal']=='PASS_EXACT_OFFICIAL_OIDN_RESTORATION_CPU_METADATA_ONLY'and s['all56ManifestEntriesExact']and s['noFilter'],'official runtime metadata gate')
ap=P('/tmp/atelier-u4-guided-d-source-v1/prior-official-acquisition.json');need(H(ap)=='e83e280b42e62f5ceb0da9de82aa246c35c7b77f0e7b3dd651edb005d4d92efd','official acquisition manifest pin');prior=json.loads(ap.read_text());root=R/'unpacked';need(len(prior['fileManifest'])==56,'exact manifest count')
for x in prior['fileManifest']:
 p=root/x['path']
 if x['type']=='file':need(p.is_file()and not p.is_symlink()and H(p)==x['sha256'],'exact official file '+x['path'])
 elif x['type']=='symlink':need(p.is_symlink()and os.readlink(p)==x['target'],'exact symlink '+x['path'])
 else:need(p.is_dir()and not p.is_symlink(),'exact directory '+x['path'])
for kind,lo,hi in [('beauty',0,np.inf),('albedo',0,1),('normal',-1,1),('ref192',0,np.inf)]:
 p=O/(kind+'.pfm');need(H(p)==r['inputs'][kind]['pfmSHA'],'exact source PFM');v=readpfm(p);need(v.min()>=lo and v.max()<=hi,'strict source range '+kind)
bin=root/'oidn-2.5.1.x86_64.linux/bin/oidnDenoise';out=O/'B-guided.pfm';need(not out.exists(),'fresh B')
cmd=[str(bin),'--device','cpu','--filter','RT','--hdr',str(O/'beauty.pfm'),'--alb',str(O/'albedo.pfm'),'--nrm',str(O/'normal.pfm'),'--quality','high','--type','float','--threads','1','--affinity','0','--maxmem','512','--output',str(out)];start=time.monotonic()
with (O/'filter.log').open('xb')as f:
 p=subprocess.Popen(cmd,stdout=f,stderr=subprocess.STDOUT);pid,status,ru=os.wait4(p.pid,0);p.returncode=os.waitstatus_to_exitcode(status)
row={'terminal':'HOLD_W1_OFFICIAL_GUIDED_FILTER','command':cmd,'exit':p.returncode,'wallSeconds':time.monotonic()-start,'peakRssKiB':ru.ru_maxrss,'MemAvailableBeforeKiB':k,'noCleanAux':True,'inputPFM':r['inputs'],'matchedReplaySHA':H(p0),'restoreReceiptSHA':H(sp)}
q0=O/'filter-receipt.json';q0.write_text(json.dumps(row,indent=2)+'\n');need(p.returncode==0,'official filter execution HOLD')
b=readpfm(out);need(b.min()>=0,'finite nonnegative HDR output');row.update(terminal='CAPTURED_OFFICIAL_W1_GUIDED96_FLOAT_ONLY',outputSHA=H(out),range=[float(b.min()),float(b.max())]);q0.write_text(json.dumps(row,indent=2)+'\n')
