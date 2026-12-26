"""VT-T21M local lower apron v011. Execute only in a new isolated directory."""
import argparse,hashlib,json,sys
from pathlib import Path
import bpy
p=argparse.ArgumentParser();p.add_argument('--source',type=Path,required=True);p.add_argument('--old',type=Path,required=True);p.add_argument('--out',type=Path,required=True);a=p.parse_args(sys.argv[sys.argv.index('--')+1:])
sha=lambda b:hashlib.sha256(b).hexdigest()
ID='glory-vtt21m-closed-d371-reference'
assert bpy.app.version_string=='4.3.2'
raw=a.source.read_bytes();assert sha(raw)=='9c0f5f20905c49b77b43221a65d71bc9b6b6b1be674a6660e3e531a2aa348570'
assert sha((a.old/'raw-audit.json').read_bytes())=='c22c97e70e31a5561ab157dc29ae2d2b545ae0b25ea07c3ad6fec0b390d9803d'
PIN={'near':('a23bd39512c531f6da67a40fee4397c5ceb3decd8c71d0687be90ce65c90bca2',940,952),'mid':('071af5d37a03beb0069a2f70c5086c2dd40e7afd72f334cbb2885603e6452a54',588,600),'far':('38f00e08ca745b89e6b63fa33f0c29430c71665409acf070f5bb5fa011c3e5ab',420,432)}
for lod,(h,o,n) in PIN.items():assert sha((a.old/f'{ID}-{lod}.glb').read_bytes())==h
s=raw.decode()
old='white+=box(-324.98,324.98,fy,back,615.02,705)'
new='white+=prism_x(-324.98,324.98,[(-93.52,615.02),(-130,615.02),(-159,620),(-177,630),(-185.5,650),(-185.5,705),(-93.52,705)])'
assert s.count(old)==1
t=s.replace(old,new,1);assert t.replace(new,old,1)==s
# The only generator geometry-source delta is the one lower-apron term.
# Set explicit hypothesis metadata separately; preserve original definitions.
ns={'__name__':'lower_apron_derived'};exec(compile(t,'lower_apron_derived.py','exec'),ns)
ns['REV']='0.1.1-local-apron-profile-hypothesis'
ns['META']={**ns['META'],'revision':ns['REV'],'lowerApronInference':'Seven-point convex return, inferred from same-family standard high-denomination product photo; actual curvature/part size unknown. Static closed/off only, physical attachment not verified. Original upper side slit and all other source geometry retained. Prior whole visual HOLD remains.'}
a.out.mkdir(parents=True,exist_ok=False);(a.out/'source-derived.py').write_text(t)
r=[]
for lod,(h,o,n) in PIN.items():
 g=ns['build'](lod);assert sum(map(len,g.values()))==n and len(g)==5
 ns['export'](lod,a.out);p=a.out/f'{ID}-{lod}.glb'
 r.append({'lod':lod,'oldSHA256':h,'newSHA256':sha(p.read_bytes()),'oldTriangles':o,'newTriangles':n})
(a.out/'manifest.json').write_text(json.dumps(ns['META'],ensure_ascii=False,indent=2)+'\n')
(a.out/'local-apron-generation.json').write_text(json.dumps({'scope':'Single lower-apron shape hypothesis, no actual curvature/installation/operation/whole visual certification; unregistered','priorWholeVisualHOLD':True,'sourcePlanGit':'42682ef2f30cc50986ff4baa6de23ec76a36b6dc','sourceGeneratorSHA256':sha(raw),'records':r},indent=2)+'\n')
