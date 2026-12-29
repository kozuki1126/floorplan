"""Seat0 causal A0/A1: exact base V5 fresh-reopen frame14 renderer, fresh arm paths only.
B materialization complete static required; actual baseline decoded RGB exact required before terminal CAPTURED.
No candidate props in these arms, no changed resource gate or source."""
from pathlib import Path as P
import hashlib,json,sys,os
S=P('/tmp/east34-entry-source-v1');B_ROOT=P('/workspace/scratch/ccdb7c42ce26/east34-seat0-cg-delta-v1');BASE=P('/workspace/scratch/ccdb7c42ce26/east34-v5-snapshot')
src=S/'v5-fresh-reopen-render-capped.py';raw=src.read_bytes();assert hashlib.sha256(raw).hexdigest()=='c5008fae8f5fef262d61b4daf2d915d6cd3bda88e7d37dcc95d15c30550f11b6'
args=sys.argv[sys.argv.index('--')+1:];assert tuple(args) in (('A0',),('A1',));ARM=args[0]
B_MAT=B_ROOT/'materialized-B/receipt.json';B_MAT_SHA=os.environ.get('EAST34_SEAT0_B_MATERIALIZED_SHA');assert B_MAT_SHA and hashlib.sha256(B_MAT.read_bytes()).hexdigest()==B_MAT_SHA
br=json.loads(B_MAT.read_bytes());assert br['terminal']=='MATERIALIZED_EAST34_SEAT0_CG_B_STATIC_PASS_PENDING_FRESH_CAUSAL_STILLS'and all(br['actualLocalStaticGates'].values())and br['baseCandidatePreSaveExact']and br['baseCandidatePostSaveExact']and not br['frames']
r=BASE/'render-14/receipt.json';im=BASE/'render-14/anchor-14.png';assert hashlib.sha256(r.read_bytes()).hexdigest()=='ba75cd902e037938fa7dcc9904fc4b699d709f77b1069b0c2b74629bb3cca5d6'and hashlib.sha256(im.read_bytes()).hexdigest()=='bed7f5ac9559a9ae484f9446ed02a110ce02ae27395e258714156d59862400b6'
BASELINE_DECODED_SHA='423fe59567ec1543c3276f286e080b216a1f5084efaa264a0b7a46fa58d55105';assert json.loads(r.read_bytes())['frames'][0]['decodedRgbSHA256']==BASELINE_DECODED_SHA
sys.argv=sys.argv[:sys.argv.index('--')+1]+['14'];s=raw.decode()
patches=[
("out=V5_ROOT/('render-'+str(fi));assert not out.exists();out.mkdir()","out=B_ROOT/('render-'+ARM);assert not out.exists();out.mkdir()"),
("report={'terminal':'HOLD_EAST34_V5_FRESH_REOPEN_STILL'","report={'causalArm':ARM,'candidateMaterializationSHA':B_MAT_SHA,'historicalBaselineDecodedSHA':BASELINE_DECODED_SHA,'terminal':'HOLD_EAST34_V5_FRESH_REOPEN_STILL'"),
("report['snapshotReadOnlyExact']=True;report['terminal']='CAPTURED_EAST34_V5_FRESH_REOPEN_STILL_PENDING_INDEPENDENT_VISUAL_REVIEW'","report['snapshotReadOnlyExact']=True;assert report['frames'][0]['decodedRgbSHA256']==BASELINE_DECODED_SHA,'base arm decoded baseline mismatch';report['historicalBaselineDecodedExact']=True;report['terminal']='CAPTURED_EAST34_V5_FRESH_REOPEN_STILL_PENDING_INDEPENDENT_VISUAL_REVIEW'")]
for before,after in patches:assert s.count(before)==1;s=s.replace(before,after)
compile(s,str(src),'exec');exec(compile(s,str(src),'exec'))
