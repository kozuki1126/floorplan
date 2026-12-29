"""Root-only causal A0/B/A1 640x360 32spp, seven adjacent outer CG props. Requires actual static PASS."""
import ast,pathlib,hashlib
P=pathlib.Path;N=P('/tmp/localmart-fos-next-outer-v1');raw=(N/'static.py').read_bytes();assert hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()=='f1055654bf3f542a9f754ef8dd9d8a5f29486749'
a=ast.parse(raw.decode());a.body[-1:]=ast.parse("compile(s,'<localmart-next-outer-static-unexecuted>','exec')").body;ast.fix_missing_locations(a);ns={};exec(compile(a,'<retail-triad-wrapper>','exec'),ns);s=ns['s'];R=ns['R']
s+=r'''
accepted=Path('/tmp/localmart-fos-next-outer-v1/actual-static');rec=json.loads((accepted/'candidate-static.json').read_bytes());assert rec['terminal']=='PASS_E5C_ADJACENT_OUTER_SEVEN_ACTUAL_STATIC_ONLY' and rec==c0 and sha(accepted/'owners640.npz')==c0['maskSHA256'] and (accepted/'owners640.npz').read_bytes()==(O/'owners640.npz').read_bytes(),'exact accepted independent actual static required'
s.cycles.samples=32;assert s.cycles.seed==17 and not s.cycles.use_adaptive_sampling and not s.cycles.use_denoising and s.render.threads==1 and s.render.resolution_x==640 and s.render.resolution_y==360
rr={'terminal':'HOLD_E5C_ADJACENT_OUTER_SEVEN_CAUSAL_TRIAD','actualRender':False,'sourceStaticSHA':sha(accepted/'candidate-static.json'),'sourceMaskSHA':sha(accepted/'owners640.npz'),'resolution':[640,360],'samples':32,'seed':17,'sourceTriangles':108806,'candidateTriangles':110778,'frames':[],'nativeMutation':False,'registeredInventoryMutation':False,'stockContribution':0,'priceContribution':0,'physicalSupportAdmission':False,'wholeQualityAdmission':False,'actualRouteAdmission':False}
def saveR():(O/'triad-receipt.json').write_text(json.dumps(rr,indent=2,ensure_ascii=False,allow_nan=False)+'\n')
def memory():
 mem=int(next(a.split()[1]for a in Path('/proc/meminfo').read_text().splitlines()if a.startswith('MemAvailable:')));assert mem>=4000000,'per-arm host headroom';return mem
saveR()
try:
 for arm in ['A0','B','A1']:
  on=arm=='B';mem=memory()
  for ob in more:
   linked=ob.name in s.objects
   if on and not linked:lay2.objects.link(ob)
   if not on and linked:lay2.objects.unlink(ob)
  bpy.context.view_layer.update();assert sum(ob.name in sel for ob in s.objects)==(7 if on else 0)
  exp=mB if on else mA;tree=tAll if on else current;actual=dense(tree);assert np.array_equal(actual,exp),'same actual owner mask before arm'
  assert frozen_mesh_signature(src)==origSig and frozen_mesh_signature(old)==innerSig and frozen_mesh_signature(new)==outerSig and (not on or frozen_mesh_signature(more)==c0['newMeshSignature'])
  assert len([ob for ob in s.objects if ob.type=='LIGHT'])==15
  p=O/(arm+'.png');assert not p.exists();s.render.filepath=str(p);start=time.monotonic();bpy.ops.render.render(write_still=True);assert p.exists()
  bpy.context.view_layer.update();actual=dense(tree);assert np.array_equal(actual,exp),'same actual owner mask after arm'
  assert frozen_mesh_signature(src)==origSig and frozen_mesh_signature(old)==innerSig and frozen_mesh_signature(new)==outerSig and(not on or frozen_mesh_signature(more)==c0['newMeshSignature'])
  rr['frames'].append({'arm':arm,'file':p.name,'sha256':sha(p),'bytes':p.stat().st_size,'seconds':time.monotonic()-start,'samples':32,'ownerDigest':H(exp.tobytes()),'MemAvailableKiB':mem});saveR()
 rr.update(terminal='CAPTURED_E5C_ADJACENT_OUTER_SEVEN_CAUSAL_TRIAD_PENDING_INDEPENDENT',actualRender=True);saveR()
except Exception as ex:rr.update(failure=str(ex));saveR();raise
'''
exec(compile(s,'<localmart-adjacent-causal-triad>','exec'),{'__name__':'__main__','__file__':str(R)})
