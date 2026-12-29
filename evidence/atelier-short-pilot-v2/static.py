import ast,pathlib,hashlib
P=pathlib.Path
b=P('/tmp/atelier-right1-u4-b32-v1/preview.py').read_bytes();assert hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest()=='f02cc030823f44aedd5c877c72e2f7f159a56be3'
a=ast.parse(b.decode());a.body[-1]=ast.parse("exec(prefix+tail+\"'''\")").body[0];ast.fix_missing_locations(a);ns={};exec(compile(a,'<B-source-wrapper>','exec'),ns)
s=ns['s'].replace("need(not OUT.exists(),'fresh actual output');OUT.mkdir();","").replace(";rec(r)","")
t=ns['tail'].split("  p=OUT/'U4-B-owners.npz';p.write_bytes")[0]
assert 'bpy.ops.render.render' not in s+t
t+=r'''  plan=gitread(P('/tmp/atelier-short-pilot-v2/selected-plan.json'),'fa8b3c3da72ef38ba4c96a685888ac4213a2615e')
  need(plan['terminal']=='PASS_ATELIER_PILOT_V2_SELECTED_SOURCE_MATH_AND_DIAG_ONLY'and all(plan['gates'].values())and len(plan['frames'])==8 and len(plan['continuous'])==71 and plan['segments']==70,'exact source camera math plan')
  diag=gitread(P('/tmp/atelier-short-pilot-v2/diagnostic-valid.json'),'dc7c1b72f46ac3b2b7809aab1431c5e18c852b19')
  need(diag['terminal']=='ATELIER_SHORT_PILOT_V2_CAMERA_CANDIDATE_DIAGNOSTICS_ONLY'and diag['firstAllUnchangedGatesPass']=='C2'and plan['id']=='C2','predeclared first complete C2 candidate exact')
  witness=next(x for x in diag['alternatives']if x['id']=='C2');need(witness['allUnchangedGatesPass']and [x['pose']for x in witness['frames']]==plan['frames'],'exact selected diagnostic poses')
  current=P('/tmp/atelier-right1-u4-b32-v1-actual')
  hist=json.loads(read(current/'receipt.json','6eafec7a7824307acf4d55746ae84fd785b790760740f4584eea82b42104bac1'))
  need(hist['terminal']=='CAPTURED_RIGHT1_U4_B32_STILL_PENDING_INDEPENDENT_VISUAL_REVIEW'and hist['right1StaticProof']==prior,'exact current right1 actual source')
  read(current/'U4-B.png','fd0874fb7ac053241b74598e00cebeb4814c6ab15c854a32f7e94ae3dee65627');read(current/'U4-B-owners.npz',prior['maskSHA256'])
  with np.load(current/'U4-B-owners.npz',allow_pickle=False)as z:need(np.array_equal(z['candidate'],candidate),'exact current dense full resolution source owner')
  need(newtree[3]==68276 and base.digest(right)==prior['addedFingerprint']and len([o for o in scene.objects if o.type=='LIGHT'])==9 and not any(o.name.startswith('CG_ONLY_ATELIER_IDENTITY_')for o in scene.objects),'exact current no identity source')
  # Camera basis fixed sensor focal length, no hidden/proxy objects. Near rays are actual imported BVH.
  def basis(v):
   e=Vector(v['position']);f=(Vector(v['aim'])-e).normalized();q=f.to_track_quat('-Z','Y');return e,f,q@Vector((1,0,0)),q@Vector((0,1,0))
  def direction(f,rr,up,x,y):return (f+rr*x*36/48+up*y*20.25/48).normalized()
  continuous=[];last=None
  for v in plan['continuous']:
   e,f,rr,up=basis(v);dn=src.hit(newtree,e,Vector((0,0,-1)));uphit=src.hit(newtree,e,Vector((0,0,1)))
   need(dn and dn['owner']=='Shell_Floor'and abs(dn['distanceM']-1.62)<=2e-5 and uphit and uphit['owner']=='ceiling-atelier-facility-fitout-reference'and abs(uphit['distanceM']-1.12)<=2e-5,'actual floor/head at '+str(v['timeSeconds']))
   nearest=[newtree[0].find_nearest(Vector((e.x,e.y,4.2+float(z)))) for z in np.linspace(.35,1.82,31)]
   need(all(h[0]is not None and h[3]>=.34998 for h in nearest),'actual 31 body nearest')
   for x,y in [(0,0),(-1,-1),(-1,1),(1,-1),(1,1)]:
    h=newtree[0].ray_cast(e,direction(f,rr,up,x,y),.35);need(h[0]is None,'actual five near-frustum rays clear')
   step=0 if last is None else (e-last).length;need(step<=.05,'actual segment step');last=e
   continuous.append(dict(time=v['timeSeconds'],point=list(e),floor=dn,head=uphit,bodyMinM=min(float(h[3])for h in nearest),nearFrustumClear=5,stepM=step))
  need(len(continuous)==71,'actual all continuous samples')
  # Independent role classification for each actual grid and dense pixel source witness.
  leftRoles={'fx-atelier-left1','fx-atelier-left2','fx-atelier-left3'};rightRoles={'fx-atelier-right1','fx-atelier-right2'};fits={'fx-atelier-fitting1','fx-atelier-fitting2'};glass={'opening-atelier-left-glass','opening-atelier-right-glass'}
  def groups(counts):
   return dict(left=sum(counts.get(k,0)for k in leftRoles),right=sum(counts.get(k,0)for k in rightRoles),cloth=sum(v for k,v in counts.items()if 'GARMENT_'in k and k.endswith('_cloth')),fitting=sum(counts.get(k,0)for k in fits),floor=counts.get('Shell_Floor',0),wall=sum(v for k,v in counts.items()if k.startswith('wall-atelier-')),outerGlass=sum(counts.get(k,0)for k in glass),unknown=counts.get('__UNKNOWN__',0))
  scene.render.resolution_x=320;scene.render.resolution_y=180;scene.render.resolution_percentage=100;scene.cycles.samples=32
  def camera_pilot(v,runtime=False):
   cd.lens=24;cam.location=Vector(v['position']);cam.rotation_quaternion=(Vector(v['aim'])-cam.location).to_track_quat('-Z','Y');bpy.context.view_layer.update();activecheck(runtime)
   need(scene.render.resolution_x==320 and scene.render.resolution_y==180 and scene.render.resolution_percentage==100 and scene.cycles.samples==32 and scene.cycles.seed==17 and scene.render.threads==1 and not scene.cycles.use_denoising and not scene.cycles.use_adaptive_sampling,'fixed pilot render settings')
  def dense_pilot(v,runtime=False):
   camera_pilot(v,runtime);m=np.zeros((180,320),np.uint16);fr=cd.view_frame(scene=scene);xs=[p.x/-p.z for p in fr];ys=[p.y/-p.z for p in fr];l,rt=min(xs),max(xs);btm,top=min(ys),max(ys);mat=cam.matrix_world.to_3x3();e=cam.matrix_world.translation
   for y in range(180):
    for x in range(320):
     dr=mat@Vector((l+(x+.5)*(rt-l)/320,top-(y+.5)*(top-btm)/180,-1));p,n,i,d0=newtree[0].ray_cast(e,dr.normalized(),100)
     if p is not None:m[y,x]=lookup[newtree[1][i]]
   return m
  proof=[];denseMasks=[];nd=[(float(x),float(y))for y in np.linspace(-.95,.95,17)for x in np.linspace(-.95,.95,31)]+[(x,y)for x in(-1.,1.)for y in(-1.,1.)]
  for v in plan['frames']:
   e,f,rr,up=basis(v);rawHits=[];counts={}
   for x,y in nd:
    h=src.hit(newtree,e,direction(f,rr,up,x,y));k=h['owner']if h else '__UNKNOWN__';counts[k]=counts.get(k,0)+1;rawHits.append([k,h['distanceM']if h else None])
   g=groups(counts);need(len(rawHits)==531 and g['unknown']==g['outerGlass']==0 and g['left']>=2 and g['right']>=2 and g['cloth']>=5 and g['fitting']>=4 and g['floor']>=100 and g['wall']>=80,'actual 531 grid frame '+str(v['frame'])+' '+str(g))
   m=dense_pilot(v);dc={k:int((m==i).sum())for k,i in lookup.items()};dc['__UNKNOWN__']=int(np.sum(m==0));dg=groups(dc)
   need(dg['unknown']==dg['outerGlass']==0 and dg['cloth']>=400 and dg['left']>=100 and dg['right']>=100 and dg['fitting']>=300 and dg['floor']>=10000 and dg['wall']>=8000,'actual dense frame '+str(v['frame'])+' '+str(dg))
   w=witness['frames'][v['frame']];need(w['gridPass']and w['densePass']and g==w['gridGroups']and counts==w['gridRoleCounts']and dg==w['denseGroups']and dc==w['denseRoleCounts']and H(m.tobytes())==w['ownerDigest'],'independent exact C2 diagnostic owner proof')
   denseMasks.append(m);proof.append(dict(frame=v['frame'],pose=v,gridGroups=g,gridHits=rawHits,denseGroups=dg,denseRoleCounts=dc,ownerDigest=H(m.tobytes()),quaternion=list(cam.rotation_quaternion)))
  need(len(proof)==8 and len({x['ownerDigest']for x in proof})==8,'8 distinct actual owner masks')
  need(min(x['bodyMinM']for x in continuous)==witness['minBodyNearestM'] and max(x['stepM']for x in continuous)==witness['maxStepM'] and min(x['nearFrustumClear']for x in continuous)==witness['minNearFrustumClear'],'exact C2 physical diagnostic')
  activecheck();need(base.digest(right)==prior['addedFingerprint'],'right1 no mutation')
  import io,base64
  bio=io.BytesIO();np.savez_compressed(bio,owner=np.stack(denseMasks),roles=np.array(sorted(lookup,key=lookup.get)))
  result=dict(terminal='PASS_ATELIER_SHORT_PILOT_V2_ACTUAL_STATIC_ONLY',prereg='e30a5b6b8343ed3d701439d1f5ccba2e97536617',sourcePlan='fa8b3c3da72ef38ba4c96a685888ac4213a2615e',sourceCurrentRight1='c21876d71c2888581793737bfdabc25f9be5db1a',triangles=newtree[3],continuous=continuous,frames=proof,maskSHA256=H(bio.getvalue()),maskBase64=base64.b64encode(bio.getvalue()).decode(),actualStatic=True,actualRender=False,videoAdmission=False,qualityAdmission=False,nativeMutation=False,physicalSupportAdmission=False,priceContribution=0,stockContribution=0)
  print('PILOT_STATIC_JSON:'+json.dumps(result,separators=(',',':'),allow_nan=False))
 except Exception as e:
  import traceback
  print('PILOT_STATIC_JSON:'+json.dumps(dict(terminal='HOLD_ATELIER_SHORT_PILOT_V2_STATIC',failure=str(e),traceback=traceback.format_exc())))
  return 2
 return 0
if __name__=='__main__':raise SystemExit(main())
'''
assert 'bpy.ops.render.render' not in s+t
exec(compile(s+t,'<atelier-short-pilot-v2-static-only>','exec'),{'__name__':'__main__','__file__':'/tmp/atelier-facility-xfx6-cg-source-v1/render.py'})
