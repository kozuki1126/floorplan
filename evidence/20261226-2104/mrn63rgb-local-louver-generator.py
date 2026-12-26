"""MRN-63RGBSPS one local rear-louver projection hypothesis. Isolated exact source wrapper."""
import argparse,hashlib,json,sys
from pathlib import Path
import bpy
p=argparse.ArgumentParser();p.add_argument('--source',type=Path,required=True);p.add_argument('--old',type=Path,required=True);p.add_argument('--out',type=Path,required=True);a=p.parse_args(sys.argv[sys.argv.index('--')+1:])
sha=lambda b:hashlib.sha256(b).hexdigest()
ID='galilei-mrn63rgbsps-open-no-cover-chassis1790900890-reference'
assert bpy.app.version_string=='4.3.2'
raw=a.source.read_bytes();assert sha(raw)=='b386f93648c048ff20b93f236e2e968cd7f7c5af674a4bb3ca6fbf006b4ecc83'
qa=a.old/'raw-verification.json';assert sha(qa.read_bytes())=='922d7441646b498868f544eef8c92e3ff092027b9035318f17070e37d275efaf'
PIN={'near':('223d50f0df196af01ae49ff193356ac4cf6ebc599988f4e696ce74e60144eb5c','f5e8733d61967791deff2ff0423ad7359f17cf7d48c2a30004e8f2e16804a9f9',3816,4),'mid':('cbbe664490c2d5531ea4612831f3a29b09d50a3b21edcb21751ebe99f682ba29','b4fac6b45f77332910690c043d5cb709a9248b87ea92b45ca2ee7956dfcc86dd',1552,4),'far':('4a1165de0ae6bcb2cf9f7b63be9a7e11ed6100aff57539fa33c2f6874b91be4f','5a40f62b7d9d7084f4fccbc548c1b028b36c7a33aa11c10d6a2727a2011f0934',396,2)}
for lod,(h,parts,tri,n)in PIN.items():
 assert sha((a.old/f'{ID}-{lod}.glb').read_bytes())==h and sha((a.old/f'{lod}-parts.json').read_bytes())==parts
 m=json.loads((a.old/f'{lod}-parts.json').read_text());assert m['sha256']==h and m['triangles']==tri and m['draws']==5 and sum(x['role'].startswith('rear-louver-')for x in m['parts'])==n
s=raw.decode();old="b('rear-louver-'+str(j),M,-835,835,326.2,330,z,z+5)";new="b('rear-louver-'+str(j),M,-835,835,{775:322,794:316,813:309,832:300}[z],330,z,z+5)"
assert s.count(old)==1
t=s.replace(old,new,1);assert t.replace(new,old,1)==s
# Preserve every source geometry definition except the local louver Y-front argument.
# Metadata revision marks inference; generator source is identical outside geometry line + metadata.
assert t.count("'revision':'0.1.0'")==1
t=t.replace("'revision':'0.1.0'","'revision':'0.1.1-local-rear-louver-projection-hypothesis'",1)
anchor="'normalAssetRegistered':False"
assert t.count(anchor)==1
t=t.replace(anchor,"'localRearLouverInference':'Stepped forward projection approximated from TS3-50312-0 section and exact MRN-63RGBSPS release photograph. Actual projection/radius/count unknown; no airflow, cooling, connection or installation certification. Prior whole visual HOLD retained.',"+anchor,1)
sys.argv=['blender','--',str(a.out)]
exec(compile(t,'generate_mrn63_louver_derived.py','exec'),{'__name__':'__main__'})
(a.out/'generate_mrn63_louver_derived.py').write_text(t)
r=[]
for lod,(h,parts,tri,n)in PIN.items():
 p=a.out/f'{ID}-{lod}.glb';m=json.loads((a.out/f'{lod}-parts.json').read_text());assert m['sha256']==sha(p.read_bytes()) and m['triangles']==tri and m['draws']==5
 assert m['sourceBodyConnectionPermitted'] is False and m['normalAssetRegistered'] is False and m['actualCoolingVerified'] is False
 r.append({'lod':lod,'sourceSHA256':h,'candidateSHA256':sha(p.read_bytes()),'oldAndNewTriangles':tri,'louverCount':n})
(a.out/'local-louver-generation.json').write_text(json.dumps({'scope':'One local rear louver projection shape hypothesis only','sourcePlanGit':'8ddd24cd82ca9d7b0ff5477483f10b01f1014719','sourceGeneratorSHA256':sha(raw),'priorWholeVisualHOLD':True,'actualDimensionsVerified':False,'records':r},indent=2)+'\n')
