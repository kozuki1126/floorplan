#!/usr/bin/env python3
"""Conditional tenant-adopted controlled A0-only repin.
Execute only after root independently verifies tenant adoption remote commit/tree.
No B stage, no source edits, no build/test/browser. Historical V3 HOLD retained.
"""
import argparse,ast,hashlib,json,re
from pathlib import Path
OLD_COMMIT='07cf2589297b7d553d38a72449147d27b161c2c1'
OLD_TREE='e412202bd7bd6aae9f6ec3a737d2602b85489f51'
OLD_INDEX='4e833328e686b40f2c9c2a0430effe326995cd460ade1a20a4057b00e4ce1a8b'
OLD_SRC='4ac8930370d3f44ed72ff93c925d7d825d98cbce92f7ae151b4ad5ddd4368c4c'
OLD_DIST='ce839a1d3a1743adfbb16368c8572de2c8787b36896ed42743201609af28b068'
NEW_INDEX='2725c7b20bdc58d6d76605c6ca2acd100c8229aea575c22a3924313aeda30f70'
NEW_SRC='4f4804fdc1dd4de4a9d6b8df7cc98d7219f4d8f67f3a1157dbba89a8dba45526'
NEW_DIST='39e11bfbea6d2d486b602cda078fb20cd0586bad6c6c5a92d7dea8bc5b65fabb'
DATA='7f054abdbcabb0e3f5ac7cb02081b0e17832f07088fea8a8676c894384c2b168'
PRIOR='2318625b4f71cbe2e736a03550b116feec71114ba7b8197670e42d41de99592b'
INPUT='f7ada5f6946f7f48a1de9b8ad976278268f65e3b6a1519db4494b8012dea0cfb'
TENANT={'src/App.tsx':{'before':'6277d7a94beee4bb3646f14349b6cc8963f3c16378bebe39e32a2597aa90dfa6','after':'2b29626c36291b3bcd4271f72cbaea10f3afdbf8516d7ca04be5aa36f50fe225'},'src/components/TenantContextReference.tsx':{'before':'97a4af18724d354a5af8111b210612bac05ed0fb4dd7c76abef5abf4dbc1f6c3','after':'806b703182345bf188a430811805a73623bb80a70fca60258b3c37457e234367'},'src/components/TenantFixedReferenceAuthoring.css':{'before':None,'after':'9ee430daae98d0dfe38fb33523b77a0ead88b8a6c693ad240ded61ec2dcaccff'},'src/components/TenantFixedReferenceAuthoring.test.tsx':{'before':None,'after':'f5ab07d7f7d12953f47d60ed29f84719d3e80adfba0d3a8a491a953713ea5c62'},'src/components/TenantFixedReferenceAuthoring.tsx':{'before':None,'after':'58398124729fc5ed044470cefba801557c2bac0ddb2f40f3df0934ae76b46d89'},'src/lib/tenantFixedReferenceAuthoringV1.test.ts':{'before':None,'after':'81108e7a4fe76e9cde908d5a0d5d2f0c6097aaf6b8a6bec0bf33fe655644a819'},'src/lib/tenantFixedReferenceAuthoringV1.ts':{'before':None,'after':'41bfbe230ad48d7c3c8988c0f7224092e0ea0c900b127e40d9dd9ccefac55df1'},'src/lib/tenantFixedReferenceCommitHistory.test.ts':{'before':None,'after':'1223cb4921bf1b5fe48250274a5fe98c51e96e111c22c4899d4358c48667f82e'}}
H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
D=lambda d:hashlib.sha256(json.dumps(d,sort_keys=True,separators=(',',':')).encode()).hexdigest()
def inv(q,ds):return {str(p.relative_to(q)):H(p)for d in ds for p in(q/d).rglob('*')if p.is_file()}
def delta(a,b):return {k:{'before':a.get(k),'after':b.get(k)}for k in a.keys()|b.keys()if a.get(k)!=b.get(k)}
def git(p):
 b=p.read_bytes();return hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()
def only(s,a,b):
 assert s.count(a)==1,(a,s.count(a));return s.replace(a,b)
