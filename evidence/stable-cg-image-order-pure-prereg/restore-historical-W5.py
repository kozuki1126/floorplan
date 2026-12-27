#!/usr/bin/env python3
"""Restore exact historical W5 320 two raw files and original public runner inputs. No re-export."""
import gzip,hashlib,io,json,pathlib,subprocess,sys,zipfile
repo=pathlib.Path(sys.argv[1]).resolve()
ref='3a9b0ad9ef07f85c6a00b7bccea070c4a157323f'
def show(path):return subprocess.check_output(['git','-C',str(repo),'show',ref+':'+path])
def sha(b):return hashlib.sha256(b).hexdigest()
def verify(b,h,n=None):
 assert sha(b)==h,(sha(b),h)
 if n is not None:assert len(b)==n,(len(b),n)
 return b
def parts(rows,path):
 return b''.join(verify(show(path(x)),x['sha256'],x['bytes']) for x in rows)
prefix='evidence/fictional-cg-glb-actual-20261227/'
index=json.loads(show(prefix+'parts-index.json'))
assert len(index['parts'])==22 and index['archiveSHA256']=='fa8af590553b9b22e8a67d15c4ba4c5f5da9cebc19fdc4a3e9711903f42f9afc'
archive=verify(parts(index['parts'],lambda x:x['path']),index['archiveSHA256'],10138225)
directsha='6d1ad9558e4e65a6e37d961ac97c493c8fa5d6fc9d616aa4c6980f1711cd5d87'
with zipfile.ZipFile(io.BytesIO(archive)) as z: direct=verify(z.read('objects/'+directsha),directsha,10983440)
del archive
p='evidence/walkthrough-production-package-20261228/W5b-PASSIVE-v3-B-mobile320-strict-raw-HOLD/'
m=json.loads(show(p+'CAS-manifest.json'))
name='B/package-include-registered.zip'; row=m['paths'][name]
assert row['sha256']=='e7b6de56cfe07299eb6b89aa2671060fa2fcc147e363bc48767b80e56d4979cb' and row['bytes']==10991162
obj=m['objects'][row['object']]
assert obj['rawRecipe']=={'kind':'raw-file','path':name} and len(obj['parts'])==8
packed=verify(gzip.decompress(parts(obj['parts'],lambda x:p+'objects/'+row['object']+'/%03d.gz.part'%x['index'])),row['sha256'],row['bytes'])
with zipfile.ZipFile(io.BytesIO(packed)) as z: verify(z.read('scene.cg.glb'),'81b5c57220932f88cff7e5443f7ed85b1455da98652eeac1ce1b9560520f17c5',10983440)
project=verify(show('evidence/fictional-store-audit-20261227/cafe.floorplan.json'),'e95789f17a4b1c99762decba0dc460683cb89130fa88758569343e4a370fd2b7')
sidecar=verify(show('evidence/walkthrough-plan-v1-4c73086/cafe-walkthrough-plan-v1.json'),'5da23bda04620c8c09cd69def4f32be74ea65f95ecd66843d2ae18fa657f98a5')
assert json.loads(sidecar)['source']['projectId']==json.loads(project)['project']['id']
out=pathlib.Path('/tmp/W5b-PASSIVE-v3-320-B-mobile-stay-three-v8/B')
inputs=pathlib.Path('/tmp/W5b-recovered-inputs')
files={out/'direct-include-registered.glb':direct,out/'package-include-registered.zip':packed,inputs/'cafe.floorplan.json':project,inputs/'cafe-walkthrough-plan-v1.json':sidecar}
for f,b in files.items():
 f.parent.mkdir(exist_ok=True,parents=True)
 if f.exists():assert f.read_bytes()==b,('existing conflict',str(f))
 else:
  with f.open('xb') as stream:stream.write(b)
 assert f.read_bytes()==b
print(json.dumps({'scope':'exact recovered original two raw files and public inputs, not re-exported','files':{str(f):{'sha256':sha(b),'bytes':len(b)} for f,b in files.items()}},indent=2))
