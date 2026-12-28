"""After root terminal only. Prepare exact archive representations, no original deletion."""
import argparse,gzip,hashlib,json,pathlib,stat
P=pathlib.Path;H=lambda b:hashlib.sha256(b).hexdigest()
R=P('/tmp/w5-v4-slot48-render-actual');G=P('/tmp/w5-v4-slot48-memory-guard-v2-actual');Q=P('/tmp/w5-v4-slot48-probe-actual');O=P('/tmp/w5-slot48-actual-archive-ready')
PERMIT=P('/tmp/w5-v4-slot48-private-permit.json')
FILES=[G/'preflight.json',G/'summary.json',G/'rss-samples.jsonl',G/'child.log',R/'receipt.json',R/'candidate-slot-000048.png',R/'traceback.log',PERMIT,P('/tmp/w5-slot48-memory-guard-v2-preflight-resume-2142.log'),P('/tmp/w5-slot48-memory-guard-v2-watch-2142.log'),P('/tmp/w5-slot48-memory-guard-v2-witness-resume-2141.log')]
def need(v,k):
 if not v:raise ValueError(k)
def info(p,b):
 return {'path':str(p),'bytes':len(b),'sha256':H(b),'mode':stat.S_IMODE(p.stat().st_mode)}
def main():
 ap=argparse.ArgumentParser();ap.add_argument('--guard-summary-sha',required=True);ap.add_argument('--audit',type=P);ap.add_argument('--audit-sha');ap.add_argument('--diagnostic',type=P);ap.add_argument('--diagnostic-sha');a=ap.parse_args()
 # Explicit root terminal summary SHA, not merely process log progress.
 sr=(G/'summary.json').read_bytes();need(H(sr)==a.guard_summary_sha,'guard-terminal-pin');summary=json.loads(sr)
 need(summary['terminal']in ('CHILD_EXIT0_MEMORY_OBSERVATION_ONLY','HOLD_W5_SLOT48_RESOURCE_OR_CHILD'),'guard-terminal')
 need((a.audit is None)==(a.audit_sha is None)and (a.diagnostic is None)==(a.diagnostic_sha is None),'optional-pairs')
 extra=[]
 for p,h in ((a.audit,a.audit_sha),(a.diagnostic,a.diagnostic_sha)):
  if p is not None:need(H(p.read_bytes())==h,'optional-pin');extra.append(p)
 need(not O.exists()and not O.is_symlink(),'fresh-archive-dir');O.mkdir()
 rows=[];missing=[];aliases=[]
 for p in FILES+extra:
  if not p.is_file():missing.append(str(p));continue
  b=p.read_bytes();row=info(p,b)
  if p.name in ('rss-samples.jsonl','child.log'):
   z=gzip.compress(b,compresslevel=6,mtime=0);need(gzip.decompress(z)==b,'gzip-exact');zp=O/(p.name+'.gz');zp.write_bytes(z);row['representation']={'encoding':'gzip','path':str(zp),'bytes':len(z),'sha256':H(z),'partSizeBytes':480000}
  else:row['representation']={'encoding':'direct','path':str(p),'partSizeBytes':480000}
  rows.append(row)
 for name in ('source-from-package.glb','owner-mask-i16le.bin'):
  p=R/name;old=Q/name
  if not p.is_file():missing.append(str(p));continue
  b=p.read_bytes();row=info(p,b)
  if old.is_file()and b==old.read_bytes():
   want='c8c44ef824794604fc908ff4bee1be57892c54fe4307a571ff729ff746cc9b09' if name.endswith('.glb')else'afbdc3422195a8ce2d3bff4a2ebd2a1b311168c51b367ec4e774a129ba18ee59'
   need(H(b)==want,'old-probe-alias-pin')
   row['representation']={'encoding':'byte-exact prior durable probe archive alias','priorManifestGit':'bfad29b7881dfea04461839d432d83ba05958520','priorPath':'w5-v4-slot48-probe-actual/'+name,'actualByteCompare':True};aliases.append(row)
  else:row['representation']={'encoding':'direct','path':str(p),'partSizeBytes':480000};rows.append(row)
 capture=None
 if (R/'receipt.json').is_file():capture=json.loads((R/'receipt.json').read_bytes()).get('terminal')
 audit=None if a.audit is None else json.loads(a.audit.read_bytes()).get('terminal')
 result={'schema':'floorplan-w5-slot48-terminal-archive-plan-v1','guardTerminal':summary['terminal'],'guardSummarySha256':a.guard_summary_sha,'captureTerminal':capture,'independentAuditTerminal':audit,'files':rows,'exactPriorAliases':aliases,'missingPaths':missing,'scope':'archive after terminal only; no renderer/ledger/video/quality admission; partial HOLD retained, missing explicit','rendererAdmission':False,'videoAdmission':False,'qualityAdmission':False,'ledgerAdmission':False}
 print(json.dumps(result,sort_keys=True,indent=2))
if __name__=='__main__':main()
