#!/usr/bin/env python3
"""Private LOCAL MART source-pinned 32spp minimum-light-bounce trial, no source or filter changes."""
import pathlib,hashlib,ast,os
P=pathlib.Path;H=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
prev=P('/tmp/localmart-close-96-render.py');assert H(prev)=='10a7206f7e88d91c98984158a5d319dd1b3b816295726a0990e7f9f8e3399fbf'
s=prev.read_text();MODE=os.environ.get('LOCALMART_MIN_BOUNCE_ARM');assert MODE in ('A0','B')
MIN_BOUNCE=2 if MODE=='B' else 0
def rep(a,b):
 global s
 assert s.count(a)==1,a;s=s.replace(a,b)
rep("  fixed32=fixed;s.cycles.samples=96;fixed=cfg();need(fixed[:2]+fixed[3:]==fixed32[:2]+fixed32[3:]and fixed[2]==96 and fixed32[2]==32,'only sample count 32 to 96')",r"""  fixed32=fixed
  # No material, light, maximum bounce, sample, adaptive, clamp or compositor change.
  # Only a supported RNA minimum nontransparent light-path bounce before RR.
  need(s.cycles.min_light_bounces==0,'actual baseline minimum light bounce preimage must be 0')
  def sampler_signature():
   c=s.cycles
   return {'samples':c.samples,'minLightBounces':c.min_light_bounces,'maxBounces':c.max_bounces,'diffuse':c.diffuse_bounces,'glossy':c.glossy_bounces,'transmission':c.transmission_bounces,'volume':c.volume_bounces,'minTransparent':c.min_transparent_bounces,'maxTransparent':c.transparent_max_bounces,'clampDirect':float(c.sample_clamp_direct),'clampIndirect':float(c.sample_clamp_indirect),'filterGlossy':float(c.blur_glossy),'causticsReflective':c.caustics_reflective,'causticsRefractive':c.caustics_refractive,'adaptive':c.use_adaptive_sampling,'guiding':c.use_guiding,'denoise':c.use_denoising,'seed':c.seed,'pattern':c.sampling_pattern,'offset':c.sample_offset,'animatedSeed':c.use_animated_seed,'timeLimit':c.time_limit,'lightTree':c.use_light_tree,'lightThreshold':float(c.light_sampling_threshold),'useFastGI':c.use_fast_gi,'compositor':bool(s.use_nodes),'compositing':bool(s.render.use_compositing)}
  sampler0=sampler_signature();s.cycles.min_light_bounces=MIN_BOUNCE;sampler=sampler_signature()
  need({k:v for k,v in sampler.items()if k!='minLightBounces'}=={k:v for k,v in sampler0.items()if k!='minLightBounces'} and sampler['minLightBounces']==MIN_BOUNCE,'only minLightBounces changed')
  need(sampler['samples']==32 and [sampler[k]for k in ('maxBounces','diffuse','glossy','transmission')]==[6,3,3,4]and not any(sampler[k]for k in ('adaptive','guiding','denoise','animatedSeed','useFastGI','compositor','compositing'))and sampler['seed']==17 and sampler['pattern']=='AUTOMATIC'and sampler['offset']==0 and sampler['timeLimit']==0 and sampler['lightTree'],'fixed source sampler direct PNG')
  need(cfg()==fixed32,'ordinary source profile unchanged')
  if MODE=='B':
   ap=P('/tmp/localmart-close-minbounce32-A0-v1');ar=json.loads((ap/'receipt.json').read_text());f0=ar['frames'][0]
   need(ar['terminal']=='LOCALMART_MIN_BOUNCE32_PRIVATE_CAPTURE_REVIEW_PENDING'and ar['rrStudyScope']['arm']=='A0'and ar['rrStudyScope']['historicalDecodedExact'] and f0['decodedRGBSHA']=='d8cced5e7696440a9e35c37f4ba4669a46f16372b9761d175581cf0bf135da7c' and H((ap/f0['file']).read_bytes())==f0['sha256'] and H(dec.png(ap/f0['file']))==f0['decodedRGBSHA'],'fresh exact baseline before B')
   need(ar['rrStudyScope']['samplerActual']==sampler0,'complete non-target sampler controls and min0 exact')
  r['rrStudyScope']={'arm':MODE,'samplerPreimage':sampler0,'samplerActual':sampler,'fixed32Cfg':fixed32,'singleChangedField':'minLightBounces','oneVariableOnly':True,'noCompositorGuideFilterChange':True,'pathEventCountsNotMeasured':True,'freshA0ReceiptSHA':H((ap/'receipt.json').read_bytes())if MODE=='B'else None}
""")
rep("  def guard():\n   need(cfg()==fixed", "  def guard():\n   need(sampler_signature()==sampler,'actual RR sampler exact before/after render')\n   need(cfg()==fixed")
rep("  r['samplingScope']={'onlySampleCount32to96':True,'baselineActualReceiptSHA':'adeb91a64ef6bc6da6f4cd055a95493aca9ecbbaa547d376ffe65f0acf10cba9','baselineImageSHA':'e2fe9a6eb52cd3827de739049202d9757b72469c2f903b16a96c21cbbc308c2e','cfg32':fixed32,'cfg96':fixed,'oneActualRender':True,'allGeometryLightCameraExact':True,'nativeDenoiseOff':True}","  r['rrStudyScope'].update(baselineActualReceiptSHA='adeb91a64ef6bc6da6f4cd055a95493aca9ecbbaa547d376ffe65f0acf10cba9',baselineImageSHA='e2fe9a6eb52cd3827de739049202d9757b72469c2f903b16a96c21cbbc308c2e',oneActualRender=True,allGeometryLightCameraExact=True,nativeDenoiseOff=True)")
rep("r['cameraOnlyScope']={'B96':'same accepted stocked close camera'","r['cameraOnlyScope']={'B32':'same accepted stocked close camera'")
rep("for phase,sh in [('B96',shots[1])]:","for phase,sh in [('B32',shots[1])]:")
rep("imageSHA=H(dec.png(dst));r['frames'].append",r"""imageSHA=H(dec.png(dst));r['rrStudyScope']['historicalDecodedExact']=imageSHA==baseline['frames'][1]['decodedRGBSHA']
   if MODE=='A0':need(r['rrStudyScope']['historicalDecodedExact'],'fresh A0 exact historical 32spp decoded HOLD')
   r['frames'].append""")
rep("exact one 96spp render, no rollback rerender; prior accepted actual32 frozen","exact one 32spp render, fresh A0 required before separate B")
rep("LOCALMART_CLOSE_96SAMPLE_ONLY_ACTUAL_REVIEW_PENDING","LOCALMART_MIN_BOUNCE32_PRIVATE_CAPTURE_REVIEW_PENDING")
ast.parse(s)
exec(compile(s,str(prev),'exec'),globals(),globals())