def repin(prior,commit,tree):
 assert H(prior)==PRIOR
 s=prior.read_text()
 for a,b in [(OLD_COMMIT,commit),(OLD_TREE,tree),(OLD_INDEX,NEW_INDEX),(OLD_SRC,NEW_SRC),(OLD_DIST,NEW_DIST),("'src':(1154,","'src':(1160,")]:s=only(s,a,b)
 # The exact bakery sample has no tenant context. The new landlord reference
 # authoring is source-gated to plan/view + tenantContext + same level.
 # Preserve the prior public view→export remount and assert this context
 # remains standalone rather than silently exercising a new tenant path.
 s=only(s,"feedbackCount:document.querySelectorAll('.export-message').length,openingDisclosure:","feedbackCount:document.querySelectorAll('.export-message').length,tenantFixed:{authoring:document.querySelectorAll('[data-role=\"tenant-fixed-authoring\"]').length,form:document.querySelectorAll('[data-role=\"tenant-fixed-form\"]').length,receipt:document.querySelectorAll('[data-role=\"tenant-fixed-reference-receipt\"]').length},openingDisclosure:")
 s=only(s,"assert before==PIN and sha(stage/'dist/index.html')==INDEX and sha(inp)==INPUT and sha(chrome)==CHROME","assert before==PIN and sha(stage/'dist/index.html')==INDEX and sha(inp)==INPUT and sha(chrome)==CHROME\n original=json.loads(inp.read_text());assert not any('tenant' in k.lower() for k in original) and not any('tenant' in k.lower() for k in original['project'])")
 s=only(s,"right('表示');expect(pg.locator('.export-panel')).to_have_count(0);panel=right('出力')","right('表示');expect(pg.locator('.export-panel')).to_have_count(0);expect(pg.locator('[data-role=\"tenant-fixed-authoring\"]')).to_have_count(0);expect(pg.locator('[data-role=\"tenant-fixed-form\"]')).to_have_count(0);expect(pg.locator('[data-role=\"tenant-fixed-reference-receipt\"]')).to_have_count(0);ck('standalone-view-no-landlord-fixed-authoring-or-receipt',True);panel=right('出力')")
 s=only(s,"m['feedbackCount']==0 and m['openingDisclosure']","m['feedbackCount']==0 and m['tenantFixed']=={'authoring':0,'form':0,'receipt':0}and m['openingDisclosure']")
 s=only(s,"expect(pg.locator('.export-message.success')).to_have_text('仕様根拠CSVを書き出しました');","saved=json.loads((sub/'ordinary.json').read_text());ck('ordinary-json-still-standalone-no-tenant-context',not any('tenant' in k.lower()for k in saved)and not any('tenant' in k.lower()for k in saved['project']));expect(pg.locator('.export-message.success')).to_have_text('仕様根拠CSVを書き出しました');")
 ast.parse(s);compile(s,'<conditional-tenant-a0>','exec');return s
def main():
 p=argparse.ArgumentParser();p.add_argument('--workspace',type=Path,required=True);p.add_argument('--adopted-tenant-commit',required=True);p.add_argument('--adopted-tenant-tree',required=True);p.add_argument('--remote-adoption-verified-by-root',action='store_true',required=True);p.add_argument('--prior-a0-runner',type=Path,required=True);p.add_argument('--out',type=Path,required=True);a=p.parse_args()
 assert a.remote_adoption_verified_by_root and re.fullmatch('[0-9a-f]{40}',a.adopted_tenant_commit)and a.adopted_tenant_commit!=OLD_COMMIT and re.fullmatch('[0-9a-f]{40}',a.adopted_tenant_tree)and a.adopted_tenant_tree!=OLD_TREE
 w=a.workspace.resolve();r=w/'floorplan-recovered-repo';t=w/'tenant-landlord-fixed-ui-07cf258';o=w/'aop3-public-optional-source1151';out=a.out;assert out.parent.resolve()==w and out.name.startswith('catalog-direct-search-tenant-')and not out.exists()and not out.is_symlink()
 old=inv(o,['src']);ri=inv(r,['src']);ti=inv(t,['src']);assert len(old)==1154 and D(old)==OLD_SRC and len(ri)==1160 and D(ri)==NEW_SRC and ri==ti and delta(old,ri)==TENANT
 data=inv(r,['assets','public','scripts']);assert len(data)==318 and D(data)==DATA and data==inv(t,['assets','public','scripts'])
 dist=inv(r,['dist']);assert len(dist)==7 and D(dist)==NEW_DIST and dist==inv(t,['dist'])and H(r/'dist/index.html')==NEW_INDEX
 assert H(r/'src/components/Inspector.tsx')=='ea54122493f8dcb6441cd8ba29ab2bb23f3e356e6a4813ed1cbda139515e5fff' and H(r/'src/components/Inspector.test.tsx')=='7b9675c0a2b8450d499ec8952c30902ecba1c4a8e8b8b39e79bad0289c146a7a'
 inp=w/'catalog-thumbnail-v2-1090-actual-1440-2115/B/before.json';assert H(inp)==INPUT
 obj=json.loads(inp.read_text());assert not any('tenant' in k.lower()for k in obj)and not any('tenant' in k.lower()for k in obj['project'])
 generated=repin(a.prior_a0_runner,a.adopted_tenant_commit,a.adopted_tenant_tree)
 # No root/source/stage write. Only private repin and proof after all guards.
 out.mkdir();runner=out/'run_catalog_direct_search_a0_tenant_controlled.py';runner.write_text(generated)
 proof={'scope':'Tenant-adopted conditional A0-only controlled baseline repin. No B/build/test/browser. Original V3 strict HOLD untouched.','remoteTenantCommitVerifiedByRoot':a.adopted_tenant_commit,'remoteTenantTreeVerifiedByRoot':a.adopted_tenant_tree,'sourceCount':1160,'sourceDigest':NEW_SRC,'dataCount':318,'dataDigest':DATA,'distCount':7,'distDigest':NEW_DIST,'index':NEW_INDEX,'tenantDeltaExact':TENANT,'sampleStandaloneTenantContextAbsent':True,'priorAop3RunnerGit':'4eff64ecd08131898b203768c7d28de8821f62db','runnerSHA256':H(runner),'runnerGitExpected':git(runner),'priorV3HoldArchive':'d9125e634acc996aa825079a884dc14a2ddcaa3e','cliAfterGrant':f'python {runner} --workspace {w} --stage {r} --out {w}/catalog-direct-search-A0-tenant-controlled-repro-1440'}
 (out/'conditional-proof.json').write_text(json.dumps(proof,ensure_ascii=False,indent=2)+'\n');print(json.dumps(proof,ensure_ascii=False,indent=2))
if __name__=='__main__':main()
