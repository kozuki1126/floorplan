#!/usr/bin/env python3
"""Portable independent synthetic tests; optional frozen original actual 320 HOLD."""
import base64
import copy
import io
import json
import os
from pathlib import Path
import stat
import struct
import unittest
import warnings
import zipfile
import walkthrough_package_preflight_v1 as w

SOURCE='a'*64
PROJECT='synthetic-cafe'
SETTINGS={'width':1280,'height':720,'samples':32,'profile':'planned-blender-cycles-v1-not-admitted'}
PNG=base64.b64decode('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jW6cAAAAASUVORK5CYII=')
def padded(b):return b+b'\0'*((-len(b))%4)
def enc(j,binraw):
    raw=json.dumps(j,separators=(',',':'),ensure_ascii=False).encode();raw+=b' '*((-len(raw))%4)
    return struct.pack('<5I',0x46546c67,2,28+len(raw)+len(binraw),len(raw),0x4e4f534a)+raw+struct.pack('<2I',len(binraw),0x004e4942)+binraw
def fixture():
    source={'projectId':PROJECT,'documentVersion':4,'profile':w.SOURCE_PROFILE,'sha256':SOURCE}
    def track(keys):return {'interpolation':'smoothstep','keys':keys}
    shot={'id':'exterior','title':'Synthetic exterior','levelId':'ground','domain':'exterior','durationSeconds':2,'transition':{'kind':'start'},'eyeHeightMm':1600,'lens':{'focalLengthMm':28,'sensorWidthMm':36,'nearClipMm':50},'position':track([{'timeSeconds':0,'xMm':0,'yMm':1000},{'timeSeconds':2,'xMm':100,'yMm':1000}]),'aim':{'kind':'target','track':track([{'timeSeconds':0,'xMm':0,'yMm':0,'flMm':1500},{'timeSeconds':2,'xMm':100,'yMm':0,'flMm':1500}])}}
    shot2=copy.deepcopy(shot);shot2.update(id='interior',title='Synthetic interior',domain='interior',durationSeconds=2,transition={'kind':'hard-cut','reason':'closed-door-reference','openingId':'door-a'})
    plan={'app':'floorplan-walkthrough-plan','version':1,'id':'example','title':'Synthetic only','coordinateUnit':'mm','timeUnit':'seconds','axis':'plan-x-right-y-down-local-fl','source':source,'aspect':{'width':16,'height':9},'frameRate':24,'shots':[shot,shot2]}
    cg={'version':1,'binarySerializationPolicy':w.STABLE,'ceilingPolicy':'include-registered','registeredCeilingIds':['ceiling-a'],'includedCeilingIds':['ceiling-a'],'removedPlanningRows':[{'zoneId':'zone-a','role':'tint'}],'importedFixtureCount':0}
    image=padded(PNG);binraw=struct.pack('<9f',0,0,0,1,0,0,0,0,1)+image+image
    j={'asset':{'version':'2.0'},'scene':0,'scenes':[{'nodes':[0]}],'nodes':[{'name':'Floorplan_DetailedExportModel','children':[1],'extras':{'units':'meters','exportQuality':'detailed','viewportIndependent':True,'projectName':'Synthetic only','storeType':'cafe','importedFixtureCount':0,'cgExport':{k:v for k,v in cg.items() if k!='importedFixtureCount'}}},{'name':'Level_Model_ground','children':[2],'extras':{'levelId':'ground','levelElevation':0}},{'mesh':0}], 'buffers':[{'byteLength':len(binraw)}],'bufferViews':[{'buffer':0,'byteOffset':0,'byteLength':36,'target':34962},{'buffer':0,'byteOffset':36,'byteLength':len(image)},{'buffer':0,'byteOffset':36+len(image),'byteLength':len(image)}],'accessors':[{'bufferView':0,'componentType':5126,'type':'VEC3','count':3}],'meshes':[{'primitives':[{'attributes':{'POSITION':0},'material':0}]}],'images':[{'mimeType':'image/png','bufferView':1},{'mimeType':'image/png','bufferView':2}],'textures':[{'source':0},{'source':1}],'materials':[{'pbrMetallicRoughness':{'baseColorTexture':{'index':0}}}]}
    manifest={'app':'floorplan-walkthrough-production-package','version':2,'scope':'editorial-production-input-only','provenance':'same-live-native-document-cg-request-v1','source':source,'cg':cg,'coordinates':{**w.AXES,'frontageM':9,'depthM':11.5,'levels':[{'id':'ground','elevationM':0}]},'plan':{'id':'example','durationSeconds':4,'frameRate':24,'aspect':plan['aspect'],'shotIds':['exterior','interior']},'limitations':dict(w.LIMITS),'files':{}}
    return manifest,plan,j,binraw
def zip_bytes(rows,mode=0o100644,compression=zipfile.ZIP_STORED):
    output=io.BytesIO()
    with zipfile.ZipFile(output,'w') as z:
        for name,b in rows:
            info=zipfile.ZipInfo(name,(1980,1,1,0,0,0));info.create_system=3;info.external_attr=mode<<16;info.compress_type=compression
            z.writestr(info,b)
    return output.getvalue()
