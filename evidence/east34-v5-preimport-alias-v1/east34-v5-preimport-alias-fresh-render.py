"""Fresh V5 original/preimport alias/original fixed-frame14 exact comparison."""
from pathlib import Path as P
import hashlib,ast
S=P('/tmp/east34-entry-source-v1/v5-fresh-reopen-render-capped.py');raw=S.read_bytes();assert hashlib.sha256(raw).hexdigest()=='c5008fae8f5fef262d61b4daf2d915d6cd3bda88e7d37dcc95d15c30550f11b6';s=raw.decode()
def sub(a,b):
 global s
 assert s.count(a)==1,(a[:100],s.count(a));s=s.replace(a,b,1)
sub("v=sys.argv[sys.argv.index('--')+1:];assert tuple(v) in (('2',),('8',),('14',));fi=int(v[0]);out=V5_ROOT/('render-'+str(fi));assert not out.exists();out.mkdir()","v=sys.argv[sys.argv.index('--')+1:];assert len(v)==2 and v[0]=='root-authorized-east34-preimport-alias-v1'and v[1]in('A0','B','A1')and len(os.sched_getaffinity(0))==1;fi=14;arm=v[1];ALIAS_ROOT=P('/workspace/scratch/ccdb7c42ce26/east34-v5-preimport-alias-v1');out=ALIAS_ROOT/arm;assert not out.exists();out.mkdir()")
sub("acceptedPath=S/'actual-static-v3/receipt.json';maskPath=S/'actual-static-v3/anchor-masks.npz';materialPath=V5_ROOT/'materialized-scene/receipt.json';snapshot=V5_ROOT/'materialized-scene/east34-accepted-v5.blend'","""acceptedPath=S/'actual-static-v3/receipt.json';maskPath=S/'actual-static-v3/anchor-masks.npz';root=ALIAS_ROOT if arm=='B'else V5_ROOT;materialPath=root/'materialized-scene/receipt.json';snapshot=root/'materialized-scene/east34-accepted-v5.blend'
 originalPath=V5_ROOT/'materialized-scene/receipt.json';originalSnap=V5_ROOT/'materialized-scene/east34-accepted-v5.blend';assert H(originalPath)=='12bac38291e924b733b24c256d81a00d5d41eb85f4bb0b75025f73e346ea3e89'and H(originalSnap)=='07b935657149c55cb247a61aa0218014f8c4ccbd3c070c572bbf1bfaf33176d3'
 omr=jd(originalPath);amr=jd(ALIAS_ROOT/'materialized-scene/receipt.json');assert amr['terminal']=='MATERIALIZED_EAST34_V5_PREIMPORT_ALIAS_PENDING_FRESH_REOPEN'and amr['privatePrecisionA1Exact']and amr['normalizedHistoricalImageIdentityFingerprints']and amr['actualAliasImages']==16 and amr['preimportAliasProof']['actualImageCount']==16 and amr['privateAliasDerivativeSHA']=='93311613b762e15ee06843de3f2b90ab061501772ed8073aa67367d445828791'
 assert H(ALIAS_ROOT/'materialized-scene/private-image-alias.glb')==amr['privateAliasDerivativeSHA'] and H(ALIAS_ROOT/'materialized-scene/east34-accepted-v5.blend')==amr['snapshot']['sha256']""")
sub("mr['terminal']=='MATERIALIZED_EAST34_V5_SNAPSHOT_PENDING_FRESH_REOPEN'","mr['terminal']==('MATERIALIZED_EAST34_V5_PREIMPORT_ALIAS_PENDING_FRESH_REOPEN'if arm=='B'else'MATERIALIZED_EAST34_V5_SNAPSHOT_PENDING_FRESH_REOPEN')")
sub("scene=bpy.context.scene;groups=mr['snapshotSourceGroups'];","""prealias=c.exact_module(P('/tmp/east34-v5-preimport-alias-helper.py'),'7f0b1ec5c75e1b0024c9fcb3ae0fcf0c976d81e5a0e74f66888ed5bca4948efa')
 prealias.patch_modules(base,light,prealias.source_mapping(omr))
 scene=bpy.context.scene;groups=mr['snapshotSourceGroups'];""")
sub("guard();report['freshPreRenderSourceCameraRigExact']=True;report['resourceBeforeRender']=c.resource(V5_ROOT);put()","""guard();report.update(arm=arm,originalSnapshotSHA=H(originalSnap),loadedSnapshotSHA=H(snapshot),preimportAliasMaterializationReceiptSHA=H(ALIAS_ROOT/'materialized-scene/receipt.json'),actualAliasCount=len(packed),materializationProofDecodedUniqueExact=True,renderFreshNoExtraDecodeCacheWarmup=True,sourceImageClosureActual=packed,sourceNormalizedHistoricalFingerprints=True)
 report['freshPreRenderSourceCameraRigExact']=True;report['resourceBeforeRender']=c.resource(V5_ROOT);put()""")
sub("dest=out/('anchor-%02d.png'%fi);assert not dest.exists();scene.render.filepath=str(dest);t=time.monotonic();bpy.ops.render.render(write_still=True);elapsed=time.monotonic()-t;guard()","""dest=out/('anchor-%02d.png'%fi);assert not dest.exists();scene.render.filepath=str(dest)
 import resource,threading
 stop=threading.Event();trace=[c.resource(V5_ROOT)];errors=[]
 def watch():
  while not stop.wait(.2):
   try:trace.append(c.resource(V5_ROOT))
   except Exception as exc:errors.append(str(exc));return
 w=threading.Thread(target=watch,daemon=True);w.start();t=time.monotonic()
 try:bpy.ops.render.render(write_still=True);elapsed=time.monotonic()-t
 finally:stop.set();w.join();trace.append(c.resource(V5_ROOT))
 assert not errors and min(x['MemAvailableKiB']for x in trace)>=3145728;guard()
 report.update(memoryTrace=trace,processHwmKiB=resource.getrusage(resource.RUSAGE_SELF).ru_maxrss,renderObservedPeakRSSKiB=max(x['processRSSKiB']for x in trace),minMemAvailableKiB=min(x['MemAvailableKiB']for x in trace))""")
sub("assert H(snapshot)==mr['snapshot']['sha256'] and H(materialPath)==materialSHA and H(acceptedPath)==acceptedSHA and H(maskPath)==a['anchorMaskSha256']","assert H(snapshot)==mr['snapshot']['sha256'] and H(materialPath)==materialSHA and H(acceptedPath)==acceptedSHA and H(maskPath)==a['anchorMaskSha256'] and H(originalSnap)==omr['snapshot']['sha256'] and H(ALIAS_ROOT/'materialized-scene/east34-accepted-v5.blend')==amr['snapshot']['sha256']")
sub("report['terminal']='CAPTURED_EAST34_V5_FRESH_REOPEN_STILL_PENDING_INDEPENDENT_VISUAL_REVIEW'","report['terminal']='CAPTURED_EAST34_V5_PREIMPORT_ALIAS_ARM_PENDING_INDEPENDENT'")
sub("terminal='HOLD_EAST34_V5_FRESH_REOPEN_STILL'","terminal='HOLD_EAST34_V5_PREIMPORT_ALIAS_ARM'")
ast.parse(s);exec(compile(s,'<east34-v5-preimport-alias-fresh-render>','exec'),{'__name__':'__main__','__file__':str(S)})
