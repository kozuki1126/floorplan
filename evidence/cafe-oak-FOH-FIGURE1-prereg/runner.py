"""Exact R1 source callback, previous ROWPHASE B as A0/A1; root-only actual."""
import pathlib,sys,hashlib,json
F=pathlib.Path(__file__).resolve().parent
R0=pathlib.Path('/tmp/cafe-oak-FOH-ROWPHASE1-prereg/runner.py')
H=lambda p:hashlib.sha256(pathlib.Path(p).read_bytes()).hexdigest()
assert H(R0)=='c6578081c84cbb05301102ccca4d089655d6078636ce5f475ac3056ade043fec'
s=R0.read_text();g={'__file__':str(R0),'__name__':'old_rowphase'}
exec(compile(s[:s.index('s=ORIG.read_text()')],str(R0),'exec'),g)
import bpy,numpy as np,time,subprocess,os,ast,importlib.util
sys.path.insert(0,str(F));spec=importlib.util.spec_from_file_location('figure_candidate',F/'candidate.py');f=importlib.util.module_from_spec(spec);spec.loader.exec_module(f)
Q=g['Q'];c=g['c'];q=json.loads((F/'plan.json').read_text());ref=pathlib.Path('/tmp/cafe-oak-FOH-ROWPHASE1-actual');prior=json.loads((ref/'rowphase-receipt.json').read_text());assert H(ref/'rowphase-receipt.json')==q['priorRowphaseReceiptSHA']
assert H(ref/'comparison.json')==q['priorRowphaseActualComparisonSHA'] and H(ref/'B.png')==q['priorRawBPNG'] and H(ref/'B.exr')==q['priorRawBEXR']
def run(scene,outdir,out,imported,base,initial,lights,fixed,lightrecord,rayhi,tri_objects,highRows,edgesHigh,v,sha_json):
 assert base.digest(imported)==initial==Q['nativeFingerprint'] and out['settings']==Q['settings'] and sha_json(v)==Q['poseSHA'] and scene.frame_current==1 and scene.cycles.seed==17 and not scene.cycles.use_denoising and not scene.cycles.use_adaptive_sampling
 h=json.loads((g['REF']/'high-actual-angular-receipt.json').read_text());assert highRows==h['anchors'] and edgesHigh==h['edges']
 mask=g['source_mask'](rayhi,tri_objects,highRows);p=outdir/'source-mask.bin';p.write_bytes(mask.tobytes());assert H(p)==q['priorSourceMaskSHA']
 # Independent geometric ray plane is exact historic camera; actual role mask was independently recast.
 subprocess.run([g['PY'],str(F/'masks.py'),str(outdir/'figure-masks.npz')],check=True,env={**os.environ,'PYTHONDONTWRITEBYTECODE':'1'})
 geom=c.shape(imported);mat0=c.snapshot(imported);assert geom==prior['sourceShapeSHA']
 phase=c.attach(scene,imported);control=base.digest(imported);mat=c.snapshot(imported);assert control==prior['arms'][1]['nativeDigest'] and phase[-1]==prior['candidateEvidence']
 r={'planSHA':H(F/'plan.json'),'sourceShapeSHA':geom,'sourceMaskSHA':H(p),'figureMasksSHA':H(outdir/'figure-masks.npz'),'priorRowphaseControlDigest':control,'arms':[]}
 def save():(outdir/'figure-receipt.json').write_text(json.dumps(r,indent=2)+'\n')
 def arm(k,digest,material):
  def check():
   assert base.digest(imported)==digest and c.shape(imported)==geom and c.snapshot(imported)==material and [lightrecord(o)for o in lights]==fixed and scene.frame_current==1 and scene.cycles.seed==17 and not scene.cycles.use_denoising and not scene.cycles.use_adaptive_sampling
  check();assert np.array_equal(g['source_mask'](rayhi,tri_objects,highRows),mask)
  a=outdir/(k+'.png');b=outdir/(k+'.exr');assert not a.exists() and not b.exists();scene.render.filepath=str(a);t=time.monotonic();bpy.ops.render.render(write_still=True);g['save_linear'](scene,b);check()
  r['arms'].append({'arm':k,'pngSHA':H(a),'exrSHA':H(b),'nativeDigest':digest,'geometrySHA':geom,'seconds':time.monotonic()-t});save()
 def audit(mode):subprocess.run([g['PY'],str(F/'audit.py'),mode,str(outdir)],check=True,env={**os.environ,'PYTHONDONTWRITEBYTECODE':'1'})
 arm('A0',control,mat);audit('RGB0')
 state=f.attach(scene,imported,c);r['candidateEvidence']=state[-1];B=base.digest(imported);assert B!=control;save();arm('B',B,c.snapshot(imported))
 f.detach(imported,state,c);assert base.digest(imported)==control and c.snapshot(imported)==mat
 arm('A1',control,mat);c.detach(imported,phase);assert base.digest(imported)==initial and c.snapshot(imported)==mat0 and c.shape(imported)==geom
 r['originalSourceRestoredExact']=True;r['terminal']='FIGURE1_ACTUAL_COMPARE_PENDING';save();out['terminal']='FIGURE1_ACTUAL_COMPARE_PENDING'
orig=g['ORIG'];s=orig.read_text();i=s.index('  # One independent high resolution raw render and official beauty-only filter.');j=s.index(' except Exception as e:',i)
s=s[:i]+"  FIGURE_RUN(scene,a.out,out,imported,base,initial,lights,fixed,lightrecord,rayhi,tri_objects,highRows,edgesHigh,v,sha_json)\n"+s[j:]
s=s.replace("return 0 if out['terminal']=='R1_ACTUAL_LOCAL_PASS_VISUAL_REVIEW_REQUIRED' else 2","return 0 if out['terminal']=='FIGURE1_ACTUAL_COMPARE_PENDING' else 2")
ast.parse(s);exec(compile(s,str(orig),'exec'),{'__file__':str(orig),'__name__':'__main__','FIGURE_RUN':run})
