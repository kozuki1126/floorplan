"""Root-only one guided HDR filter, no fallback."""
import pathlib,json,hashlib,sys,subprocess,os,time,shutil
import numpy as np
P=pathlib.Path;D=P('/tmp/atelier-u4-guided-d-source-v1');O=P('/tmp/atelier-u4-guided-matched-actual-v1');R=P('/tmp/oidn-v2.5.1-isolated')
sys.path.insert(0,'/tmp/atelier-u4-guided-d-source-v1')
from extract import read_pfm
def need(v,m):
 if not v:raise ValueError(m)
def H(p):
 h=hashlib.sha256()
 with p.open('rb')as f:
  while b:=f.read(1024*1024):h.update(b)
 return h.hexdigest()
need(sys.argv[1:]==['--root-authorized-u4-matched-guided-filter'],'root explicit authorization')
k=int(next(l.split()[1]for l in P('/proc/meminfo').read_text().splitlines()if l.startswith('MemAvailable:')));need(k>=4194304 and shutil.disk_usage('/tmp').free>=512*1024**2,'resource HOLD')
a=json.loads((O/'a0-matched.json').read_text());need(a['terminal']=='PASS_U4_MATCHED_REPLAY_QUALIFICATION_ONLY'and all(a['gates'].values()) and a['A0SHA']==H(O/'A0-replay.png') and a['QSHA']==H(O/'Q-replay.png') and not a['historicalRenderParity'],'exact matched A0 gate')
s=json.loads((R/'restoration-receipt.json').read_text());need(s['terminal']=='PASS_EXACT_OFFICIAL_OIDN_RESTORATION_CPU_METADATA_ONLY' and s['all56ManifestEntriesExact']and s['noFilter'],'exact official runtime gate')
prior=json.loads((D/'prior-official-acquisition.json').read_text());root=R/'unpacked'
for x in prior['fileManifest']:
 p=root/x['path']
 if x['type']=='file':need(p.is_file()and not p.is_symlink()and H(p)==x['sha256'],'exact runtime '+x['path'])
 elif x['type']=='symlink':need(p.is_symlink()and os.readlink(p)==x['target'],'exact symlink')
 else:need(p.is_dir()and not p.is_symlink(),'exact directory')
r=json.loads((O/'extract-receipt.json').read_text());need(r['terminal']=='PASS_GENUINE_GUIDE_PFM_EXACT_ONLY','exact G PFM gate')
for kind,lo,hi in [('beauty',0,np.inf),('albedo',0,1),('normal',-1,1)]:
 p=O/(kind+'.pfm');need(H(p)==r['inputs'][kind]['pfmSHA'],'exact input');v=read_pfm(p);need(v.min()>=lo and v.max()<=hi,'strict range')
bin=root/'oidn-2.5.1.x86_64.linux/bin/oidnDenoise';out=O/'B-guided.pfm';need(not out.exists(),'fresh B')
cmd=[str(bin),'--device','cpu','--filter','RT','--hdr',str(O/'beauty.pfm'),'--alb',str(O/'albedo.pfm'),'--nrm',str(O/'normal.pfm'),'--quality','high','--type','float','--threads','1','--affinity','0','--maxmem','512','--output',str(out)]
start=time.monotonic()
with (O/'filter.log').open('xb')as f:
 p=subprocess.Popen(cmd,stdout=f,stderr=subprocess.STDOUT);pid,status,ru=os.wait4(p.pid,0);p.returncode=os.waitstatus_to_exitcode(status)
row={'terminal':'HOLD_U4_GUIDED_FILTER','command':cmd,'exit':p.returncode,'wallSeconds':time.monotonic()-start,'peakRssKiB':ru.ru_maxrss,'noCleanAux':True,'inputPFM':r['inputs'],'matchedA0GateSHA':H(O/'a0-matched.json'),'restoreReceiptSHA':H(R/'restoration-receipt.json')}
q=O/'filter-receipt.json';q.write_text(json.dumps(row,indent=2)+'\n');need(p.returncode==0,'OIDN execution failure HOLD')
b=read_pfm(out);need(b.min()>=0,'nonnegative finite output');row.update({'terminal':'CAPTURED_OFFICIAL_U4_GUIDED_FLOAT_ONLY','outputSHA':H(out),'range':[float(b.min()),float(b.max())]});q.write_text(json.dumps(row,indent=2)+'\n')
