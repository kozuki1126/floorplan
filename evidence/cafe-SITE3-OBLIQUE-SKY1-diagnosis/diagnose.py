"""Separate nonrender diagnosis of immutable first SKY1 render setup HOLD. No candidate rerun."""
import pathlib,hashlib,json,os,ast
P=pathlib.Path;D=P(__file__).parent;H=lambda p:hashlib.sha256(P(p).read_bytes()).hexdigest()
OR=P('/tmp/cafe-SITE3-OBLIQUE-SKY1-source/actual.py');assert H(OR)=='4b1f323a860e3cce6d2afc6aacfc3c11115acbf98da44be532aa80034c6f59df'
old=P('/tmp/cafe-SITE3-OBLIQUE-SKY1-render-actual');assert H(old/'receipt.json')=='9ae1b4a169430e1f4ad575a8f029f323310ef8b395b95f2792b11cf14bd540bb';r=json.loads((old/'receipt.json').read_text());assert r['terminal']=='HOLD_XFX3_CINEMATIC264_STILL_RENDER_OR_CAPTURE'and r['issue']==''and r['frames']==[]
s=OR.read_text()
def rep(a,b):
 global s
 assert s.count(a)==1,(a,s.count(a));s=s.replace(a,b)
rep(" frozen=P('/tmp/cafe-SITE3-OBLIQUE-SKY1-probe-actual');assert H(frozen/'source-mask-receipt.json')==os.environ['SKY1_MASK_SHA']and H(frozen/'world-graph-proof.json')==os.environ['SKY1_WORLD_SHA'];assert json.loads((frozen/'world-graph-proof.json').read_text())==W and json.loads((frozen/'source-mask-receipt.json').read_text())==M and H(frozen/'source-masks.npz')==M['sourceMaskSHA']",""" diag={'terminal':'DIAG_SKY1_SETUP_PENDING','stages':[],'oldEmptyIssueRetained':True}
 def stage(k,v=None):
  diag['stages'].append({'stage':k,'observation':v});(a.out/'setup-diagnosis.json').write_text(json.dumps(diag,indent=2)+'\\n')
 stage('before-exact-frozen-replay')
 frozen=P('/tmp/cafe-SITE3-OBLIQUE-SKY1-probe-actual');assert H(frozen/'source-mask-receipt.json')==os.environ['SKY1_MASK_SHA']and H(frozen/'world-graph-proof.json')==os.environ['SKY1_WORLD_SHA'],'frozen-receipt-pin';assert json.loads((frozen/'world-graph-proof.json').read_text())==W and json.loads((frozen/'source-mask-receipt.json').read_text())==M and H(frozen/'source-masks.npz')==M['sourceMaskSHA'],'frozen-full-proof-equality'
 stage('frozen-replay-exact')""")
rep(" vl=bpy.context.view_layer;vl.use_pass_environment=True;assert vl.use_pass_environment"," vl=bpy.context.view_layer;stage('before-env-pass',bool(vl.use_pass_environment));vl.use_pass_environment=True;stage('after-env-pass',bool(vl.use_pass_environment));assert vl.use_pass_environment,'env-pass-disabled'")
rep(" scene.use_nodes=True;scene.render.use_compositing=True;nt=scene.node_tree;nt.nodes.clear();rl=nt.nodes.new('CompositorNodeRLayers');rl.layer=vl.name;comp=nt.nodes.new('CompositorNodeComposite');nt.links.new(rl.outputs['Image'],comp.inputs['Image']);fo={}"," scene.use_nodes=True;scene.render.use_compositing=True;nt=scene.node_tree;nt.nodes.clear();rl=nt.nodes.new('CompositorNodeRLayers');rl.layer=vl.name;stage('rlayers-created',{'layer':vl.name,'sockets':[{'name':q.name,'enabled':bool(q.enabled),'unavailable':bool(q.is_unavailable),'boolean':bool(q)}for q in rl.outputs]});comp=nt.nodes.new('CompositorNodeComposite');nt.links.new(rl.outputs['Image'],comp.inputs['Image']);fo={}")
rep("  q=rl.outputs.get('Image'if k=='Combined'else'Env')or (rl.outputs.get('Environment')if k=='Env'else None);assert q and q.enabled","  q=rl.outputs.get('Image'if k=='Combined'else'Env')or (rl.outputs.get('Environment')if k=='Env'else None);stage('socket-selection-'+k,None if q is None else {'name':q.name,'enabled':bool(q.enabled),'boolean':bool(q)});assert q and q.enabled,'disabled-or-missing-selected-'+k")
rep("  n=nt.nodes.new('CompositorNodeOutputFile');n.format.file_format='OPEN_EXR';n.format.color_mode='RGB';n.format.color_depth='32';n.format.exr_codec='ZIP';n.file_slots[0].path=k+'-';nt.links.new(q,n.inputs[0]);fo[k]=n","  n=nt.nodes.new('CompositorNodeOutputFile');n.format.file_format='OPEN_EXR';n.format.color_mode='RGB';n.format.color_depth='32';n.format.exr_codec='ZIP';n.file_slots[0].path=k+'-';nt.links.new(q,n.inputs[0]);fo[k]=n;stage('output-file-'+k,{'format':n.format.file_format,'mode':n.format.color_mode,'depth':n.format.color_depth,'socket':q.name})")
i=s.index(' def arm(k):');j=s.index('# Original exact static/lighting/camera reconstruction;',i)
s=s[:i]+""" stage('before-A0-context-guard');check_context();stage('A0-context-guard-exact')
 stage('compositor-roster',{'nodes':len(nt.nodes),'links':len(nt.links),'compositing':bool(scene.render.use_compositing),'envPass':bool(vl.use_pass_environment)})
 assert scene.render.use_compositing and vl.use_pass_environment and len(nt.nodes)==4 and len(nt.links)==3,'compositor-roster'
 diag['terminal']='PASS_SKY1_SETUP_DIAGNOSIS_ALL_OPERATIONS';(a.out/'setup-diagnosis.json').write_text(json.dumps(diag,indent=2)+'\\n')
 o['terminal']='PASS_SKY1_SETUP_DIAGNOSIS_ALL_OPERATIONS'
"""+s[j:]
# Existing historical wrapper catches errors; preserve actual traceback and stage without altering gates or continuing.
rep(' except Exception as e:', ' except Exception as e:') if False else None
rep("s=s.replace(\"o['terminal']=='XFX3_CINEMATIC264_THREE_REPRESENTATIVE_STILLS_CAPTURED_ONLY'\",\"o['terminal'] in ('PASS_SKY1_ACTUAL_SOURCE_WORLD_PROBE_ONLY','PASS_SKY1_LOCAL_WORLD_REFERENCE_VISUAL_REVIEW_REQUIRED')\")", """s=s.replace("except Exception as e:o.update({'terminal':'HOLD_XFX3_CINEMATIC264_STILL_RENDER_OR_CAPTURE','issue':str(e)})","except Exception as e:\\n  import traceback; (a.out/'setup-traceback.log').write_text(traceback.format_exc());o.update({'terminal':'HOLD_SKY1_SETUP_DIAGNOSIS','issue':str(e)})")
s=s.replace("o['terminal']=='XFX3_CINEMATIC264_THREE_REPRESENTATIVE_STILLS_CAPTURED_ONLY'","o['terminal']=='PASS_SKY1_SETUP_DIAGNOSIS_ALL_OPERATIONS'")""")
assert 'bpy.ops.render.render' not in s
ast.parse(s);exec(compile(s,str(OR),'exec'),{'__name__':'__main__','__file__':str(OR)})
