#!/usr/bin/env python3
"""Independent W5 stable package receipt + blocked job fingerprint. Stdlib only.
No extraction, renderer, subprocess, audio, network or design writes."""
import argparse
import hashlib
import io
import json
import math
import os
from pathlib import Path
import re
import stat
import struct
import zipfile

GLB_MAX=64*1024*1024
SIDECAR_MAX=512*1024
MANIFEST_MAX=256*1024
README_MAX=32*1024
ARCHIVE_MAX=GLB_MAX+SIDECAR_MAX+512*1024
STABLE='stable-image-order-v1'
SOURCE_PROFILE='native-v4-scene-no-view-time-sha256-v1'
NAMES=['manifest.json','scene.cg.glb','walkthrough.floorplan-walkthrough.json','README.txt']
CAPS=[MANIFEST_MAX,GLB_MAX,SIDECAR_MAX,README_MAX]
LIMITS={'render':'not-assessed','collision':'not-assessed','doorState':'not-assessed','geometryQuality':'not-assessed','audio':'none','video':'none','binaryHashScope':'whole-GLB-and-JSON/BIN-chunks-including-materials'}
AXES={'profile':'floorplan-plan-mm-local-fl-to-gltf-y-up-m-v1','gltfAxis':'X=planXmm/1000-frontageM/2;Y=levelElevationM+FLmm/1000;Z=planYmm/1000-depthM/2','yaw':'0=-Z;positive=+X','pitch':'positive=+Y'}
EXTENSIONS={'KHR_texture_transform','EXT_materials_bump','KHR_materials_specular','KHR_materials_clearcoat','KHR_materials_transmission','KHR_materials_volume','KHR_materials_anisotropy','KHR_materials_emissive_strength'}
README=('floorplan 動画制作パック（参考）\n\nscene.cg.glb: CG用3Dモデル（m、glTF Y-up）\nwalkthrough.floorplan-walkthrough.json: 別動画計画（mm、秒、階ローカルFL）\nmanifest.json: 原本・ファイルSHA256、天井方針、座標変換\n\n動画・音声は未生成。描画品質、衝突、扉状態、施工は未検証です。BINハッシュは形状・画像等を含む実バイトであり、形状のみの同一性証明ではありません。原本の照合は同じfloorplan設計データを使用してください。\n画像の格納順のみ安定化（stable-image-order-v1）。画質・形状の追加補正はありません。\n').encode()
class Hold(ValueError):
    """Stable reason code; never includes untrusted content."""
def need(condition,code):
    if not condition: raise Hold(code)
def sha(b):return hashlib.sha256(b).hexdigest()
def canonical(x):return json.dumps(x,sort_keys=True,separators=(',',':'),ensure_ascii=False,allow_nan=False).encode()
def shape(v,fields):return type(v) is dict and set(v)==set(fields.split())
def integer(v,lo=0,hi=2**53-1):return type(v) is int and lo<=v<=hi
def number(v,lo=-1e9,hi=1e9):return type(v) in (int,float) and lo<=v<=hi and math.isfinite(v)
def grid(v,m,lo,hi):return number(v,lo,hi) and abs(v*m-round(v*m))<=1e-6
def id_ok(v):return type(v) is str and re.fullmatch(r'[A-Za-z0-9_.:-]{1,128}',v) is not None
def label(v):return type(v) is str and 0<len(v)<=160 and v==v.strip() and not re.search(r'[\x00-\x1f\x7f]',v)
def sha_ok(v):return type(v) is str and re.fullmatch('[0-9a-f]{64}',v) is not None
def ids(v):return type(v) is list and all(id_ok(x) for x in v) and len(v)==len(set(v))
def idx(v,rows):return integer(v,0,len(rows)-1)
def strict_json(raw,issue):
    def pairs(rows):
        d={}
        for k,v in rows:
            need(k not in d,issue);d[k]=v
        return d
    def constant(_):raise Hold(issue)
    try:return json.loads(raw.decode('utf-8'),object_pairs_hook=pairs,parse_constant=constant)
    except (UnicodeError,ValueError,RecursionError) as e:raise Hold(issue) from e
