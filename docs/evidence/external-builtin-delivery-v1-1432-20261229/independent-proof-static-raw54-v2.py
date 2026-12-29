"""Independent actual receipts/artifact audit only, no build, no source mutation."""
from pathlib import Path
import hashlib,json,re,sys
D=Path(__file__).parent
W=Path('/workspace/scratch/ccdb7c42ce26/floorplan-builtin-external-delivery-v1-rebased1427-work')
A=W.parent/'hibiki-v4-native-continuation-pdf-modifier-archive1427-work'
C=json.loads((D/'delta.json').read_text())
P=json.loads((D/'payload/src/lib/externalBuiltinDeliveryPinsV1.json').read_text())
R=json.loads((D/'raw-baseline-pins.json').read_text())
def stamp(p):
    h=hashlib.sha256()
    with p.open('rb') as f:
        for b in iter(lambda:f.read(1024*1024),b''):h.update(b)
    return [p.stat().st_size,h.hexdigest()]
def inv(p): return {f.relative_to(p).as_posix():f for f in p.rglob('*') if f.is_file()}
def same(a,b):
    if a.stat().st_size!=b.stat().st_size:return False
    with a.open('rb') as x,b.open('rb') as y:
        while True:
            m=x.read(1024*1024);n=y.read(1024*1024)
            if m!=n:return False
            if not m:return True
def load(f):return json.loads((W/f).read_text())
def checklog(n):
    r=load(n+'.json');assert r['actualExit']==0 and r['source']==C['candidate'] and r['logSHA']==stamp(W/(n+'.log'))[1];return r
def main():
    s=load('stage.json');assert s['source']==C['candidate'] and s['scripts']==C['adoptedScripts']
    t=checklog('target');assert '359 passed | 1 skipped (360)' in (W/'target.log').read_text()
    for n in ['app-tsc','node-tsc','transformed-tsc']:checklog(n)
    tr=checklog('transformed-target');assert '1 passed (1)' in (W/'transformed-target.log').read_text()
    assert load('transformed-tsc.json')['inverseExact'] is True
    modes=['off','floor','extended-v2','catalog','walkthrough','opening','generic-opening','atelier','hibiki-v1','hibiki','hibiki-v3','v4','fos','archive','archive-v2','modifier','external-v1']
    counts={m:8 for m in modes};counts.update({'archive':10,'archive-v2':12,'modifier':9,'external-v1':259})
    bproof={}
    for m in modes:
        r=checklog('build-'+m);assert r['exactArtifactCount']==counts[m]
        new=inv(W/f'dist-{m}');old=inv(A/f'dist-{"off" if m=="external-v1" else m}')
        assert set(r['files'])==set(new) and all(stamp(p)==r['files'][k] for k,p in new.items())
        if m!='external-v1': assert set(new)==set(old) and all(same(p,old[k]) for k,p in new.items())
        else:
            expect={f"builtin-models/{p['sha256']}/{p['file']}":p for p in P}
            assert set(new)-set(old)==set(expect) and not set(old)-set(new)
            assert all(same(new[k],p) for k,p in old.items() if k!='index.html')
            for k,p in expect.items():
                assert stamp(new[k])==[p['bytes'],p['sha256']] and same(new[k],A/'candidate-private/src/assets/builtin'/p['file'])
            oldsize=old['index.html'].stat().st_size;newsize=new['index.html'].stat().st_size
            assert newsize<=12000000 and newsize*100<=oldsize*35
            html=new['index.html'].read_bytes();assert not re.search(rb'data:[A-Za-z0-9.+/-]+;base64,Z2xURg',html)
        bproof[m]={'files':len(new),'directExact':m!='external-v1','indexBytes':new['index.html'].stat().st_size}
    conflicts=sorted(W.glob('conflict-*.json'));assert len(conflicts)==18
    for p in conflicts:
        r=json.loads(p.read_text());s=p.with_suffix('.log');assert r['expectedRejection'] and r['actualExit']!=0 and r['source']==C['candidate'] and r['logSHA']==stamp(s)[1] and not p.with_suffix('').exists()
        if len(r['flags'])>1: assert 'External builtin delivery V1 cannot combine' in s.read_text()
    rootRaw=A/'raw-B';raw=inv(rootRaw); V=W/'raw-v3'; expected=set(R['raw']);assert len(expected)==18 and expected<=set(raw);assert all(stamp(raw[k])==[R['raw'][k]['bytes'],R['raw'][k]['sha256']] for k in expected)
    for mode in ['A0','B','A1']:
        here=inv(V/('raw-'+mode)); assert len(set(here)-{'receipt.json'})==18 and set(here)-{'receipt.json'}==expected
        assert all(same(p,raw[k]) for k,p in here.items() if k!='receipt.json')
    r=json.loads((V/'raw-independent.json').read_text());assert r['source']==C['candidate'] and r['transformed']==C['transformed'] and r['all54FilesDirectExact'] and r['wholeTexturedSceneGlb']=='HOLD_CANVAS_UNAVAILABLE'
    hold=(V/'fixture-A0.log').read_text();assert '1 failed (1)' in hold and 'glb.test.ts:13:2080' in hold
    assert not (V/'glb-A0/native.glb').exists()
    result={'terminal':'INDEPENDENT_1432_STATIC_AND_RAW54_ACTUAL_EXACT_FIXTURE_GLB_HOLD','source':C['candidate'],'transformed':C['transformed'],'targetOrdinary':359,'targetTransformed':1,'tsc':3,'static':bproof,'externalRawGlbCount':len(P),'externalRawGlbBytes':sum(p['bytes'] for p in P),'newIndexReductionPercent':100*(1-bproof['external-v1']['indexBytes']/bproof['off']['indexBytes']),'rejects':len(conflicts),'ordinaryRawExact':54,'fixtureOnlyGlb':'HOLD_GENERIC_ARTIFACT_AUDIT','wholeTexturedSceneGlb':'HOLD_CANVAS_UNAVAILABLE','browser':False,'network':False,'heap':False}
    out=D/'independent-actual-proof-static-raw54-v2.json';assert not out.exists();out.write_text(json.dumps(result,indent=2)+'\n');print(json.dumps(result))
if __name__=='__main__':main()
