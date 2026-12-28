#!/usr/bin/env python3
"""East+N180 private fictional source overlay: exactly six rotation characters, no identity or other change."""
import pathlib,json,hashlib,re,sys
P=pathlib.Path
EAST=P('/tmp/cafe-east-court-v1.floorplan.json')
CEIL=P('/tmp/cafe-p0-ceil1-xfx3-native-source/cafe-P0-CEIL1-XFX3-off-reference.floorplan.json')
N180=P('/tmp/cafe-CEIL1-N180-private.floorplan.json')
PINS={EAST:'a856a80286ba934b400e27ede5b79500e3bd47138ad254de30087543d8f7e11c',CEIL:'c6a7a620c9a3081c91dd5becc7720b82d54da035b1cfee9a50133730572029e8',N180:'49a4ae97f3f40208e4baf7576244131e7f31b5a6d223996d483fed9e6eece27c'}
TARGETS=['fixture-fictional-cafe-morning-light-'+k for k in ('fridge','sink','dish','wash','display','cold-table-reference')]
sha=lambda b:hashlib.sha256(b).hexdigest()
def read(p):
 b=p.read_bytes();assert sha(b)==PINS[p],str(p);return b
def make():
 eb,cb,nb=(read(p)for p in (EAST,CEIL,N180))
 e,c,n=(json.loads(b)for b in (eb,cb,nb))
 assert e['project']['id']=='fictional-cafe-morning-light-east-court-v1'and c['project']['id']==n['project']['id']=='business-sample-fictional-cafe-morning-light'
 assert len(e['fixtures'])==len(c['fixtures'])==len(n['fixtures'])==34 and len(e['assets'])==14 and len(e['fixtureTypes'])==32
 assert len(e['walls'])==3 and len(e['openings'])==10 and len(e['ceilings'])==1 and len(e['project']['planningReference']['gaps'])==4
 assert e['fixtures']==c['fixtures'] and e['assets']==c['assets']==n['assets'] and e['fixtureTypes']==c['fixtureTypes']==n['fixtureTypes']
 xf={f['id']:f for f in e['fixtures']};nf={f['id']:f for f in n['fixtures']};assert set(xf)==set(nf)
 for id in xf:
  a=xf[id];b=nf[id]
  if id in TARGETS:assert a['rotation']==0 and b['rotation']==180 and dict(b,rotation=0)==a
  else:assert a==b
 # Text replacement limited to the exact fixture object with unique id line and exact own rotation0 token.
 out=eb;rows=[]
 for id in TARGETS:
  token=b'      "id": "'+id.encode()+b'",\n';assert out.count(token)==1
  start=out.index(token);end=out.index(b'\n    }',start)
  obj=out[start:end];old=b'      "rotation": 0,';new=b'      "rotation": 180,'
  assert obj.count(old)==1 and obj.count(new)==0
  off=start+obj.index(old);out=out[:off]+new+out[off+len(old):]
  rows.append({'fixtureId':id,'sourceModel':xf[id]['model'],'centerPlanMm':[round(1000*(xf[id]['x']+xf[id]['width']/2),9),round(1000*(xf[id]['y']+xf[id]['depth']/2),9)],'oldRotation':0,'newRotation':180})
 assert len(out)==len(eb)+12
 v=json.loads(out);assert v['fixtures']==n['fixtures'];rev=json.loads(out)
 for f in rev['fixtures']:
  if f['id']in TARGETS:f['rotation']=0
 assert rev==e
 # Revert the literal six text ranges independently; all original bytes (including updatedAt and projectId) restored.
 back=out
 for id in TARGETS:
  token=b'      "id": "'+id.encode()+b'",\n';start=back.index(token);end=back.index(b'\n    }',start);obj=back[start:end];old=b'      "rotation": 180,';new=b'      "rotation": 0,'
  assert obj.count(old)==1;off=start+obj.index(old);back=back[:off]+new+back[off+len(old):]
 assert back==eb
 receipt={'terminal':'EAST_N180_PRIVATE_NATIVE_SOURCE_ONLY','originalEastSha256':sha(eb),'oldCeil1Sha256':sha(cb),'oldN180Sha256':sha(nb),'candidateSha256':sha(out),'candidateBytes':len(out),'nativeProjectIdRetained':e['project']['id'],'privateSeparateFilenameRequired':True,'sixLiteralReversibleFieldsOnly':True,'allOtherBytesRestoredExact':True,'rawSourceNativeUnchanged':all(sha(p.read_bytes())==h for p,h in PINS.items()),'fixtures':34,'assets':14,'walls':3,'openings':10,'ceilings':1,'unplacedGaps':4,'targetRows':rows,'limitations':['No user project overwrite/registration/placement/use.','No actual CAD/GLB/render/route/physical operation until independent gated actual.','Old East and N180 remain separate originals; project ID intentionally unchanged to prove exactly six fields.']}
 return out,receipt
if __name__=='__main__':
 out,r=make()
 if len(sys.argv)==1:
  print(json.dumps({'candidate':out.decode(),'receipt':r},ensure_ascii=False))
 else:
  dest,rec=map(P,sys.argv[1:]);assert not dest.exists()and not rec.exists()
  with dest.open('xb')as f:f.write(out)
  with rec.open('x')as f:json.dump(r,f,ensure_ascii=False,indent=2);f.write('\n')
  print(r['terminal'])