def bounded_read(path,max_bytes):
    # O_NOFOLLOW where available; still reject links on platforms without it.
    need(not path.is_symlink(),'input-not-regular')
    fd=os.open(path,os.O_RDONLY|getattr(os,'O_NOFOLLOW',0))
    try:
        s=os.fstat(fd);need(stat.S_ISREG(s.st_mode),'input-not-regular')
        need(0<s.st_size<=max_bytes,'input-size')
        with os.fdopen(fd,'rb',closefd=False) as f:data=f.read(max_bytes+1)
        need(len(data)==s.st_size and len(data)<=max_bytes,'input-size')
        return data
    finally:os.close(fd)
def zip_members(blob):
    need(22<=len(blob)<=ARCHIVE_MAX,'zip-size')
    # Exact classic EOCD: no appended bytes, archive comment, multidisk or ZIP64.
    end=len(blob)-22
    sig,disk,cdisk,n1,n2,csize,coff,comment=struct.unpack_from('<I4H2IH',blob,end)
    need((sig,disk,cdisk,n1,n2,comment)==(0x06054b50,0,0,4,4,0) and coff+csize==end,'zip-eocd')
    try:
        with zipfile.ZipFile(io.BytesIO(blob)) as z:
            infos=z.infolist();need([i.filename for i in infos]==NAMES and not z.comment,'zip-paths')
            offset=0;central=coff;result={}
            for i,name,cap in zip(infos,NAMES,CAPS):
                need(i.create_system==3 and stat.S_IFMT(i.external_attr>>16)==stat.S_IFREG and stat.S_IMODE(i.external_attr>>16)==0o644,'zip-file-mode')
                need(i.compress_type==zipfile.ZIP_STORED and i.flag_bits==0 and not i.extra and not i.comment and i.date_time==(1980,1,1,0,0,0),'zip-profile')
                need(0<i.file_size<=cap and i.compress_size==i.file_size and i.header_offset==offset and offset+30<=coff,'zip-size')
                sig,ver,flags,method,tm,dt,crc,cs,us,nl,xl=struct.unpack_from('<I5H3I2H',blob,offset)
                need((sig,flags,method,tm,dt,crc,cs,us,xl)==(0x04034b50,0,0,0,33,i.CRC,i.file_size,i.file_size,0) and ver<=20,'zip-local-header')
                encoded=name.encode('ascii');start=offset+30+nl
                need(nl==len(encoded) and blob[offset+30:start]==encoded and start+us<=coff,'zip-local-path')
                need(central+46<=end,'zip-central-header')
                fields=struct.unpack_from('<I6H3I5H2I',blob,central)
                csig,created,needed,cflags,cmethod,ct,cd,ccrc,ccs,cus,cnl,cxl,ccl,cdisk,internal,external,local=fields
                need((csig,cflags,cmethod,ct,cd,ccrc,ccs,cus,cxl,ccl,cdisk,external,local)==(0x02014b50,0,0,0,33,i.CRC,us,us,0,0,0,i.external_attr,offset) and needed<=20 and created>>8==3,'zip-central-header')
                need(cnl==nl and blob[central+46:central+46+cnl]==encoded,'zip-central-path')
                data=z.read(i);need(len(data)==us and data==blob[start:start+us],'zip-member')
                result[name]=data;offset=start+us;central+=46+cnl
            need(offset==coff and central==end,'zip-layout')
            return result
    except (zipfile.BadZipFile,RuntimeError,struct.error) as e:raise Hold('zip-invalid') from e
def source(v,expected_sha,expected_project):
    need(shape(v,'projectId documentVersion profile sha256') and id_ok(v['projectId']) and v['projectId']==expected_project and type(v['documentVersion']) is int and v['documentVersion']==4 and v['profile']==SOURCE_PROFILE and v['sha256']==expected_sha,'source-mismatch')
def artifact(v,path,data,chunk_fields=False):
    need(shape(v,'path bytes sha256'+(' jsonChunkSha256 binChunkSha256' if chunk_fields else '')) and v['path']==path and integer(v['bytes'],1) and v['bytes']==len(data) and v['sha256']==sha(data),'artifact-hash')
