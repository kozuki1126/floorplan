from pathlib import Path
import json,difflib,hashlib,subprocess
r=Path('/tmp/catalog-continuous-add-repin-prereg');old=Path('/tmp/floorplan-combined1504-initial-actual/candidate');new=Path('/tmp/catalog-continuous-add-full-actual/candidate')
p=json.loads((r/'transform-probe.json').read_text()); paths={'ime':'src/AppFloorPointPilot.tsx','extended':'src/components/InspectorFloorPointPilot.tsx','compact':'src/components/InspectorFloorPointPilot.tsx','compact-extended':'src/components/InspectorFloorPointPilot.tsx'}
def sha(x):return hashlib.sha256(x).hexdigest()
def git(x):return hashlib.sha1(f'blob {len(x)}\0'.encode()+x).hexdigest()
def diff(a,b):
 a=a.splitlines(keepends=True);b=b.splitlines(keepends=True)
 return [(b''.join(a[i:j]),b''.join(b[k:l]),i,j,k,l,a,b) for tag,i,j,k,l in difflib.SequenceMatcher(None,a,b,autojunk=False).get_opcodes() if tag!='equal']
# exact change with smallest common context; only unchanged surrounding lines qualify; disjoint transformation anchors cited by commutation.
def commute(a,b,ta,tb):
 x=ta; step=[]
 for before,after,i,j,k,l,aa,bb in diff(a,b):
  found=None
  for n in range(0,7):
   if before and after and n==0: ob,nb=before,after
   else:
    left=min(n,i,k);right=min(n,len(aa)-j,len(bb)-l)
    if aa[i-left:i]!=bb[k-left:k] or aa[j:j+right]!=bb[l:l+right]:continue
    ob=b''.join(aa[i-left:j+right]);nb=b''.join(bb[k-left:l+right]);
   if not ob or not nb or x.count(ob)!=1:continue
   y=x.replace(ob,nb,1)
   if y.count(nb)!=1:continue
   found=(ob,nb,y);break
  if not found:raise Exception(('anchor-hold',i,j,k,l))
  ob,nb,x=found;step.append((ob,nb))
 if x!=tb:raise Exception(('commutation-hold',sha(x),sha(tb)))
 for ob,nb in step[::-1]:
  assert x.count(nb)==1;x=x.replace(nb,ob,1)
 assert x==ta
 return len(step)
res=[]
for name,v in p['old'].items():
 path=paths.get(name,'src/App.tsx'); a=(old/path).read_bytes();b=(new/path).read_bytes();ta=(r/f'old-{name}.txt').read_bytes();tb=(r/f'new-{name}.txt').read_bytes();assert sha(ta)==v['outputSHA'] and sha(tb)==p['new'][name]['outputSHA'];
 res.append({'mode':name,'source':path,'oldSourceSHA':sha(a),'newSourceSHA':sha(b),'oldTransformedSHA':sha(ta),'newTransformedSHA':sha(tb),'newTransformedGit':git(tb),'exactUXHunksAppliedForwardAndInverse':commute(a,b,ta,tb)})
# explicit old->new constants, only literal bytes; source pin and historical transformed output pin values
mapping=p['repins']|{p['old'][n]['outputSHA']:p['new'][n]['outputSHA'] for n in ['hibiki-v3','hibiki-v4','hibiki-native-pdf-v1','hibiki-full-pdf-v2','tenant']}
changes=[]
for f in list((new/'src').rglob('*.ts'))+list((new/'src').rglob('*.tsx'))+[new/'vite.config.ts']:
 raw=f.read_bytes();newraw=raw;used=[]
 for a,b in mapping.items():
  n=newraw.count(a.encode())
  if n:used.append({'old':a,'new':b,'count':n});newraw=newraw.replace(a.encode(),b.encode())
 if used:
  v=newraw
  for row in reversed(used):
   assert v.count(row['new'].encode())==row['count'];v=v.replace(row['new'].encode(),row['old'].encode())
  assert v==raw;changes.append({'path':str(f.relative_to(new)),'beforeSHA':sha(raw),'afterSHA':sha(newraw),'afterGit':git(newraw),'pinEdits':used})
print(json.dumps({'classification':'PURE_SOURCE_COMMUTATION_NOT_BUILD','transforms':res,'repinFiles':changes,'mapping':mapping},indent=2))
