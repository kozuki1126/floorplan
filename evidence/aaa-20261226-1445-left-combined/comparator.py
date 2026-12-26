"""Offline predeclared comparison; retains full raw output and AX/metrics."""
import argparse,json,hashlib,math
from PIL import Image,ImageChops
from pathlib import Path
P=argparse.ArgumentParser();P.add_argument('root',type=Path);P.add_argument('--partial',action='store_true');a=P.parse_args();sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
r={'scope':'left-only local summary/accessibility/zone-space and six raw exports; no plan pixel exact cross-session or timing claim','widths':{},'missing':[]}
for width in (1440,1281,1280,768,481,480,390,320):
 ds=[a.root/f'{p}-{width}'for p in ('A0','B','A1')]
 if not all((d/'receipt.json').exists()for d in ds):r['missing'].append(width);continue
 qs=[json.loads((d/'receipt.json').read_text())for d in ds];c={'terminals':all(x['pass']and x['sourcePinPreserved']and not x['errors']for x in qs),'scope':all(x['lane']==p and x['width']==width and x['clock']==qs[0]['clock'] and x['cases']==qs[0]['cases'] and x['longControl']==qs[0]['longControl']for x,p in zip(qs,('A0','B','A1')))}
 info={};raw={}
 for sid in qs[0]['cases']:
  c[sid+'-combined-export-structural-exact']=qs[0]['exportSmoke'][sid]==qs[1]['exportSmoke'][sid]==qs[2]['exportSmoke'][sid]
  m=[x['metrics'][sid]['initial']for x in qs];p0,p1,p2=m;reduction=p0['totalHeight']-p1['totalHeight'];target=24 if p0['totalHeight']>=156 else 12
  compact=width<=480 or width>=1281
  c[sid+'-scope-mode-exact']=all(q['compactEnabled']==compact for q in qs)
  c[sid+'-height-enabled-or-intermediate-old-exact']=reduction>=target-.25 if compact else abs(reduction)<=.25
  c[sid+'-baseline-repeat-height']=abs(p2['totalHeight']-p0['totalHeight'])<=.25
  for k in ('building','facade','operations'):
   v=[x['cards'][k]for x in m]
   c[sid+'-'+k+'-exact-AX']=v[0]['AXTop']==v[1]['AXTop']==v[2]['AXTop'] and all(x['AXRole']=='DisclosureTriangle' and x['AXExpanded'] is False for x in v)
   c[sid+'-'+k+'-exact-visible-value']=v[0]['text']==v[1]['text']==v[2]['text']
   c[sid+'-'+k+'-font-not-reduced']=v[1]['font']>=v[0]['font'] and v[1]['font']>=v[2]['font']
   if not compact:
    c[sid+'-'+k+'-old-heading-font-layout-exact']=all(v[0][f]==v[1][f]==v[2][f]for f in ('visibleHead','font','whiteSpace','overflow','textOverflow','text','title'))
    def relative(x):
     a=x['summary'];return [a[2],a[3],x['detail'][3],*[i for f in ('head','value')for i in [x[f][0]-a[0],x[f][1]-a[1],x[f][2],x[f][3]]]]
    ref=relative(v[0]);c[sid+'-'+k+'-local-old-geometry-exact']=all(all(abs(a-b)<=.25 for a,b in zip(ref,relative(x)))for x in v[1:])
    # Strengthened predeclared actual card ROI: baseline block footprint, no
    # pixel mask/erosion/color tolerance; A1 stability is mandatory.
    xx,yy,ww,hh=v[0]['summary'];box=(math.floor(xx),math.floor(yy),math.ceil(xx+ww),math.ceil(yy+hh))
    cropped=[Image.open(d/f'{sid}-all-closed.png').convert('RGB').crop(box) for d in ds]
    pixexact=all(ImageChops.difference(cropped[0],z).getbbox() is None for z in cropped[1:])
    c[sid+'-'+k+'-local-old-full-card-pixel-exact']=pixexact

   c[sid+'-'+k+'-min44']=v[1]['summary'][3]>=44
  z0,z1,z2=[x['zone'] for x in m]
  c[sid+'-other-controls-zone-identity']=z0['otherRoles']==z1['otherRoles']==z2['otherRoles'] and z0['legend']==z1['legend']==z2['legend'] and [x['id']for x in z0['zoneRows']]==[x['id']for x in z1['zoneRows']]==[x['id']for x in z2['zoneRows']]
  # Space is either reclaimed by desktop bounded zone list, reduced drawer
  # scroll extent, or both. Record magnitude independently, not a forced fit.
  list_gain=z1['list'][0]-z0['list'][0];panel_gain=z1['zonePanel'][0]-z0['zonePanel'][0];scroll_reduced=z0['sidebar'][1]-z1['sidebar'][1]
  # When every baseline row already fits, list clientHeight may be content-height;
  # actual allocated parent panel gain still represents available room. No
  # assertion of additional rendered rows; verify non-regression of complete rows.
  if compact:
   c[sid+'-zone-space-reclaimed']=max(list_gain,panel_gain,scroll_reduced)>=max(0,reduction-4)
   c[sid+'-complete-zone-rows-not-reduced']=z1['completeRows']>=z0['completeRows']
  else:
   c[sid+'-zone-device-old-layout-exact']=all(z0[k]==z1[k]==z2[k]for k in ('sidebar','zonePanel','list','completeRows','zoneRows'))
  c[sid+'-candidate-space-strict']=not qs[1].get('baselineSpaceDiagnostic') and all(qs[1]['checks'].get(sid+':'+k+'-native-Space-close') for k in ('building-opened','facade-opened','operations-opened','readonly-operations','edited-operations'))
  c[sid+'-undo-public-route-exact']=all(q['undoRoute'][sid]['restoredExact']and q['undoRoute'][sid]['headerControlEnabledBefore']for q in qs)and len({q['undoRoute'][sid]['route']for q in qs})==1
  info[sid]={'actualUndoRoutes':[q['undoRoute'][sid]for q in qs],'baselineSpaceDiagnostic':[qs[0].get('baselineSpaceDiagnostic',{}).get(sid),qs[2].get('baselineSpaceDiagnostic',{}).get(sid)],'summaryHeight':[x['totalHeight']for x in m],'reduction':reduction,'threshold':target,'compactEnabled':compact,'listHeight':[z0['list'][0],z1['list'][0],z2['list'][0]],'zonePanelHeight':[z0['zonePanel'][0],z1['zonePanel'][0],z2['zonePanel'][0]],'drawerScrollHeight':[z0['sidebar'][1],z1['sidebar'][1],z2['sidebar'][1]],'completeZoneRows':[z0['completeRows'],z1['completeRows'],z2['completeRows']],'AX':[ {k:v['AXTop']for k,v in x['cards'].items()}for x in m]}
  for phase in ('before','after'):
   for ext in ('json','svg','dxf','fixtures.csv','zones.csv','specifications.csv'):
    f=f'{sid}-{phase}.{ext}';raw[f]=[sha(d/f)for d in ds];c[f+'-cross-raw']=len(set(raw[f]))==1 and all(x['downloads'][f]['sha256']==i for x,i in zip(qs,raw[f]))
 r['widths'][str(width)]={'checks':c,'pass':all(c.values()),'metrics':info,'rawSHA256':raw,'counts':[len(x['checks'])for x in qs],'receiptSHA256':[sha(d/'receipt.json')for d in ds]}
r['pass']=bool(r['widths'])and all(x['pass']for x in r['widths'].values())and (a.partial or not r['missing']);print(json.dumps(r,ensure_ascii=False,indent=2));raise SystemExit(0 if r['pass']else 1)