def track(v,duration,fields,ranges):
    need(shape(v,'interpolation keys') and v['interpolation'] in ('linear','smoothstep') and type(v['keys']) is list and 2<=len(v['keys'])<=128,'track-shape')
    last=-1;by_time={}
    for k in v['keys']:
        need(shape(k,'timeSeconds '+' '.join(fields)) and grid(k['timeSeconds'],1000,0,duration),'track-key')
        t=round(k['timeSeconds']*1000);need(t>last,'track-order');last=t
        for f,(lo,hi) in zip(fields,ranges):need(grid(k[f],10,lo,hi),'track-value')
        by_time[t]=k
    need(0 in by_time and last==round(duration*1000),'track-endpoints')
    return by_time
def plan_schedule(plan,manifest,levels,expected_sha,expected_project):
    need(shape(plan,'app version id title coordinateUnit timeUnit axis source aspect frameRate shots') and plan['app']=='floorplan-walkthrough-plan' and type(plan['version']) is int and plan['version']==1 and id_ok(plan['id']) and label(plan['title']) and (plan['coordinateUnit'],plan['timeUnit'],plan['axis'])==('mm','seconds','plan-x-right-y-down-local-fl'),'plan-profile')
    source(plan['source'],expected_sha,expected_project)
    aspect=plan['aspect'];fps=plan['frameRate'];shots=plan['shots']
    need(shape(aspect,'width height') and all(integer(aspect[k],1,64) for k in aspect) and .5<=aspect['width']/aspect['height']<=3 and integer(fps,1,60) and type(shots) is list and 1<=len(shots)<=32,'plan-limits')
    seen={plan['id']};previous=None;tick_total=0;keys_total=0;schedule=[]
    for shot in shots:
        need(shape(shot,'id title levelId domain durationSeconds transition eyeHeightMm lens position aim') and id_ok(shot['id']) and shot['id'] not in seen and label(shot['title']) and shot['levelId'] in levels and shot['domain'] in ('exterior','interior','common-corridor-reference') and grid(shot['durationSeconds'],1000,.001,600) and grid(shot['eyeHeightMm'],10,200,3000),'shot-profile')
        seen.add(shot['id']);duration=shot['durationSeconds'];ticks=round(duration*1000)
        need(ticks*fps%1000==0 and tick_total+ticks<=600000,'shot-frame-alignment')
        tr=shot['transition']
        if previous is None:need(tr=={'kind':'start'},'shot-transition')
        elif previous!=shot['levelId']:need(tr=={'kind':'hard-cut','reason':'level-change'},'shot-transition')
        else:need(tr=={'kind':'hard-cut','reason':'editorial'} or (shape(tr,'kind reason openingId') and tr['kind']=='hard-cut' and tr['reason']=='closed-door-reference' and id_ok(tr['openingId'])),'shot-transition')
        lens=shot['lens'];need(shape(lens,'focalLengthMm sensorWidthMm nearClipMm') and grid(lens['focalLengthMm'],10,10,100) and grid(lens['sensorWidthMm'],10,10,70) and grid(lens['nearClipMm'],10,1,1000),'shot-lens')
        bounds=(-1000000,1000000);pos=track(shot['position'],duration,['xMm','yMm'],[bounds,bounds]);aim=shot['aim'];keys_total+=len(pos)
        if shape(aim,'kind track') and aim['kind']=='target':
            at=track(aim['track'],duration,['xMm','yMm','flMm'],[bounds,bounds,bounds]);keys_total+=len(at)
            need(all(t not in pos or (k['xMm'],k['yMm'],k['flMm'])!=(pos[t]['xMm'],pos[t]['yMm'],shot['eyeHeightMm']) for t,k in at.items()),'shot-coincident-target')
        elif shape(aim,'kind yaw pitch') and aim['kind']=='yaw-pitch':
            yaw=track(aim['yaw'],duration,['degrees'],[(-360,360)]);pitch=track(aim['pitch'],duration,['degrees'],[(-89,89)]);keys_total+=len(yaw)+len(pitch)
        else:raise Hold('shot-aim')
        need(keys_total<=2048,'plan-limits')
        first=tick_total*fps//1000;count=ticks*fps//1000
        schedule.append({'shotId':shot['id'],'levelId':shot['levelId'],'firstFrame':first,'endFrameExclusive':first+count,'localTimeNumeratorRange':[0,count],'localTimeDenominator':fps,'transition':tr})
        tick_total+=ticks;previous=shot['levelId']
    summary={'id':plan['id'],'durationSeconds':tick_total/1000,'frameRate':fps,'aspect':aspect,'shotIds':[s['id'] for s in shots]}
    need(shape(manifest,'id durationSeconds frameRate aspect shotIds') and number(manifest['durationSeconds'],.001,600) and integer(manifest['frameRate'],1,60) and shape(manifest['aspect'],'width height') and all(integer(manifest['aspect'][k],1,64) for k in manifest['aspect']) and manifest==summary,'plan-summary')
    return schedule,tick_total*fps//1000
