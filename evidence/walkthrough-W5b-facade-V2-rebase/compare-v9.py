#!/usr/bin/env python3
"""Independent A/B raw comparison for same width + exact new Chrome. No triad claim."""
import argparse,hashlib,json,pathlib,re
p=argparse.ArgumentParser()
p.add_argument('--a',type=pathlib.Path,required=True);p.add_argument('--b',type=pathlib.Path,required=True);p.add_argument('--out',type=pathlib.Path,required=True);a=p.parse_args()
def sha(b):return hashlib.sha256(b).hexdigest()
def raw(path):return path.read_bytes()
def pdf(b):
 m=list(re.finditer(rb'/ID\s*\[\s*<([0-9a-fA-F]+)>\s*<([0-9a-fA-F]+)>\s*\]',b));assert len(m)==1 and len(m[0][1])==len(m[0][2])==32
 x=m[0];return b[:x.start()]+re.sub(rb'<[0-9a-fA-F]{32}>',b'<00000000000000000000000000000000>',x[0])+b[x.end():]
A=json.loads(raw(a.a/'report.json'));B=json.loads(raw(a.b/'report.json'));assert A['rawTerminal']==B['rawTerminal']=='PASS'
assert A['phase']=='baseline-stay-three-ordinary'and B['phase']=='candidate-stay-three-positive'
keys=['schema','width','base','baseSource','candidateSource','sourceProjectSHA','sidecarSHA','sourceCanonicalSHA','browserSHA','aDist','bDist','aIndex','bIndex']
assert all(A[k]==B[k]for k in keys)
assert A['base']=='d63ec576aaa2e297870911aa8dfa301179ad7484'and A['candidateSource']=='3add25a23df7b18d7dbc918809098049b28759bc0e32242ffa77de23986d108e'and A['browserSHA']=='10bb21e0ba1d773b58058a8e208e959bbc8790cc7b446458265c054b65c98d43'
assert A['arms']['A']['rawTerminal']==B['arms']['B']['rawTerminal']=='PASS'
r={'scope':'independent same-width A/B raw non-target comparison; not A0/B/A1; no passive physical positive claim because café has no authored ceilings','width':A['width'],'pins':{k:A[k]for k in keys},'prior320HOLD':'b00471f4704a37917ed68d3456154acb11bf28f7','checks':[],'terminal':'HOLD'}
for name in [f'{tag}.{ext}'for tag in ['before','after']for ext in ['json','svg','dxf','fixtures.csv','zones.csv','specifications.csv','png','pdf','glb']]+['ordinary-before.glb','ordinary-after.glb','direct-legacy-include-registered.glb','direct-legacy-omit-cutaway.glb']:
 if name in ['before.glb','after.glb']:continue
 ba=raw(a.a/'A'/name);bb=raw(a.b/'B'/name)
 if name.endswith('.pdf'):equal=pdf(ba)==pdf(bb);basis='PDF trailer ID only'
 else:equal=ba==bb;basis='complete raw bytes'
 r['checks'].append({'path':name,'basis':basis,'pass':equal,'aSHA':sha(ba),'bSHA':sha(bb),'aBytes':len(ba),'bBytes':len(bb)})
r['terminal']='PASS' if all(x['pass']for x in r['checks'])else 'HOLD'
assert not a.out.exists()
a.out.write_text(json.dumps(r,ensure_ascii=False,indent=2)+'\n')
print(r['terminal'],len(r['checks']),[x['path']for x in r['checks']if not x['pass']])
raise SystemExit(0 if r['terminal']=='PASS'else 1)
