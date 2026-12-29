"""Read-only evidence pack builder after root-controlled validation terminal.
No heavy test, render, Git ref update, new adoption, or thresholds."""
from pathlib import Path as P
import argparse,hashlib,json,tarfile,gzip,io
D=P(__file__).resolve().parent
W=P('/workspace/scratch/ccdb7c42ce26/floor-point-compact-touch1454-work')
PLAN=D/'plan.json'
PIN='2ca34bdfc0f0eecfd2035fa57c77b336e8036ed3572a4d91dc469898044b6eb6'
SRC=[1458,'8f5a7a07bc2c4026b908744c3b9306d71822c6b241717ee5edface897f9511d2']
SCRIPTS=[76,'600e39c5c1518ff6e9074ce458be8bb94b91c707801cbab1d4e71c212c15bb8c']
NEG=['keyboard-alone','keyboard-external-conflict','ime-alone','ime-floor-alone','ime-external-conflict','ime-full-conflict','compact-alone','compact-no-ime','compact-external-conflict','compact-full-conflict']
NEW=['compact','compact-extended']
def blob(b):return {'bytes':len(b),'sha256':hashlib.sha256(b).hexdigest(),'git':hashlib.sha1(f'blob {len(b)}\0'.encode()+b).hexdigest()}
def meta(p):return blob(p.read_bytes())
def pack(name,files,extra):
 out=D/f'{name}-actual.tar.gz';manifest=D/f'{name}-actual-manifest.json';assert not out.exists()and not manifest.exists()
 rows={};o=io.BytesIO()
 with tarfile.open(fileobj=o,mode='w',format=tarfile.USTAR_FORMAT)as t:
  for k in sorted(files):
   p=W/k;assert p.is_file()and not p.is_symlink();b=p.read_bytes();rows[k]=blob(b)
   ti=tarfile.TarInfo(k);ti.size=len(b);ti.mode=0o644;ti.mtime=0;t.addfile(ti,io.BytesIO(b))
 z=gzip.compress(o.getvalue(),mtime=0)
 with tarfile.open(fileobj=io.BytesIO(z),mode='r:gz')as t:
  assert set(t.getnames())==set(rows)and all(blob(t.extractfile(k).read())==v for k,v in rows.items())
 out.write_bytes(z)
 m={'source':SRC,'scripts':SCRIPTS,'pack':meta(out),'entries':rows,'noBrowserActual':True,'noAdoption':True,**extra}
 manifest.write_text(json.dumps(m,indent=2)+'\n')
 print(name,meta(out),meta(manifest))
def receipt(name,negative=False):
 r=json.loads((W/(name+'.json')).read_text());assert r['terminal']=='PASS_ONLY' and r['source']==SRC and r['scripts']==SCRIPTS and not r['browserActual'] and r['noAdoption']
 assert bool(r['actualExit'])==negative and r['logSHA']==meta(W/(name+'.log'))['sha256'];return r
def static(q):
 modes=list(q['priorBuildDirs']);assert len(modes)==22
 allm=modes+NEW+NEG;assert len(set(allm))==34;files=[];actual_inventory={}
 for mode in allm:
  name='build-'+mode;r=receipt(name,mode in NEG);p=W/(name+'-independent.json')
  i=json.loads(p.read_text());assert i['terminal']=='PASS_BUILD_BOUNDARY_ONLY'and i['source']==SRC and i['mode']==mode and i['noBrowserClaim'] and i['allPriorByteExact']==(mode in modes)
  files.extend([name+'.json',name+'.log',name+'-independent.json'])
  out=W/('dist-'+mode)
  if mode in NEG:assert not out.exists()
  else:
   cur={x.relative_to(out).as_posix():meta(x)for x in out.rglob('*')if x.is_file()and not x.is_symlink()}
   assert cur
   if mode in modes:
    prior=P(q['priorBuildDirs'][mode]);expected=q['priorBuildFiles'][mode];assert cur==expected
    assert all(meta(prior/k)==v and (prior/k).read_bytes()==(out/k).read_bytes()for k,v in expected.items())
   else:
    priorMode='ime-extended'if mode=='compact-extended'else'ime';prior=P(q['priorBuildDirs'][priorMode]);expected=q['priorBuildFiles'][priorMode]
    assert set(cur)==set(expected)and cur['index.html']!=expected['index.html'] and '中央候補なし・図面を選択' in (out/'index.html').read_text()
    assert all(cur[k]==v and meta(prior/k)==v and (prior/k).read_bytes()==(out/k).read_bytes()for k,v in expected.items()if k!='index.html')
   actual_inventory[mode]=cur
 assert len(files)==102
 pack('static',files,{'terminal':'PASS_COMPACT1458_STATIC34_BOUNDARIES_ONLY','old22Exact':modes,'new2IndexOnly':NEW,'expectedReject10NoDist':NEG,'actualOutputInventory':actual_inventory})
def raw(q):
 pins=json.loads((D/'raw-pins.json').read_text())['raw'];full=q['priorFullRawFiles'];assert len(pins)==18 and len(full)==22
 aliases=[];files=[]
 for arm in ['A0','B','A1','full']:
  name='raw-'+arm;r=receipt(name);p=W/(name+'-independent.json')
  i=json.loads(p.read_text());assert i['terminal']==('PASS_FULL22_DIRECT_EXACT_ONLY'if arm=='full'else'PASS_RAW18_DIRECT_EXACT_ONLY')and i['source']==SRC
  prior=P(q['priorFullRawDir']if arm=='full'else q['priorRawDir']);v=full if arm=='full'else pins;dest=W/name
  assert {x.relative_to(dest).as_posix()for x in dest.rglob('*')if x.is_file()and x.name!='receipt.json'}==set(v)
  for k,x in sorted(v.items()):
   a=(prior/k).read_bytes();b=(dest/k).read_bytes();assert a==b and blob(b)==x
   aliases.append({'arm':arm,'path':k,'priorExactPath':str(prior/k),**x})
  rn=json.loads((dest/'receipt.json').read_text());assert rn['terminal']==('FLOOR_COMPACT_FULL_1454_RAW_B_PASS_ONLY'if arm=='full'else'PLACEMENT_TENANT_ISOLATED_RAW_'+arm+'_PASS_ONLY')
  files.extend([name+'.json',name+'.log',name+'-independent.json',name+'/receipt.json'])
 assert len(files)==16 and len(aliases)==76
 pack('raw',files,{'terminal':'PASS_COMPACT1458_RAW54_AND_FULL22_DIRECT_EXACT_ONLY','ordinaryRaw54':True,'fullRaw22':True,'candidateFullTransformedSource':q['candidateFullTransformedSource'],'priorRawByteAliases':aliases})
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('mode',choices=['static','raw']);p.add_argument('--root-terminal',action='store_true');args=p.parse_args()
 assert args.root_terminal and meta(PLAN)['sha256']==PIN,'root terminal and plan pin required'
 q=json.loads(PLAN.read_text());assert q['candidateSource']==SRC and q['scripts']==SCRIPTS
 (static if args.mode=='static'else raw)(q)
