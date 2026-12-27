"""Scan saved native project files and named tenant/frontage/coordination archives.
No external data/fabricated project, no arbitrary archive extraction, no root writes.
Only native v4 projects with authored nonempty frontage records.
"""
import json,zipfile,hashlib,sys
from pathlib import Path
root=Path(sys.argv[1]);out=Path(sys.argv[2]);entries={};unreadable=[];visited=0;json_members=0;overbound=[]
def consider(raw,where):
 try:
  d=json.loads(raw);p=d.get('project') if isinstance(d,dict) else None
  if not isinstance(p,dict) or d.get('app')!='floorplan' or d.get('version')!=4 or not isinstance(p.get('tenantFrontageLayouts'),list) or not p['tenantFrontageLayouts']:return
  sha=hashlib.sha256(raw).hexdigest()
  if sha not in entries:
   destination=out/(sha+'.json')
   with destination.open('xb') as f:f.write(raw)
   entries[sha]={'sha256':sha,'bytes':len(raw),'locations':[]}
  entries[sha]['locations'].append(where)
 except (ValueError,AttributeError,TypeError):pass
for folder in [root/'assets/samples',root/'evidence',root/'docs/evidence']:
 for p in sorted(folder.rglob('*.json')):
  if p.stat().st_size>2_000_000:continue
  try:consider(p.read_bytes(),{'path':str(p.relative_to(root))})
  except OSError as e:unreadable.append({'path':str(p.relative_to(root)),'error':str(e)})
archives=sorted(p for folder in [root/'evidence',root/'docs/evidence'] for p in folder.rglob('*.zip') if any(x in p.name.lower() for x in ('tenant','frontage','coordination')))
for p in archives:
 visited+=1
 try:
  with zipfile.ZipFile(p) as z:
   for i in z.infolist():
    if not i.filename.lower().endswith('.json'):continue
    if i.file_size>2_000_000:overbound.append({'archive':str(p.relative_to(root)),'member':i.filename,'bytes':i.file_size});continue
    json_members+=1
    try:consider(z.read(i),{'archive':str(p.relative_to(root)),'member':i.filename})
    except (OSError,RuntimeError,zipfile.BadZipFile) as e:unreadable.append({'archive':str(p.relative_to(root)),'member':i.filename,'error':str(e)})
 except (OSError,zipfile.BadZipFile) as e:unreadable.append({'archive':str(p.relative_to(root)),'error':str(e)})
manifest={'scope':'direct native files and tenant/frontage/coordination named zip archives, JSON ≤2MB each; saved evidence not real-world facilities; duplicates by exact original SHA','sourceRoot':'fde9c3a2941bd2e26e7fd0e601eddaa3aaf60105','archivesScanned':visited,'zipJsonMembersScanned':json_members,'overboundMembers':overbound,'unreadable':unreadable,'entries':list(entries.values())}
(out/'manifest.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2))
print('distinct documents',len(entries),'archives',visited,'zip JSON',json_members,'unreadable',len(unreadable),'overbound',len(overbound))
