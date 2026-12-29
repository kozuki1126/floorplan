from pathlib import Path as P
import importlib.util,json,subprocess,argparse
D=P('/tmp/hibiki-native-full-pdf-v2-precision1432-runners');spec=importlib.util.spec_from_file_location('gate',D/'stage-target-tsc.py');g=importlib.util.module_from_spec(spec);spec.loader.exec_module(g)
V4='VITE_HIBIKI_LINKED_PRIMARY_REFERENCE_PACKAGE_V4_PRIVATE';MOD='VITE_HIBIKI_NATIVE_CONTINUATION_PDF_V1';FULL='VITE_HIBIKI_FULL_NATIVE_PDF_V2';EXTERNAL='VITE_BUILTIN_EXTERNAL_DELIVERY_V1'
FLOOR='VITE_FLOOR_POINT_PLACEMENT_PILOT';EXT='VITE_FLOOR_POINT_EXTENDED_PRESETS_V2';ARCHIVE='VITE_ARCHIVE_GENERATED_REFERENCE_PANEL_V1';ARCHIVE2='VITE_ARCHIVE_GENERATED_REFERENCE_PANEL_V2'
EXISTING={'off':None,'floor':FLOOR,'extended-v2':FLOOR,'atelier':'VITE_ATELIER_DRAWING_REFERENCE_CHAIN_V1_PRIVATE','hibiki':'VITE_CONTINUATION_SCHEDULE_REFERENCE_PACKAGE_V2_PRIVATE','hibiki-v3':'VITE_HIBIKI_LINKED_PRIMARY_REFERENCE_PACKAGE_V3_PRIVATE','v4':V4,'fos':'VITE_FOS_DOUBLE_PRIVATE_REFERENCE_V1','archive':ARCHIVE,'archive-v2':ARCHIVE,'catalog':'VITE_FICTIONAL_PROJECT_CATALOG_CANDIDATE','opening':'VITE_OPENING_LOCATION_PAIRED_DRAWING_V2_PRIVATE','generic-opening':'VITE_GENERIC_OPENING_DETAIL_REFERENCE_V1_PRIVATE','hibiki-v1':'VITE_CONTINUATION_SCHEDULE_REFERENCE_PACKAGE_V1_PRIVATE','walkthrough':'VITE_WALKTHROUGH_PACKAGE_V4_PRIVATE','modifier':V4,'external-v1':EXTERNAL}
CONFLICTS=[v for k,v in EXISTING.items()if v not in (None,V4,EXTERNAL)and k not in ('extended-v2','archive-v2')]+[EXT,ARCHIVE2,EXTERNAL]
assert len(EXISTING)==17 and len(CONFLICTS)==14
FONT='a3-vector-fonts/v1.floorplan-a3-native-vector-fontpack.json'
NEW_MARKERS=[b'hibiki-full-native-pdf-v2-private-reference-action','FP-01-平面図・続き表PDF3枚-参考.zip'.encode()]
OLD_MARKER=b'hibiki-native-continuation-pdf-private-reference-action'
NEG=['conflict','archive-pair-conflict','full-alone','full-v4-only','full-v1-only','external-full-alone','modifier-alone','archive-modifier-alone']
def inv(root,n):
 files={p.relative_to(root).as_posix():[p.stat().st_size,g.sha(p)]for p in root.rglob('*')if p.is_file()};assert len(files)==n;return files
