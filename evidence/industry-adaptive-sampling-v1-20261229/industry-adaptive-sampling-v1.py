"""Private source-pinned sampling allocation trial. FOS6 or MUGI, fixed96/adaptive96. No render admission."""
from pathlib import Path as P
import hashlib,sys,ast,json
H=lambda p:hashlib.sha256(P(p).read_bytes()).hexdigest()
args=sys.argv[sys.argv.index('--')+1:];assert len(args)>=2
lane,mode=args[:2];assert lane in ('fos6','mugi') and mode in ('fixed96','adaptive96')
sys.argv=sys.argv[:sys.argv.index('--')+1]+args[2:]
adaptive=mode=='adaptive96'
def patch_once(s,a,b):
 assert s.count(a)==1,a
 return s.replace(a,b)
if lane=='fos6':
 p=P('/tmp/localmart-fos6-fixed-render.py');assert H(p)=='84dc2d5e36529cba4c12fff1e6a698ac30ef0998fd19c81186c6eef3cbba05d6'
 assert H('/tmp/localmart-fos6-camera-v1/B-plan.json')=='2f8734e1b9c26804d2156404e9e8e4929d1a0083bf181da486343aa3cfeb7965'
 assert H('/tmp/localmart-fos6-still-v1-B/receipt.json')=='db8f050b711ab3339c8277e9de8d0ab052fa74e489c15355910159eba507ddbb'
 assert H('/tmp/localmart-fos6-still-v1-B/LOCALMART-central-six-reference.png')=='28bb509d3103163d6f188081b5dfa217b54bbf5bfb0782b78a77d53da3205038'
 # Outer wrapper preserves its exact source arm, BVH owner/light checks. Add only sampler config after source setup.
 s=p.read_text();a="exec(compile(s,str(p),'exec'),globals(),globals())"
 inject="""assert s.count("  r['lighting']=rule;r['profile']=plan['profile'];") == 1
s=s.replace("  r['lighting']=rule;r['profile']=plan['profile'];", '''  need(plan['arm']=='B' and a.expected_plan_sha=='2f8734e1b9c26804d2156404e9e8e4929d1a0083bf181da486343aa3cfeb7965' and s.cycles.samples==32 and not s.cycles.use_adaptive_sampling and not s.cycles.use_denoising,'fixed source sampling preimage')
  s.cycles.samples=96;s.cycles.use_adaptive_sampling=ADAPTIVE;s.cycles.adaptive_min_samples=32;s.cycles.adaptive_threshold=.025
  r['qualitySampling']={'mode':MODE,'samplesCap':s.cycles.samples,'adaptive':s.cycles.use_adaptive_sampling,'minSamples':s.cycles.adaptive_min_samples,'threshold':s.cycles.adaptive_threshold,'seed':s.cycles.seed,'denoise':s.cycles.use_denoising,'noFilter':True}
  need(s.cycles.samples==96 and s.cycles.use_adaptive_sampling==ADAPTIVE and s.cycles.seed==17 and not s.cycles.use_denoising and s.cycles.adaptive_min_samples==32 and abs(s.cycles.adaptive_threshold-.025)<1e-7,'actual sampling settings')
  r['lighting']=rule;r['profile']=plan['profile'];''')
exec(compile(s,str(p),'exec'),globals(),globals())"""
 s=patch_once(s,a,inject);ast.parse(s);exec(compile(s,str(p),'exec'),{'__name__':'__main__','__file__':str(p),'ADAPTIVE':adaptive,'MODE':mode})
else:
 p=P('/tmp/mugi-shelf-dressing-close-prereg/studio-close.py');assert H(p)=='509d4277844f5731f30dbc42e10d1850c393cccc826b0c40add688a49af820c1'
 hist=P('/tmp/mugi-shelf-dressing-close-actual-NEW');assert H(hist/'B.png')=='c9b430ff3e6bb5277ad5e680152396ddb2810f71daffc86752de61a72a59a9f3' and H(hist/'receipt.json')=='e4170c1f5cbe7ca62769632a91757e19261c5aeaddfaf016451dfed290ca390c'
 s=p.read_text();a="file=out/'B.png';scene.render.filepath=str(file);"
 b="""assert scene.cycles.samples==32 and scene.cycles.seed==17 and not scene.cycles.use_adaptive_sampling and not scene.cycles.use_denoising
scene.cycles.samples=96;scene.cycles.use_adaptive_sampling=ADAPTIVE;scene.cycles.adaptive_min_samples=32;scene.cycles.adaptive_threshold=.025
assert scene.cycles.samples==96 and scene.cycles.use_adaptive_sampling==ADAPTIVE and scene.cycles.seed==17 and not scene.cycles.use_denoising and scene.cycles.adaptive_min_samples==32 and abs(scene.cycles.adaptive_threshold-.025)<1e-7
proof['qualitySampling']={'mode':MODE,'samplesCap':96,'adaptive':ADAPTIVE,'minSamples':32,'threshold':float(scene.cycles.adaptive_threshold),'seed':17,'denoise':False,'noFilter':True}
proof['samples']=96
file=out/'B.png';scene.render.filepath=str(file);"""
 s=patch_once(s,a,b);ast.parse(s);exec(compile(s,str(p),'exec'),{'__name__':'__main__','__file__':str(p),'ADAPTIVE':adaptive,'MODE':mode})