def pack(m,p,j,binraw,manifest_mut=None):
    raw=enc(j,binraw);side=json.dumps(p,separators=(',',':'),ensure_ascii=False).encode();readme=w.README
    def artifact(name,data):return {'path':name,'sha256':w.sha(data),'bytes':len(data)}
    n=struct.unpack_from('<I',raw,12)[0]
    m['files']={'scene':{**artifact(w.NAMES[1],raw),'jsonChunkSha256':w.sha(raw[20:20+n]),'binChunkSha256':w.sha(raw[28+n:])},'sidecar':artifact(w.NAMES[2],side),'readme':artifact(w.NAMES[3],readme)}
    if manifest_mut:manifest_mut(m)
    entries=list(zip(w.NAMES,[json.dumps(m,separators=(',',':'),ensure_ascii=False).encode(),raw,side,readme]))
    return zip_bytes(entries),raw,entries
class Preflight(unittest.TestCase):
    def receipt(self,zm,raw,source=SOURCE,project=PROJECT,settings=SETTINGS):return w.preflight(zm,raw,source,project,settings)
    def hold(self,code,zm,raw,**kw):
        with self.assertRaisesRegex(w.Hold,'^'+code+'$'):self.receipt(zm,raw,**kw)
    def test_synthetic_only_deterministic_job_and_hard_cut(self):
        z,g,_=pack(*fixture());a=self.receipt(z,g);b=self.receipt(z,g)
        self.assertEqual(a,b);self.assertEqual(a['terminal'],'PREFLIGHT_PASS_RENDER_BLOCKED');self.assertIs(a['rendererAdmission'],False);self.assertIs(a['job']['rendererAdmission'],False)
        self.assertEqual(a['job']['frameCount'],96);self.assertEqual(a['job']['frameRange'],[0,96])
        self.assertEqual([(x['firstFrame'],x['endFrameExclusive']) for x in a['job']['shots']],[(0,48),(48,96)])
        self.assertNotEqual(a['jobFingerprintSha256'],self.receipt(z,g,settings={**SETTINGS,'samples':64})['jobFingerprintSha256'])
        self.assertNotEqual(a['jobFingerprintSha256'],self.receipt(z,g,settings={**SETTINGS,'width':1920,'height':1080})['jobFingerprintSha256'])
        self.assertIn('collision',a['remainingGates']);self.assertEqual(a['job']['audio'],'none')
    def test_exact_direct_even_same_length(self):
        z,g,_=pack(*fixture());self.hold('raw-direct-mismatch',z,g[:-1]+bytes([g[-1]^1]))
    def test_external_source_mandatory(self):
        z,g,_=pack(*fixture());self.hold('external-source-required',z,g,source='')
        self.hold('source-mismatch',z,g,source='b'*64);self.hold('source-mismatch',z,g,project='different')
    def test_legacy_v1_and_unknown_manifest_fields(self):
        z,g,_=pack(*fixture(),manifest_mut=lambda m:m.update(version=1));self.hold('manifest-profile',z,g)
        z,g,_=pack(*fixture(),manifest_mut=lambda m:m.update(rendererAdmission=True));self.hold('manifest-profile',z,g)
    def test_no_passive_coercion_or_unknown_policy(self):
        for policy in ('unknown','omit-cutaway'):
            m,p,j,b=fixture();m['cg']['ceilingPolicy']=policy
            z,g,_=pack(m,p,j,b);self.hold('cg-policy',z,g)
        m,p,j,b=fixture();m['cg']['passiveCeiling']={};z,g,_=pack(m,p,j,b);self.hold('cg-policy',z,g)
    def test_manifest_hashes_all_required(self):
        for role in ('scene','sidecar','readme'):
            z,g,_=pack(*fixture(),manifest_mut=lambda m:m['files'][role].update(sha256='b'*64));self.hold('artifact-hash',z,g)
        for kind in ('jsonChunkSha256','binChunkSha256'):
            z,g,_=pack(*fixture(),manifest_mut=lambda m:m['files']['scene'].update({kind:'b'*64}));self.hold('glb-chunk-hash',z,g)
    def test_zip_unsafe_path_order_duplicates_symlink_compression(self):
        z,g,entries=pack(*fixture())
        for rows in ([('../manifest.json',entries[0][1]),*entries[1:]],list(reversed(entries))):
            self.hold('zip-paths',zip_bytes(rows),g)
        with warnings.catch_warnings():
            warnings.simplefilter('ignore');self.hold('zip-paths',zip_bytes([entries[0],entries[0],*entries[2:]]),g)
        self.hold('zip-file-mode',zip_bytes(entries,mode=stat.S_IFLNK|0o777),g)
        self.hold('zip-profile',zip_bytes(entries,compression=zipfile.ZIP_DEFLATED),g)
        self.hold('zip-eocd',z+b'extra',g)
    def test_local_header_tamper(self):
        z,g,_=pack(*fixture());bad=bytearray(z);struct.pack_into('<H',bad,10,1);self.hold('zip-local-header',bytes(bad),g)
    def test_stable_image_order_and_image_ownership(self):
        m,p,j,b=fixture();j['images'].reverse();z,g,_=pack(m,p,j,b);self.hold('glb-noncanonical-image-order',z,g)
        m,p,j,b=fixture();j['accessors'][0]['bufferView']=1;z,g,_=pack(m,p,j,b);self.hold('glb-shared-image-view',z,g)
    def test_cg_marker_and_level_transform(self):
        m,p,j,b=fixture();del j['nodes'][0]['extras']['cgExport']['binarySerializationPolicy'];z,g,_=pack(m,p,j,b);self.hold('glb-cg-metadata',z,g)
        m,p,j,b=fixture();j['nodes'][1]['translation']=[1,0,0];z,g,_=pack(m,p,j,b);self.hold('glb-level-transform',z,g)
    def test_geometry_accessor_and_tree_fail_closed(self):
        m,p,j,b=fixture();j['accessors'][0]['count']=999;z,g,_=pack(m,p,j,b);self.hold('glb-accessor-range',z,g)
        m,p,j,b=fixture();j['nodes'][2]['children']=[0];z,g,_=pack(m,p,j,b);self.hold('glb-tree',z,g)
    def test_extension_and_uri_fail_closed(self):
        m,p,j,b=fixture();j['extensionsUsed']=['KHR_draco_mesh_compression'];z,g,_=pack(m,p,j,b);self.hold('glb-extension',z,g)
        m,p,j,b=fixture();j['extras']={'uri':'https://invalid.example/'};z,g,_=pack(m,p,j,b);self.hold('glb-external-uri',z,g)
    def test_plan_transition_and_frame_alignment(self):
        m,p,j,b=fixture();p['shots'][1]['transition']={'kind':'start'};z,g,_=pack(m,p,j,b);self.hold('shot-transition',z,g)
        m,p,j,b=fixture();p['shots'][0]['durationSeconds']=2.001;z,g,_=pack(m,p,j,b);self.hold('shot-frame-alignment',z,g)
        m,p,j,b=fixture();p['shots'][0]['position']['keys'][1]['timeSeconds']=1.9;z,g,_=pack(m,p,j,b);self.hold('track-endpoints',z,g)
        m,p,j,b=fixture();p['shots'][0]['aim']['track']['keys'][0].update(xMm=0,yMm=1000,flMm=1600);z,g,_=pack(m,p,j,b);self.hold('shot-coincident-target',z,g)
    def test_settings_bounds_and_aspect(self):
        z,g,_=pack(*fixture());self.hold('settings',z,g,settings={**SETTINGS,'width':1000})
        self.hold('settings',z,g,settings={**SETTINGS,'samples':0})
    def test_duplicate_json_keys(self):
        z,g,rows=pack(*fixture());name,data=rows[0];rows[0]=(name,b'{"version":2,'+data[1:]);self.hold('manifest-json',zip_bytes(rows),g)
    def test_strict_numeric_types_and_metadata(self):
        m,p,j,b=fixture();j['nodes'][0]['extras']['cgExport']['version']=True;z,g,_=pack(m,p,j,b);self.hold('glb-cg-metadata',z,g)
        m,p,j,b=fixture();j['nodes'][1]['translation']=[False,0,0];z,g,_=pack(m,p,j,b);self.hold('glb-level-transform',z,g)
        m,p,j,b=fixture();m['plan']['aspect']={**m['plan']['aspect'],'width':True};z,g,_=pack(m,p,j,b);self.hold('plan-summary',z,g)
    @unittest.skipUnless(os.environ.get('FLOORPLAN_W5_HISTORICAL_320'),'explicit historical raw pair required')
    def test_actual_original_320_strict_raw_hold_not_reclassified(self):
        root=Path(os.environ['FLOORPLAN_W5_HISTORICAL_320']);g=(root/'direct-include-registered.glb').read_bytes();z=(root/'package-include-registered.zip').read_bytes()
        self.assertEqual(w.sha(g),'6d1ad9558e4e65a6e37d961ac97c493c8fa5d6fc9d616aa4c6980f1711cd5d87')
        self.assertEqual(w.sha(z),'e7b6de56cfe07299eb6b89aa2671060fa2fcc147e363bc48767b80e56d4979cb')
        members=w.zip_members(z);self.assertEqual(w.sha(members['scene.cg.glb']),'81b5c57220932f88cff7e5443f7ed85b1455da98652eeac1ce1b9560520f17c5')
        self.hold('raw-direct-mismatch',z,g,source='540e8848632bf3cd45e7df611b5dc7defd509e32ffb358ffab8bafac4586f098',project='business-sample-fictional-cafe-morning-light')
if __name__=='__main__':unittest.main(verbosity=2)
