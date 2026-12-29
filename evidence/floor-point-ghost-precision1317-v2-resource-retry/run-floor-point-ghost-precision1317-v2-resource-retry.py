"""Resource-only retry of the exact Ghost precision V2 source/test plan.
Original stage and HOLD receipts are immutable; retry results have distinct names.
No source or test modification, no weakened resource gate."""
from pathlib import Path as P
import argparse,hashlib,importlib.util,json,re,os
ROOT=P('/tmp/run-floor-point-ghost-precision1317-v2.py')
assert hashlib.sha256(ROOT.read_bytes()).hexdigest()=='e5dc562233aff6ee362fcba489095c37057f59d13d7187708ca6c55d1c92f8ee'
spec=importlib.util.spec_from_file_location('ghostprecisionv2original',ROOT)
m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m)
A,B=m.A,m.B
PREFIX=P('/tmp/floor-point-ghost-precision1317-v2-resource-retry')
SOURCE=m.CANDIDATE
BASE=m.BASE
INPUTS=json.loads("[{\"path\":\"evidence/fictional-store-audit-20261227/ramen.floorplan.json\",\"ref\":\"ea0849372e0b66490639eb006a2dc92b216df449\",\"bytes\":38226,\"sha256\":\"c40c6c344e23c54cff0207fbbe0b6d6fed4999a246d0d909848c86a699f62ad8\",\"git\":\"304435bc1926646317f9b20b6770f8506897cd1d\",\"projectId\":\"business-sample-fictional-ramen-yoru\",\"name\":\"架空店舗｜夜凪麺房 YORU\",\"revision\":\"2026-12-27T09:45:08.151Z\",\"fixtures\":24,\"levels\":[\"level_ground\"],\"canonicalSourceShape\":4},{\"path\":\"evidence/fictional-bakery-foodretail-20261227/food-retail.project.json\",\"ref\":\"ea0849372e0b66490639eb006a2dc92b216df449\",\"bytes\":55795,\"sha256\":\"1b7fec7027a4beaf35c559b470f0f95e8a6090404cdaffeedb02930ed58a7ddd\",\"git\":\"17b61029a56ad74f28dd3b4ba02adfa8dd1997da\",\"projectId\":\"fictional-mini-super-hibiki-20261227\",\"name\":\"ひびき市場｜近隣食品小売・日配と冷凍食品\",\"revision\":\"2026-12-27T09:00:00.000Z\",\"fixtures\":28,\"levels\":[\"level_ground\"],\"canonicalSourceShape\":4}]")
ORIGINALS=json.loads("[{\"path\":\"/tmp/floor-point-ghost-precision1317-v2-target.json\",\"bytes\":1223,\"sha256\":\"e610180ca1183a875dee5743815b1290510cc25ee45d2abc5dd5f175de3063d0\",\"git\":\"a8f4dc16ce199a17609324e40ff0815a6bac4b8d\"},{\"path\":\"/tmp/floor-point-ghost-precision1317-v2-target.log\",\"bytes\":1540,\"sha256\":\"105d5444f475a89e28617cad938603d30589b110b61530d69d823347bb37ec2f\",\"git\":\"94979a332b7643d248fd791356c91cb5fb9fc19f\"},{\"path\":\"/tmp/floor-point-ghost-precision1317-v2-stage.json\",\"bytes\":1351,\"sha256\":\"d442c943b2338684be6568575ed09f1bac4475735262e8247cc489e8ca26bdda\",\"git\":\"6eb1e7eaf79eaa5f46351fc8c8ce484e83a79124\"}]")
H=lambda b:hashlib.sha256(b).hexdigest()
def sha(p):return H(p.read_bytes())
def oid(b):return hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()
old_rec,old_log,old_stagegate=m.rec,m.log,m.stagegate
assert SOURCE==[1317,'c70aba0eb49005fb1e50b2869d450c227c74355ac690c5c11bd5f24326faa6ce']
assert BASE==[1317,'08bd8f958902991d05aa199acd2b6a159af6041df92fd82e0a895096a7d5c7b5']
def rec(n):return old_rec(n) if n=='stage' else P(str(PREFIX)+'-'+n+'.json')
def log(n):return old_log(n) if n=='stage' else P(str(PREFIX)+'-'+n+'.log')
def originalgate():
 for x in ORIGINALS:
  p=P(x['path']);b=p.read_bytes();assert len(b)==x['bytes'] and H(b)==x['sha256'] and oid(b)==x['git']
 r=json.loads(old_rec('target').read_bytes());raw=old_log('target').read_text()
 assert r['terminal']=='HOLD' and r['source']==SOURCE and r['sourceExact'] and r['actualExit']==1 and r['expectedCounts']==[13,165] and not r['exactCounts']
 assert r['logSHA']==sha(old_log('target'))
 assert re.search(r'Test Files\s+1 failed \| 12 passed \(13\)',raw) and re.search(r'Tests\s+1 failed \| 164 passed \(165\)',raw)
 assert 'ENOENT: no such file or directory' in raw and 'evidence/fictional-store-audit-20261227/ramen.floorplan.json' in raw
def resourcegate():
 originalgate()
 for x in INPUTS:
  a,b=A/x['path'],B/x['path']
  assert a.is_file() and b.is_file() and not a.is_symlink() and not b.is_symlink()
  assert a.resolve()==b.resolve()
  raw=a.read_bytes();other=b.read_bytes()
  assert raw==other and len(raw)==x['bytes'] and H(raw)==x['sha256'] and oid(raw)==x['git']
  d=json.loads(raw);d=d.get('document',d)
  assert d['project']['id']==x['projectId'] and d['project']['name']==x['name'] and d['updatedAt']==x['revision'] and d['version']==x['canonicalSourceShape']
  assert len(d['fixtures'])==x['fixtures'] and [l['id'] for l in d['levels']]==x['levels']
 return {'terminal':'FLOORPOINT_GHOST_PRECISION_1317_V2_RESOURCE_RETRY_PRECHECK_ONLY','base':BASE,'source':SOURCE,'originalStageAndHoldReceipts':ORIGINALS,'inputs':INPUTS,'sameExactAandBResourceBytes':True,'sourceOrTestChanges':False,'browserActual':False,'adoption':False}
def stagegate():
 old_stagegate()
 expected=resourcegate()
 assert json.loads(rec('precheck').read_bytes())==expected
m.rec=rec;m.log=log;m.stagegate=stagegate
prior=m.prior
def pre():
 old_stagegate();v=resourcegate()
 m.fresh(rec('precheck'));m.write(rec('precheck'),v)
 stagegate();print(v['terminal'],flush=True)
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('mode',choices=['pre','verify','target','app-tsc','node-tsc','full']);n=p.parse_args().mode
 if n=='pre':pre()
 elif n=='verify':stagegate();print('EXACT_RESOURCE_RETRY_STAGE_AND_INPUTS',flush=True)
 else:stagegate();m.run(n);stagegate()
