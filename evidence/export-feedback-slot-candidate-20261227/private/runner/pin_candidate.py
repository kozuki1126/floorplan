"""Post-build-only pin generation for exact four-path feedback slot. No build, browser or ref writes."""
import argparse,hashlib,json
from pathlib import Path
D=Path(__file__).resolve().parent;W=D.parent;P=argparse.ArgumentParser();P.add_argument('--candidate',type=Path,required=True);P.add_argument('--candidate-build',required=True);P.add_argument('--out',type=Path,required=True);a=P.parse_args();A=W/'floorplan-recovered-repo';B=a.candidate.resolve();old=json.loads((D/'base-pins.json').read_text());proof=json.loads((W/'equipment-export-feedback-slot-f8670119-static/source-proof.json').read_text());H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest();DIG=lambda d:hashlib.sha256(json.dumps(d,sort_keys=True,separators=(',',':')).encode()).hexdigest();inv=lambda q,dirs:{str(p.relative_to(q)):H(p)for d in dirs for p in(q/d).rglob('*')if p.is_file()}
assert H(W/'equipment-export-feedback-slot-f8670119-static/source-proof.json')=='c742710c5b93e4eef97398e09d932c6fc5dc231fd5ccea4dd34e741da0e3c9d0';ai=inv(A,['src']);bi=inv(B,['src']);assert len(ai)==1163 and DIG(ai)==old['sourceDigest'] and len(bi)==1165
assert {k:{'before':ai.get(k),'after':bi.get(k)}for k in ai.keys()|bi.keys()if ai.get(k)!=bi.get(k)}==proof['exactDelta']
stages={}
for k,q,i in [('A',A,ai),('B',B,bi)]:
 d=inv(q,['dist']);data=inv(q,['assets','public','scripts']);assert DIG(data)==old['dataDigest'] and d['dist/index.html']==(old['build']if k=='A'else a.candidate_build)
 if k=='A':assert DIG(d)==old['distDigest']
 stages[k]={'path':str(q),'sourceCount':len(i),'sourceDigest':DIG(i),'dataDigest':DIG(data),'distDigest':DIG(d),'build':d['dist/index.html']}
assert stages['A']['build']!=stages['B']['build'];assert H(W/'equipment-export-feedback-aonly-all3-independent-1828.json')=='7ed9ccb12ccb38222baa26cb6f06de4691e4e335cacfd5a9a55263a9032fc146'
assert not a.out.exists();a.out.write_text(json.dumps({'scope':'exact four-path feedback-slot A0/B/A1 positive and actual neutral/error/long message; controlled recovery independent','base':old,'stages':stages,'delta':proof['exactDelta'],'aOnlyPriorAuditSHA256':'7ed9ccb12ccb38222baa26cb6f06de4691e4e335cacfd5a9a55263a9032fc146'},indent=2)+'\n');print(H(a.out))
