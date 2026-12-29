#!/usr/bin/env python3
"""LOCAL MART cold-close native fixed96 vs adaptive96 only, prior exact direct-PNG control."""
import pathlib,hashlib,ast,os
P=pathlib.Path;H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
prev=P('/tmp/localmart-close-96-render.py');assert H(prev)=='10a7206f7e88d91c98984158a5d319dd1b3b816295726a0990e7f9f8e3399fbf'
s=prev.read_text()
MODE=os.environ.get('LOCALMART_ADAPTIVE_ARM');assert MODE in ('A0','B')
ADAPTIVE=MODE=='B'
def rep(a,b):
 global s
 assert s.count(a)==1,a;s=s.replace(a,b)
marker="  stockObjects=[]\n  def guard():"
rep(marker,r"""  # Keep original exact 96-cap settings, add the same inactive min/threshold values to both arms.
  # The only active sampler change is the adaptive boolean, not source, exposure, sample cap or guide pipeline.
  prior96path=P('/tmp/localmart-close-96-actual-v1');prior96=json.loads(exact(prior96path/'receipt.json','b3187b37e08596c7f4e538e76a16f418414b2fc0aa83b098b2510fd98fa9ea84'))
  need(H((prior96path/'B96-LOCALMART-cold-bank-close.png').read_bytes())=='7387ad740a3576a9a186ebe31cc4558639f9db7a935ab035bce63bb5b2d68710','historical B96 original')
  need(prior96['frames'][0]['decodedRGBSHA']=='e414d24719f72c742db3d92a6411e8d4c39918bd8ea42fb26b79405a500cd60d' and prior96['samplingScope']['cfg96']==list(fixed),'exact historical fixed96 profile')
  fixed96=cfg();s.cycles.adaptive_min_samples=32;s.cycles.adaptive_threshold=.05;s.cycles.use_adaptive_sampling=ADAPTIVE
  fixed=cfg();need(fixed[:15]+fixed[16:]==fixed96[:15]+fixed96[16:] and fixed[15]==ADAPTIVE and fixed96[15] is False,'only active setting adaptive toggle')
  def sampler_signature():
   c=s.cycles
   return {'cap':c.samples,'adaptive':c.use_adaptive_sampling,'minSamples':c.adaptive_min_samples,'threshold':float(c.adaptive_threshold),'seed':c.seed,'pattern':c.sampling_pattern,'offset':c.sample_offset,'animatedSeed':c.use_animated_seed,'timeLimit':c.time_limit,'guiding':c.use_guiding,'lightTree':c.use_light_tree,'lightSamplingThreshold':float(c.light_sampling_threshold),'denoise':c.use_denoising,'compositor':bool(s.use_nodes),'compositing':bool(s.render.use_compositing)}
  sampler=sampler_signature();need(sampler['cap']==96 and sampler['adaptive']==ADAPTIVE and sampler['minSamples']==32 and abs(sampler['threshold']-.05)<1e-7 and sampler['seed']==17 and sampler['pattern']=='AUTOMATIC' and sampler['offset']==0 and not sampler['animatedSeed'] and sampler['timeLimit']==0 and not sampler['guiding'] and not sampler['denoise'],'exact active original profile')
  r['adaptiveStudyScope']={'arm':MODE,'mode':'fixed96'if not ADAPTIVE else'adaptive96','historicalFixed96ReceiptSHA':H((prior96path/'receipt.json').read_bytes()),'historicalFixed96ImageSHA':prior96['frames'][0]['sha256'],'fixedPreimageCfg':fixed96,'actualCfg':fixed,'sampler':sampler,'onlyActiveToggleAdaptive':True,'noCompositorOrGuideChange':True,'physicalQualityAdmission':False,'nativeMutation':False,'perPixelSamplesNotMeasured':True}
  if ADAPTIVE:
   ap=P('/tmp/localmart-close-adaptive96-A0-v1');ar=json.loads((ap/'receipt.json').read_text());afs=ar['frames'][0]
   need(ar['terminal']=='LOCALMART_ADAPTIVE96_PRIVATE_CAPTURE_REVIEW_PENDING'and ar['adaptiveStudyScope']['arm']=='A0'and ar['adaptiveStudyScope']['historicalDecodedExact'] and afs['decodedRGBSHA']==prior96['frames'][0]['decodedRGBSHA'],'fresh exact fixed96 control before adaptive')
   need(H((ap/afs['file']).read_bytes())==afs['sha256']and H(dec.png(ap/afs['file']))==afs['decodedRGBSHA'],'fresh actual control bytes')
   oldsam=ar['adaptiveStudyScope']['sampler'];need({k:v for k,v in oldsam.items()if k!='adaptive'}=={k:v for k,v in sampler.items()if k!='adaptive'}and oldsam['adaptive'] is False,'all non-target sampler fields identical')
   r['adaptiveStudyScope']['freshA0ReceiptSHA']=H((ap/'receipt.json').read_bytes())
  stockObjects=[]
  def guard():
   need(sampler_signature()==sampler,'exact sampler profile before/after actual render')""")
rep("'onlySampleCount32to96':True","'onlySampleCount32to96':not ADAPTIVE")
rep("imageSHA=H(dec.png(dst));r['frames'].append",r"""imageSHA=H(dec.png(dst));r['adaptiveStudyScope']['historicalDecodedExact']=imageSHA==prior96['frames'][0]['decodedRGBSHA']
   if not ADAPTIVE:need(r['adaptiveStudyScope']['historicalDecodedExact'],'fresh fixed96 decoded exact original HOLD')
   r['frames'].append""")
rep("LOCALMART_CLOSE_96SAMPLE_ONLY_ACTUAL_REVIEW_PENDING","LOCALMART_ADAPTIVE96_PRIVATE_CAPTURE_REVIEW_PENDING")
ast.parse(s)
exec(compile(s,str(prev),'exec'),globals(),globals())