def glb_structure(raw,metadata,levels,scene_file):
    need(28<=len(raw)<=GLB_MAX,'glb-size')
    magic,version,total,n,kind=struct.unpack_from('<5I',raw)
    need((magic,version,total,kind)==(0x46546c67,2,len(raw),0x4e4f534a) and n>0 and n%4==0 and 28+n<=len(raw),'glb-header')
    m,bkind=struct.unpack_from('<2I',raw,20+n);need(bkind==0x004e4942 and m>0 and m%4==0 and 28+n+m==len(raw),'glb-chunks')
    jraw=raw[20:20+n];bb=memoryview(raw)[28+n:]
    need(scene_file['jsonChunkSha256']==sha(jraw) and scene_file['binChunkSha256']==sha(bb),'glb-chunk-hash')
    trimmed=jraw.rstrip(b' ');need(len(jraw)-len(trimmed)<=3 and trimmed[:1]==b'{' and trimmed[-1:]==b'}','glb-json-padding')
    j=strict_json(trimmed,'glb-json')
    need(type(j) is dict and type(j.get('asset')) is dict and j['asset'].get('version')=='2.0','glb-asset')
    need(set(j)<=set('asset scenes scene nodes bufferViews buffers accessors materials textures images samplers meshes extensionsUsed extensionsRequired extensions extras'.split()),'glb-unsupported-root')
    for k in ('extensionsUsed','extensionsRequired'):
        v=j.get(k,[]);need(type(v) is list and all(type(x) is str and x in EXTENSIONS for x in v),'glb-extension')
    nodes=j.get('nodes');scenes=j.get('scenes');views=j.get('bufferViews');buffers=j.get('buffers');accessors=j.get('accessors');meshes=j.get('meshes')
    need(all(type(x) is list and x for x in (nodes,scenes,views,buffers,accessors,meshes)) and len(buffers)==1 and shape(buffers[0],'byteLength') and integer(buffers[0]['byteLength'],1,m) and m-buffers[0]['byteLength']<=3 and all(x==0 for x in bb[buffers[0]['byteLength']:]),'glb-buffer')
    offset=0
    for v in views:
        need(type(v) is dict and v.get('buffer')==0 and type(v.get('buffer')) is int and integer(v.get('byteOffset',0)) and v.get('byteOffset',0)==offset and integer(v.get('byteLength'),1) and v['byteLength']%4==0 and offset+v['byteLength']<=buffers[0]['byteLength'],'glb-view')
        offset+=v['byteLength']
    need(offset==buffers[0]['byteLength'],'glb-view-coverage')
    images=j.get('images',[]);need(type(images) is list,'glb-image')
    order=[];owned=set()
    for image in images:
        need(type(image) is dict and 'uri' not in image and idx(image.get('bufferView'),views) and image.get('mimeType') in ('image/png','image/jpeg'),'glb-image')
        i=image['bufferView'];v=views[i];need(shape(v,'buffer byteLength byteOffset'),'glb-image-view')
        start=v['byteOffset'];head=bytes(bb[start:start+8])
        need(head==b'\x89PNG\r\n\x1a\n' if image['mimeType']=='image/png' else head[:3]==b'\xff\xd8\xff','glb-image-signature')
        if i not in owned:owned.add(i);order.append(i)
    need(order==list(range(len(views)-len(order),len(views))),'glb-noncanonical-image-order')
    image_ids={id(x) for x in images}
    def scan(x,depth=0):
        need(depth<=64,'glb-depth')
        if type(x) is list:
            for child in x:scan(child,depth+1)
        elif type(x) is dict:
            for k,child in x.items():
                need(k!='uri','glb-external-uri')
                if k=='extensions':need(type(child) is dict and set(child)<=EXTENSIONS,'glb-extension')
                if k=='bufferView':need(idx(child,views) and (child not in owned or id(x) in image_ids),'glb-shared-image-view')
                if k=='bufferViews':need(x is j,'glb-view-reference')
                scan(child,depth+1)
        elif type(x) is float:need(math.isfinite(x),'glb-nonfinite')
    scan(j)
    sizes={5120:1,5121:1,5122:2,5123:2,5125:4,5126:4};components={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}
    for ac in accessors:
        need(type(ac) is dict and 'sparse' not in ac and idx(ac.get('bufferView'),views) and ac['bufferView'] not in owned and ac.get('type') in components and ac.get('componentType') in sizes and integer(ac.get('componentType')) and integer(ac.get('count'),1) and integer(ac.get('byteOffset',0)),'glb-accessor')
        view=views[ac['bufferView']];size=sizes[ac['componentType']];element=size*components[ac['type']];stride=view.get('byteStride',element);off=ac.get('byteOffset',0)
        need(integer(stride,element,252) and stride%size==0 and off%size==0 and off+(ac['count']-1)*stride+element<=view['byteLength'],'glb-accessor-range')
    scene_i=j.get('scene',0);need(idx(scene_i,scenes) and len(scenes)==1 and type(scenes[scene_i]) is dict and type(scenes[scene_i].get('nodes')) is list and len(scenes[scene_i]['nodes'])==1 and idx(scenes[scene_i]['nodes'][0],nodes),'glb-scene')
    root_i=scenes[scene_i]['nodes'][0];root=nodes[root_i]
    def identity(node,y):
        def exact_vector(value,expected):return type(value) is list and len(value)==len(expected) and all(number(v) for v in value) and value==expected
        return 'matrix' not in node and exact_vector(node.get('translation',[0,0,0]),[0,y,0]) and exact_vector(node.get('rotation',[0,0,0,1]),[0,0,0,1]) and exact_vector(node.get('scale',[1,1,1]),[1,1,1])
    need(type(root) is dict and root.get('name')=='Floorplan_DetailedExportModel' and identity(root,0) and type(root.get('extras')) is dict,'glb-root')
    ex=root['extras'];cg=ex.get('cgExport')
    need(ex.get('units')=='meters' and ex.get('exportQuality')=='detailed' and ex.get('viewportIndependent') is True and label(ex.get('projectName')) and label(ex.get('storeType')) and integer(ex.get('importedFixtureCount')) and ex['importedFixtureCount']==metadata['importedFixtureCount'] and type(cg) is dict and canonical(cg)==canonical({k:v for k,v in metadata.items() if k!='importedFixtureCount'}),'glb-cg-metadata')
    need(sum(type(x) is dict and type(x.get('extras')) is dict and 'cgExport' in x['extras'] for x in nodes)==1,'glb-cg-duplicate')
    children=root.get('children',[]);need(type(children) is list,'glb-levels');seen_levels=set()
    for i in children:
        need(idx(i,nodes) and type(nodes[i]) is dict,'glb-child')
        node=nodes[i];extra=node.get('extras',{})
        if str(node.get('name','')).startswith('Level_Model_'):
            need(shape(extra,'levelId levelElevation') and extra['levelId'] in levels and extra['levelId'] not in seen_levels and number(extra['levelElevation']) and extra['levelElevation']==levels[extra['levelId']] and identity(node,extra['levelElevation']),'glb-level-transform')
            seen_levels.add(extra['levelId'])
        elif type(extra) is dict and 'levelId' in extra:
            need(extra['levelId'] in levels and extra.get('levelElevation',levels[extra['levelId']])==levels[extra['levelId']],'glb-level-reference')
    need(seen_levels==set(levels),'glb-level-roster')
    mats=j.get('materials',[]);textures=j.get('textures',[]);samplers=j.get('samplers',[])
    need(all(type(v) is list for v in (mats,textures,samplers)),'glb-material')
    for tex in textures:need(type(tex) is dict and idx(tex.get('source'),images) and ('sampler' not in tex or idx(tex['sampler'],samplers)),'glb-texture')
    for mesh in meshes:
        need(type(mesh) is dict and type(mesh.get('primitives')) is list and mesh['primitives'],'glb-mesh')
        for prim in mesh['primitives']:
            need(type(prim) is dict and integer(prim.get('mode',4),4,4) and type(prim.get('attributes')) is dict and idx(prim['attributes'].get('POSITION'),accessors) and all(idx(i,accessors) for i in prim['attributes'].values()),'glb-primitive')
            pos=accessors[prim['attributes']['POSITION']];need(pos['type']=='VEC3' and pos['componentType']==5126,'glb-position')
            if 'indices' in prim:
                need(idx(prim['indices'],accessors),'glb-indices');ac=accessors[prim['indices']];need(ac['type']=='SCALAR' and ac['componentType'] in (5121,5123,5125),'glb-indices')
            if 'material' in prim:need(idx(prim['material'],mats),'glb-material-index')
    seen=set();stack=[root_i];geometry=False
    while stack:
        i=stack.pop();need(i not in seen and idx(i,nodes) and type(nodes[i]) is dict,'glb-tree');seen.add(i);node=nodes[i]
        if 'mesh' in node:need(idx(node['mesh'],meshes),'glb-node-mesh');geometry=True
        children=node.get('children',[]);need(type(children) is list and all(idx(c,nodes) for c in children),'glb-tree');stack.extend(children)
    need(geometry and len(seen)==len(nodes),'glb-tree')
    return {'nodes':len(nodes),'meshes':len(meshes),'accessors':len(accessors),'logicalImages':len(images),'imageViews':len(order),'importedFixtureCount':ex['importedFixtureCount']}
