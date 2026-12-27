"""Independent, read-only audit of the two explicitly declared concept fixtures.
Requires PyMuPDF and ezdxf; no browser, application state, printer or JIS assertion.
Usage: python audit.py RAW_DIR > receipt.json (exit 1 on any gate failure).
"""
import hashlib, json, math, sys
from pathlib import Path
import fitz, ezdxf

raw=Path(sys.argv[1]); checks=[]; reports=[]
mm=25.4/72
def check(name, actual, expected, tol=None):
    ok=(actual==expected) if tol is None else abs(actual-expected)<=tol
    checks.append({'check':name,'actual':actual,'expected':expected,'tolerance':tol,'pass':ok})
def sha(p): return hashlib.sha256(p.read_bytes()).hexdigest()
def rgb(p,c): return p.get('color') is not None and max(abs(a-b/255) for a,b in zip(p['color'],c))<1e-6
def xdata(e): return dict(t[1].split('=',1) for t in e.get_xdata('FLOORPLAN_TE') if t[0]==1000 and '=' in t[1])
for scale,width in [(20,4000),(50,8000)]:
    k=f'1:{scale}/'; files={x:raw/f's{scale}.{x}' for x in ['source.json','pdf','dxf']}; hashes={x:sha(p) for x,p in files.items()}
    inp=json.loads(files['source.json'].read_text()); l=inp['layouts'][0]; opening=next(e for e in l['elements'] if e['id']=='opening'); r=opening['rect']
    check(k+'fixture-source exact declared stations',[r['startStationMm'],r['endStationMm'],r['bottomFlMm'],r['topFlMm']],[2000.1,3600.1,0,2100])
    check(k+'source FL0 building',inp['levels'][0]['elevation']*1000,1234.5)
    pdf=fitz.open(files['pdf']); check(k+'page count',len(pdf),1); p=pdf[0]; check(k+'page rotation',p.rotation,0)
    for boxname in ['mediabox','cropbox']:
        box=getattr(p,boxname);check(k+boxname+' width mm',box.width*mm,420,.001);check(k+boxname+' height mm',box.height*mm,297,.001)
    check(k+'image count',len(p.get_images(full=True)),0)
    tx=p.get_text();check(k+'actual Japanese/scale text',all(t in tx for t in ['テナント正面展開図（概念）',f'1:{scale}','印刷確認（図上50 mm）',f'実寸 {scale*50} mm','施工/承認未確認','1234.5 mm','S2000.1','S3600.1']),True)
    ds=p.get_drawings()
    # Fixed role RGB; actual path operators only. Exclude footer legend by
    # explicit elevation plot band (paper Y<169.01), not measured width.
    entrance=[d for d in ds if rgb(d,(64,108,83)) and len(d['items'])==1 and d['items'][0][0]=='re' and d['items'][0][1].y1*mm<169.01]
    check(k+'unique entrance rectangle',len(entrance),1)
    if len(entrance)!=1: continue
    rect=entrance[0]['items'][0][1];check(k+'entrance stroke mm',entrance[0]['width']*mm,.25,.001)
    ox=(420-width/scale)/2; oy=169; expected=[width-3600.1,2100,width-2000.1,0]
    measured=[(rect.x0*mm-ox)*scale,(oy-rect.y0*mm)*scale,(rect.x1*mm-ox)*scale,(oy-rect.y1*mm)*scale]
    for i,(a,b) in enumerate(zip(measured,expected)): check(k+f'entrance model corner {i}',a,b,.01)
    check(k+'actual model width',rect.width*mm*scale,1600,.01);check(k+'actual model height',rect.height*mm*scale,2100,.01)
    witness=[]
    for d in ds:
        if not rgb(d,(52,70,76)) or len(d['items'])!=1 or d['items'][0][0]!='l': continue
        _,a,b=d['items'][0]
        if abs(a.y*mm-289)<.001 and abs(b.y*mm-289)<.001: witness.append((a,b,d['width']))
    check(k+'unique 50mm print witness',len(witness),1)
    if len(witness)==1:
        a,b,sw=witness[0];check(k+'witness endpoint left mm',a.x*mm,345,.001);check(k+'witness endpoint right mm',b.x*mm,395,.001);check(k+'witness length mm',(b.x-a.x)*mm,50,.001);check(k+'witness stroke mm',sw*mm,.2,.001)
    dxf=ezdxf.readfile(files['dxf']);check(k+'R12',dxf.dxfversion,'AC1009');check(k+'CAD parser errors',len(dxf.audit().errors),0)
    lines=[]; unknown=[]
    for e in dxf.modelspace():
        data=xdata(e)
        if data.get('COMPONENT_ID')=='unknown':unknown.append(e.dxftype())
        if data.get('ROLE')=='COMPONENT' and data.get('COMPONENT_ID')=='opening':
            check(k+'DXF line role',e.dxftype(),'LINE'); check(k+'unit XDATA',data.get('UNIT'),'M')
            check(k+'station XDATA',[data.get('STATION_START_MM'),data.get('STATION_END_MM'),data.get('FL_BOTTOM_MM'),data.get('FL_TOP_MM')],['2000.1','3600.1','0','2100'])
            check(k+'FL0 XDATA',data.get('FL0_BUILDING_MM'),'1234.5');check(k+'reversed XDATA',data.get('VIEW_REVERSED'),'true')
            lines.extend([e.dxf.start,e.dxf.end])
    check(k+'unknown exclusively text',unknown,['TEXT']);check(k+'4 CAD entrance edges',len(lines),8)
    if len(lines)==8:
        cad=[min(v.x for v in lines)*1000,max(v.y for v in lines)*1000,max(v.x for v in lines)*1000,min(v.y for v in lines)*1000]
        for i,(a,b,c) in enumerate(zip(cad,expected,measured)):
            check(k+f'DXF model corner {i}',a,b,1e-6);check(k+f'PDF/DXF agreement corner {i}',c,a,.01)
    check(k+'input and exports unchanged',{x:sha(p) for x,p in files.items()},hashes)
    reports.append({'scale':scale,'input_output_sha256':hashes,'opening_paper_mm':[rect.width*mm,rect.height*mm],'pdf_source_corner_model_mm':measured})
print(json.dumps({'scope':'two synthetic conceptual elevation fixtures; digital page coordinates only, no print/installation/JIS certification','fitz':fitz.VersionBind,'ezdxf':ezdxf.__version__,'cases':reports,'checks':checks,'pass':all(c['pass'] for c in checks),'total':len(checks)},ensure_ascii=False,indent=2))
sys.exit(0 if all(c['pass'] for c in checks) else 1)
