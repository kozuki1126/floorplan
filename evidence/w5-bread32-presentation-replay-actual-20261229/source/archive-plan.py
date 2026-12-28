"""Read-only terminal collection plan with exact source/mask aliases and compressed logs."""
import argparse,gzip,hashlib,json,pathlib,stat
P=pathlib.Path;H=lambda b:hashlib.sha256(b).hexdigest()
R=P('/tmp/w5-bread32-presentation-replay-lowres-actual');G=P('/tmp/w5-bread32-replay-proc-2200');OLD=P('/tmp/mugi-rimg-sales-bread1-V2-actual');Q=P('/tmp/w5-v4-slot48-probe-actual')
O=P('/tmp/w5-bread32-replay-archive-ready')
def need(v,k):
 if not v:raise ValueError(k)
def row(p,b):return {'path':str(p),'bytes':len(b),'sha256':H(b),'mode':stat.S_IMODE(p.stat().st_mode)}
def main():
 ap=argparse.ArgumentParser();ap.add_argument('monitor_summary_sha');ap.add_argument('--audit',type=P);ap.add_argument('--audit-sha');ap.add_argument('--sheet',type=P);ap.add_argument('--sheet-receipt',type=P);a=ap.parse_args()
 s=(G/'rss-summary.json').read_bytes();need(H(s)==a.monitor_summary_sha,'monitor-terminal-pin');summary=json.loads(s);need(summary['terminal']in ('PROCESS_RSS_MEASURED_ONLY','HOLD_PROCESS'),'monitor-terminal')
 need((a.audit is None)==(a.audit_sha is None) and (a.sheet is None)==(a.sheet_receipt is None),'optional-pairs')
 if a.audit:need(H(a.audit.read_bytes())==a.audit_sha,'audit-pin')
 if a.sheet:
  q=json.loads(a.sheet_receipt.read_bytes());need(q['sheetSHA']==H(a.sheet.read_bytes()) and q['terminal']=='PASS_CURRENT_LOWRES_ACTUAL_AB_EVIDENCE_SHEET_ONLY','sheet-pin')
 need(not O.exists()and not O.is_symlink(),'fresh-archive');O.mkdir()
 files=[G/'rss-summary.json',G/'rss-samples.jsonl',G/'child.log',R/'receipt.json',R/'A0.png',R/'B.png',R/'A1.png',P('/tmp/w5-bread32-presentation-replay-selection-2159.json'),P('/tmp/w5-bread32-presentation-replay-check-2159.log'),P('/tmp/w5-bread32-presentation-replay-proposal-2159.log')]
 files.extend(p for p in (a.audit,a.sheet,a.sheet_receipt)if p)
 rows=[];aliases=[];missing=[]
 for p in files:
  if not p.is_file():missing.append(str(p));continue
  b=p.read_bytes();q=row(p,b)
  if p.name in ('rss-samples.jsonl','child.log'):
   z=gzip.compress(b,6,mtime=0);need(gzip.decompress(z)==b,'gzip-exact');f=O/(p.name+'.gz');f.write_bytes(z);q['representation']={'encoding':'gzip','path':str(f),'bytes':len(z),'sha256':H(z)}
  else:q['representation']={'encoding':'direct','path':str(p)}
  rows.append(q)
 for name,old,sha,manifest,priorpath in [
  ('source-from-package.glb',Q/'source-from-package.glb','c8c44ef824794604fc908ff4bee1be57892c54fe4307a571ff729ff746cc9b09','bfad29b7881dfea04461839d432d83ba05958520','w5-v4-slot48-probe-actual/source-from-package.glb'),
  ('source-owner-masks.npz',OLD/'source-owner-masks.npz','e2f09d10b51f32c0495f9678772a9be6de5fe7b255d2b521442aa536337f4105','58d1ce2251c5a77602caec3651eb6b971d39a2a3','mugi-rimg-sales-bread1-V2-actual/source-owner-masks.npz')]:
  p=R/name
  if not p.is_file():missing.append(str(p));continue
  b=p.read_bytes();q=row(p,b)
  if old.is_file()and b==old.read_bytes():
   need(H(b)==sha,'alias-sha');q['representation']={'encoding':'prior-exact-byte-alias','priorManifestGit':manifest,'priorPath':priorpath,'actualByteCompare':True};aliases.append(q)
  else:q['representation']={'encoding':'direct','path':str(p)};rows.append(q)
 r=json.loads((R/'receipt.json').read_bytes())if (R/'receipt.json').exists()else{}
 v={'schema':'private-w5-bread32-lowres-replay-terminal-archive-plan-v1','monitorTerminal':summary['terminal'],'monitorSummarySha256':a.monitor_summary_sha,'renderTerminal':r.get('terminal'),'presentationReplayTerminal':r.get('presentationReplayTerminal'),'independentAuditTerminal':None if a.audit is None else json.loads(a.audit.read_bytes()).get('terminal'),'files':rows,'exactAliases':aliases,'missingPaths':missing,'scope':'actual private 640x36032spp replay, not base720p96 or highres video; first HOLD preserved; original bytes kept','qualityAdmission':False,'videoAdmission':False,'ledgerAdmission':False}
 print(json.dumps(v,indent=2,sort_keys=True))
if __name__=='__main__':main()
