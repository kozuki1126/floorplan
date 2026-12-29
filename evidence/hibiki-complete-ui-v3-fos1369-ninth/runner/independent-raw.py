from pathlib import Path as P
import hashlib,json,zipfile,zlib
H=lambda b:hashlib.sha256(b).hexdigest()
prefix=P('/tmp/hibiki-complete-ui-v3-fos1369-ninth')
out=P(str(prefix)+'-independent-raw.json');assert not out.exists()
arms={a:P(str(prefix)+'-raw-'+a)for a in ('A0','B','A1')}
r={a:json.loads((p/'receipt.json').read_bytes())for a,p in arms.items()}
for a,v in r.items():assert v['terminal']=='HIBIKI_COMPLETE_UI_V3_1369_RAW_'+a+'_PASS_ONLY' and len(v['cases'])==3 and not v['actualBrowser'] and not v['realDownload']
n=0
for case in ('yoru','atelier','hibiki'):
 paths=['plan.dxf','native.json','fixtures.csv','zones.csv','specification.csv']+([]if case=='hibiki'else['ordinary-plan.svg'])
 for name in paths:
  p={a:(d/case/name).read_bytes()for a,d in arms.items()};assert p['A0']==p['B']==p['A1'];assert p['B']==(P('/tmp/fos-private-reference-ui-after-search1360/raw-B')/case/name).read_bytes();n+=1
 assert all((d/case/'ordinary-plan.svg').exists()==(case!='hibiki')for d in arms.values())
assert n==17 and r['B']['privateLinkedActionSimulated'] and r['B']['privateActionSimulated']
archives={}
for name,prior,sha,members in [('private-linked-primary-reference.zip',P('/tmp/hibiki-linked-primary-v3-1352-actual/linked-primary-reference-v3.zip'),'c02bc90df4eb4a6f2927a5a25fdb46c1026706e6ffdfc9ba3a68146cd786227f',5),('private-continuation-reference.zip',P('/tmp/hibiki-zip-v2-compact-1341-actual/continuation-full-width-v2.zip'),'555ae7f236df1ddbe1cdda1806076badce754add8a592093fd953ae695df1fef',4)]:
 if name=='private-linked-primary-reference.zip':assert not any((arms[a]/name).exists()for a in ('A0','A1'))
 else:assert all((arms[a]/name).read_bytes()==(P('/tmp/fos-private-reference-ui-after-search1360/raw-B')/name).read_bytes()for a in arms)
 p=arms['B']/name;b=p.read_bytes();assert b==prior.read_bytes() and H(b)==sha
 with zipfile.ZipFile(p)as z:
  assert z.testzip()is None and len(z.infolist())==members
  got={i.filename:{'bytes':i.file_size,'sha256':H(z.read(i)),'crc32':f'{i.CRC:08x}'}for i in z.infolist()};assert all(zlib.crc32(z.read(i))==i.CRC for i in z.infolist())
 archives[name]={'bytes':len(b),'sha256':sha,'members':got}
with out.open('x')as f:json.dump({'terminal':'HIBIKI_COMPLETE_PRIVATE_UI_V3_1369_RAW_SCOPE_ONLY','ordinary17EachDirectExact':True,'inheritedV2ArchiveAllArmsDirectExact':True,'ordinaryPrimaryDenseHoldPreserved':True,'privateArchiveFiles':archives,'simulatedConsentSave':True,'actualBrowser':False,'realDownload':False,'jisCertification':False,'adoption':False},f,ensure_ascii=False,indent=2);f.write('\n')
