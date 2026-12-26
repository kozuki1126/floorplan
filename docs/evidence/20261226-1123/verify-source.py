import hashlib,json,pathlib,sys
root=pathlib.Path(sys.argv[1]); mode=sys.argv[2]
manifest=json.load(open(pathlib.Path(__file__).parent/'manifest.json'))
errors=[]
for row in manifest['paths']:
 p=root/row['path']; expected=row['preSha256' if mode=='pre' else 'postSha256']; actual=hashlib.sha256(p.read_bytes()).hexdigest() if p.is_file() else None
 if actual!=expected:errors.append((row['path'],expected,actual))
for name,expected in manifest['preserved'].items():
 p=root/name; actual=hashlib.sha256(p.read_bytes()).hexdigest() if p.is_file() else None
 if actual!=expected:errors.append((name,expected,actual))
print(json.dumps({'mode':mode,'manifest_paths':len(manifest['paths']),'preserved':len(manifest['preserved']),'errors':errors},ensure_ascii=False));sys.exit(bool(errors))