def preflight(archive,direct,expected_sha,expected_project,settings):
    need(sha_ok(expected_sha) and id_ok(expected_project),'external-source-required')
    files=zip_members(archive)
    # Original 320 genuine mismatch remains a raw HOLD even though legacy v1 itself is unsupported.
    raw=files[NAMES[1]];need(raw==direct,'raw-direct-mismatch')
    manifest=strict_json(files[NAMES[0]],'manifest-json')
    need(shape(manifest,'app version scope provenance source cg coordinates plan files limitations') and manifest['app']=='floorplan-walkthrough-production-package' and type(manifest['version']) is int and manifest['version']==2 and manifest['scope']=='editorial-production-input-only' and manifest['provenance']=='same-live-native-document-cg-request-v1' and manifest['limitations']==LIMITS,'manifest-profile')
    source(manifest['source'],expected_sha,expected_project)
    cg=manifest['cg'];need(shape(cg,'version binarySerializationPolicy ceilingPolicy registeredCeilingIds includedCeilingIds removedPlanningRows importedFixtureCount') and type(cg['version']) is int and cg['version']==1 and cg['binarySerializationPolicy']==STABLE and cg['ceilingPolicy'] in ('include-registered','omit-cutaway') and ids(cg['registeredCeilingIds']) and ids(cg['includedCeilingIds']) and cg['includedCeilingIds']==(cg['registeredCeilingIds'] if cg['ceilingPolicy']=='include-registered' else []) and integer(cg['importedFixtureCount']) and type(cg['removedPlanningRows']) is list,'cg-policy')
    removed=set()
    for row in cg['removedPlanningRows']:
        need(shape(row,'zoneId role') and id_ok(row['zoneId']) and row['role'] in ('tint','kind-surface') and (row['zoneId'],row['role']) not in removed,'cg-planning-row');removed.add((row['zoneId'],row['role']))
    need(all((z,'tint') in removed for z,_ in removed),'cg-planning-row')
    coordinates=manifest['coordinates'];need(shape(coordinates,'profile frontageM depthM levels gltfAxis yaw pitch') and all(coordinates[k]==v for k,v in AXES.items()) and number(coordinates['frontageM'],.001,1000) and number(coordinates['depthM'],.001,1000) and type(coordinates['levels']) is list and coordinates['levels'],'coordinates')
    levels={}
    for level in coordinates['levels']:
        need(shape(level,'id elevationM') and id_ok(level['id']) and level['id'] not in levels and number(level['elevationM']),'coordinates-level');levels[level['id']]=level['elevationM']
    f=manifest['files'];need(shape(f,'scene sidecar readme'),'artifact-profile')
    artifact(f['scene'],NAMES[1],raw,True);artifact(f['sidecar'],NAMES[2],files[NAMES[2]]);artifact(f['readme'],NAMES[3],files[NAMES[3]])
    need(files[NAMES[3]]==README,'readme-profile')
    plan=strict_json(files[NAMES[2]],'sidecar-json')
    schedule,frames=plan_schedule(plan,manifest['plan'],levels,expected_sha,expected_project)
    need(plan['source']==manifest['source'],'source-mismatch')
    structural=glb_structure(raw,cg,levels,f['scene'])
    need(shape(settings,'width height samples profile') and settings['profile']=='planned-blender-cycles-v1-not-admitted' and integer(settings['width'],320,3840) and integer(settings['height'],180,2160) and integer(settings['samples'],1,4096) and settings['width']*plan['aspect']['height']==settings['height']*plan['aspect']['width'],'settings')
    identity={'schema':'floorplan-blocked-render-job-fingerprint-v1','source':manifest['source'],'archiveSha256':sha(archive),'manifestSha256':sha(files[NAMES[0]]),'sceneSha256':sha(raw),'sidecarSha256':sha(files[NAMES[2]]),'readmeSha256':sha(files[NAMES[3]]),'coordinates':coordinates,'cg':cg,'settings':settings,'frameRate':plan['frameRate'],'frameCount':frames,'frameRange':[0,frames],'frameRangeSemantics':'zero-based half-open; local shot time=localFrame/frameRate; hard cuts; no camera interpolation across shots','shots':schedule,'rendererAdmission':False,'audio':'none','video':'none'}
    return {'terminal':'PREFLIGHT_PASS_RENDER_BLOCKED','rendererAdmission':False,'scope':'offline receipt and job fingerprint only; hashes are not authenticated live request evidence','jobFingerprintSha256':sha(canonical(identity)),'job':identity,'structuralCounts':structural,'remainingGates':['live producer lineage/authorization not independently authenticated','source native geometry/door references/eye-height not revalidated without native document','collision','door-state','geometry-quality','render-quality','renderer execution admission']}
def main(argv=None):
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--package',type=Path,required=True);p.add_argument('--direct-stable-glb',type=Path,required=True)
    p.add_argument('--expected-source-sha256',required=True);p.add_argument('--expected-project-id',required=True)
    p.add_argument('--width',type=int,required=True);p.add_argument('--height',type=int,required=True);p.add_argument('--samples',type=int,required=True)
    a=p.parse_args(argv)
    try:
        receipt=preflight(bounded_read(a.package,ARCHIVE_MAX),bounded_read(a.direct_stable_glb,GLB_MAX),a.expected_source_sha256,a.expected_project_id,{'width':a.width,'height':a.height,'samples':a.samples,'profile':'planned-blender-cycles-v1-not-admitted'})
        print(json.dumps(receipt,ensure_ascii=False,indent=2,allow_nan=False));return 0
    except Hold as e:issue=str(e)
    except (OSError,ValueError,TypeError,KeyError,IndexError,OverflowError,RecursionError,struct.error):issue='malformed-or-unreadable-input'
    print(json.dumps({'terminal':'HOLD','issue':issue,'rendererAdmission':False,'audio':'none','video':'none'}));return 1
if __name__=='__main__':raise SystemExit(main())