def run(mode,index):
 g.stagegate();[g.prior(k)for k in ('target','app-tsc','node-tsc')]
 t=json.loads(P(str(g.PREFIX)+'-transformed-tsc.json').read_bytes());assert t['terminal']=='TRANSFORMED_APP_TSC_PASS_ONLY'and t['source']==g.CANDIDATE and t['sourceExact']and t['fullNativeV2InverseToV1Exact']
 tag=mode if mode!='conflict'else 'conflict-'+str(index);baseMode=mode if mode in EXISTING else'modifier';B=P('/workspace/scratch/ccdb7c42ce26/floorplan-builtin-external-delivery-v1-rebased1427-work');base=B/('dist-'+baseMode);out=g.B.parent/('dist-'+tag);log=P(str(g.PREFIX)+'-build-'+tag+'.log');receipt=P(str(g.PREFIX)+'-build-'+tag+'.json')
 for p in (out,log,receipt):g.fresh(p)
 env=g.env(EXISTING.get(mode))
 if mode=='extended-v2':env[EXT]='1'
 if mode in ('archive-v2','archive-modifier-alone'):env[ARCHIVE2]='1'
 if mode in ('modifier','full','conflict','archive-pair-conflict','full-v4-only'):env[V4]='1'
 if mode in ('modifier','full','conflict','archive-pair-conflict','full-v1-only','modifier-alone'):env[MOD]='1'
 if mode in ('full','conflict','archive-pair-conflict','full-alone','full-v4-only','full-v1-only','external-full-alone'):env[FULL]='1'
 if mode=='archive-pair-conflict':env[ARCHIVE]=env[ARCHIVE2]='1'
 if mode=='external-full-alone':env[EXTERNAL]='1'
 if mode=='conflict':
  env[CONFLICTS[index]]='1'
  if CONFLICTS[index]==EXT:env[FLOOR]='1'
 mem=g.mem();cmd=['taskset','-c',g.cpu(),'./node_modules/.bin/vite','build','--outDir',str(out)]
 with log.open('xb')as f:r=subprocess.run(cmd,cwd=g.B,env=env,stdout=f,stderr=subprocess.STDOUT)
 g.stagegate()
 if mode in NEG:
  if mode in ('full-alone','full-v4-only','external-full-alone'):err='Private full native PDF V2 requires HIBIKI V4 and native continuation V1 flags.'
  elif mode in ('full-v1-only','modifier-alone'):err='Private native continuation PDF modifier requires HIBIKI V4 flag.'
  elif mode=='archive-modifier-alone':err='Private archive V2 requires V1 flag.'
  elif mode=='conflict'and CONFLICTS[index]==EXTERNAL:err='Private full native PDF V2 cannot combine with another private pilot.'
  elif mode=='conflict'and CONFLICTS[index]==ARCHIVE2:err='Private native continuation PDF modifier cannot be combined with another private pilot.'
  else:err='Private HIBIKI linked primary V4 reference cannot be combined with another private UI pilot.'
  ok=r.returncode!=0 and not out.exists()and err in log.read_text();details={'conflictFlag':CONFLICTS[index]if mode=='conflict'else FULL,'expectedError':err,'noDist':not out.exists()}
 else:
  prior=json.loads((B/('build-'+baseMode+'.json')).read_bytes());expected={'archive-v2':12,'archive':10,'modifier':9,'external-v1':259}.get(baseMode,8);old=inv(base,expected);assert old==prior['files']
  actual=inv(out,expected)if out.exists()else{};idx=(out/'index.html').read_bytes()if out.exists()else b''
  if mode in EXISTING:
   exact=set(actual)==set(old)and all(g.exact(out/k,base/k)for k in old);ok=r.returncode==0 and exact and all(m not in idx for m in NEW_MARKERS)
   details={'allArtifactsDirectByteExactPriorExternal1432':exact,'expectedArtifactCount':expected,'newModifierMarkersAbsent':all(m not in idx for m in NEW_MARKERS),'artifacts':actual}
   if mode in ('off','external-v1'):
    latest=g.A.parent/('dist-off'if mode=='off'else'dist-external');latest_exact=inv(latest,expected)==actual and all(g.exact(out/k,latest/k)for k in actual);ok=ok and latest_exact;details['latestPrecisionDirectExact']=latest_exact
  else:
   eight=set(actual)==set(old)and all(g.exact(out/k,base/k)for k in old if k!='index.html');fontExact=FONT in actual and actual[FONT]==[217274,'4f8e83e1608b4b670f13b30cc1c719cbcad6f83d3c14c01a6aaa6c0557b13071']and g.exact(out/FONT,g.B/'src/lib/a3NativeVectorFontPackV1.json')
   ok=r.returncode==0 and eight and fontExact and actual.get('index.html')!=old['index.html']and all(m in idx for m in NEW_MARKERS)and b'hibiki-continuation-private-reference-action'in idx and OLD_MARKER not in idx
   details={'nonIndex8DirectByteExactNativeV1':eight,'sameFontExact':fontExact,'indexChanged':actual.get('index.html')!=old['index.html'],'newModifierMarkersPresent':all(m in idx for m in NEW_MARKERS),'tableOnlyActionPresent':b'hibiki-continuation-private-reference-action'in idx,'oldV1ActionMarkerAbsent':OLD_MARKER not in idx,'artifacts':actual}
 g.write(receipt,{'terminal':'HIBIKI_FULL_NATIVE_PDF_V2_1446_'+tag.upper()+'_STATIC_PASS_ONLY'if ok else'HOLD','source':g.CANDIDATE,'actualExit':r.returncode,'sourceExact':True,'logSHA':g.sha(log),'argv':cmd,'MemAvailableKiB':mem,**details,'browserActual':False,'adoption':False,'publicDeployment':False})
 if not ok:raise SystemExit(r.returncode or 2)
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('mode',choices=[*EXISTING,'full',*NEG]);p.add_argument('--index',type=int,choices=range(14));a=p.parse_args();assert(a.index is None)==(a.mode!='conflict');run(a.mode,a.index)
