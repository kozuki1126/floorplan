#!/usr/bin/env python3
"""Source camera math tests. Synthetic package positive only; historical source is math-only."""
import base64
import copy
import json
import math
import os
from pathlib import Path
import unittest
from fractions import Fraction
import walkthrough_camera_math_v1 as c
import walkthrough_package_preflight_v1 as w
from test_walkthrough_package_preflight_v1 import fixture,pack

def source_fixture():
    native={'app':'floorplan','version':4,'project':{'id':'synthetic-cafe','frontage':9,'depth':11.5},'levels':[{'id':'ground','height':2.8,'elevation':0}], 'walls':[{'id':'wall-a','levelId':'ground','phase':'existing'}], 'openings':[{'id':'door-a','kind':'door','operation':'sliding','hostWallId':'wall-a'}], 'ceilings':[{'id':'ceiling-a'}], 'zones':[{'id':'zone-a'}], 'fixtures':[], 'updatedAt':'2026-01-01T00:00:00.000Z','viewSettings':{'template':'work'}}
    return native
def prepare(native=None,mut=None):
    native=source_fixture() if native is None else native
    raw=c.canonical(native);canon=c.canonical({**native,'updatedAt':'1970-01-01T00:00:00.000Z','viewSettings':c.NEUTRAL})
    m,p,j,b=fixture();source={**p['source'],'sha256':c.sha(canon)}
    m['source']=source;p['source']=source
    if mut:mut(m,p,j,b)
    z,g,entries=pack(m,p,j,b);side=entries[2][1]
    r=w.preflight(z,g,source['sha256'],native['project']['id'],{'width':320,'height':180,'samples':4,'profile':'planned-blender-cycles-v1-not-admitted'})
    receipt=c.canonical(r)
    return raw,canon,side,c.sha(raw),c.sha(canon),c.sha(side),receipt,c.sha(receipt),r['jobFingerprintSha256']
class CameraTests(unittest.TestCase):
    def hold(self,code,args):
        with self.assertRaisesRegex(c.Hold,'^'+code+'$'):c.audit(*args)
    def test_synthetic_job_math_only_exact_frames_and_basis(self):
        args=prepare();a=c.audit(*args);b=c.audit(*args)
        self.assertEqual(a,b);self.assertEqual(a['terminal'],'CAMERA_MATH_PASS_RENDER_BLOCKED')
        self.assertIs(a['rendererAdmission'],False);self.assertIs(a['videoAdmission'],False);self.assertIs(a['packageAdmission'],False)
        f=a['frames'];self.assertEqual(len(f),96);self.assertEqual(f[0]['timeSecondsExact'],{'numerator':0,'denominator':1})
        self.assertEqual(f[47]['localTimeSecondsExact'],{'numerator':47,'denominator':24})
        self.assertEqual(f[48]['localFrame'],0);self.assertEqual(f[48]['transitionAtFirstFrame']['reason'],'closed-door-reference')
        self.assertEqual(f[-1]['timeSecondsExact'],{'numerator':95,'denominator':24})
        self.assertEqual(f[0]['gltfEyeM'],[-4.5,1.6,-4.75]);self.assertEqual(f[0]['blenderEyeM'],[-4.5,4.75,1.6])
        for row in f:
            q=row['blenderQuaternionWXYZ'];self.assertAlmostEqual(c.norm(q),1,places=10)
            self.assertLess(c.norm(c.sub(c.rotate_quaternion(q,(0,0,-1)),row['blenderForward'])),1e-10)
            self.assertLess(c.norm(c.sub(c.rotate_quaternion(q,(0,1,0)),row['blenderUp'])),1e-10)
        l=f[0]['lens'];self.assertAlmostEqual(l['horizontalFovDeg'],math.degrees(2*math.atan(36/56)),places=10)
        self.assertAlmostEqual(l['verticalFovDeg'],math.degrees(2*math.atan((36*9/16)/56)),places=10)
        self.assertEqual(l['sensorFit'],'HORIZONTAL');self.assertEqual(l['nearClipM'],.05)
        self.assertEqual(a['framesSha256'],c.sha(c.canonical(f)))
    def test_source_math_mode_not_job_admission(self):
        a=c.audit(*prepare()[:6]);self.assertEqual(a['terminal'],'SOURCE_CAMERA_MATH_PASS_NO_PACKAGE_ADMISSION')
        self.assertIsNone(a['identity']['jobFingerprintSha256']);self.assertIsNone(a['identity']['outputResolution']);self.assertIs(a['packageAdmission'],False)
    def test_source_sha_and_exact_neutralized_native_match(self):
        a=list(prepare());a[3]='a'*64;self.hold('source-byte-hash',a)
        a=list(prepare());n=json.loads(a[0]);n['project']['frontage']=9.1;a[0]=c.canonical(n);a[3]=c.sha(a[0]);self.hold('canonical-native-mismatch',a)
        a=list(prepare());a[5]='b'*64;self.hold('sidecar-byte-hash',a)
    def test_job_sidecar_sha_and_schedule_collision(self):
        a=list(prepare());p=json.loads(a[2]);p['title']='changed plan';a[2]=c.canonical(p);a[5]=c.sha(a[2]);self.hold('job-sidecar-source',a)
        a=list(prepare());r=json.loads(a[6]);job=r['job'];job['frameRate']=12;job['frameCount']=48;job['frameRange']=[0,48]
        for s in job['shots']:
            s['firstFrame']//=2;s['endFrameExclusive']//=2;s['localTimeNumeratorRange'][1]//=2;s['localTimeDenominator']=12
        r['jobFingerprintSha256']=c.sha(c.canonical(job));a[8]=r['jobFingerprintSha256'];a[6]=c.canonical(r);a[7]=c.sha(a[6]);self.hold('job-schedule',a)
    def test_authored_unwrapped_yaw_350_minus350_and_ties(self):
        def mut(m,p,j,b):
            for shot in p['shots']:
                shot['aim']={'kind':'yaw-pitch','yaw':{'interpolation':'linear','keys':[{'timeSeconds':0,'degrees':350},{'timeSeconds':2,'degrees':-350}]},'pitch':{'interpolation':'linear','keys':[{'timeSeconds':0,'degrees':0},{'timeSeconds':2,'degrees':0}]}}
        a=c.audit(*prepare(mut=mut));f=a['frames'];self.assertEqual(f[0]['aim']['authoredYawUnwrappedDeg'],350)
        self.assertEqual(f[0]['aim']['displayYawWrappedDeg'],-10);self.assertEqual(f[24]['aim']['authoredYawUnwrappedDeg'],0)
        self.assertEqual(f[24]['gltfForward'],[0.0,0.0,-1.0]);self.assertLess(f[47]['aim']['authoredYawUnwrappedDeg'],-330)
        self.assertEqual(f[48]['aim']['authoredYawUnwrappedDeg'],350)
        self.assertEqual(c.wrapped(Fraction(180)),-180);self.assertEqual(c.wrapped(Fraction(-180)),-180)
        self.assertEqual(c.wrapped(Fraction(360)),0);self.assertEqual(c.wrapped(Fraction(-360)),0)
        for start,end in [(0,48),(48,96)]:
            self.assertTrue(all(c.dot(f[i]['blenderQuaternionWXYZ'],f[i+1]['blenderQuaternionWXYZ'])>=-1e-10 for i in range(start,end-1)))
    def test_independent_track_easing_exact_rational(self):
        t={'interpolation':'smoothstep','keys':[{'timeSeconds':0,'degrees':-10},{'timeSeconds':.5,'degrees':10},{'timeSeconds':2,'degrees':40}]}
        self.assertEqual(c.sample_track(t,Fraction(1,4))['degrees'],0);self.assertEqual(c.sample_track(t,Fraction(1,2))['degrees'],10)
        t['interpolation']='linear';self.assertEqual(c.sample_track(t,Fraction(5,4))['degrees'],25)
    def test_multilevel_local_FL_axis_and_cut(self):
        native=source_fixture();native['levels'].append({'id':'upper','elevation':3.2,'height':2.7})
        def mut(m,p,j,b):
            p['shots'][1]['levelId']='upper';p['shots'][1]['transition']={'kind':'hard-cut','reason':'level-change'}
            m['coordinates']['levels'].append({'id':'upper','elevationM':3.2})
            j['nodes'][0]['children'].append(3);j['nodes'].append({'name':'Level_Model_upper','translation':[0,3.2,0],'children':[4],'extras':{'levelId':'upper','levelElevation':3.2}});j['nodes'].append({'mesh':0})
        a=c.audit(*prepare(native,mut));f=a['frames']
        self.assertEqual(f[48]['gltfEyeM'][1],4.8);self.assertEqual(f[48]['blenderEyeM'][2],4.8)
        self.assertEqual(f[48]['transitionAtFirstFrame'],{'kind':'hard-cut','reason':'level-change'})
    def test_native_door_and_eye_level_fail_closed(self):
        n=source_fixture();n['openings'][0]['operation']='fixed';self.hold('native-closed-door-reference',prepare(n))
        n=source_fixture();n['levels'][0]['height']=1.5;self.hold('native-eye-height',prepare(n))
    def test_coincident_between_keys_and_vertical_roll_fail_closed(self):
        def coincide(m,p,j,b):
            s=p['shots'][0];s['position']={'interpolation':'linear','keys':[{'timeSeconds':0,'xMm':0,'yMm':0},{'timeSeconds':2,'xMm':100,'yMm':0}]}
            s['aim']={'kind':'target','track':{'interpolation':'linear','keys':[{'timeSeconds':0,'xMm':100,'yMm':0,'flMm':1600},{'timeSeconds':2,'xMm':0,'yMm':0,'flMm':1600}]}}
        self.hold('camera-coincident-target',prepare(mut=coincide))
        def vertical(m,p,j,b):
            s=p['shots'][0];s['aim']={'kind':'target','track':{'interpolation':'smoothstep','keys':[{'timeSeconds':0,'xMm':0,'yMm':1000,'flMm':2000},{'timeSeconds':2,'xMm':100,'yMm':1000,'flMm':2000}]}}
        self.hold('camera-up-singular',prepare(mut=vertical))
    @unittest.skipUnless(os.environ.get('FLOORPLAN_CAFE_MATH_DIR'),'optional exact restored native and sidecar')
    def test_actual_restored_cafe_source_math_only_not_package(self):
        root=Path(os.environ['FLOORPLAN_CAFE_MATH_DIR']);native=(root/'cafe.floorplan.json').read_bytes();side=(root/'cafe-walkthrough-plan-v1.json').read_bytes()
        if os.environ.get('FLOORPLAN_CAFE_CANONICAL_BASE64'):canon=base64.b64decode(os.environ['FLOORPLAN_CAFE_CANONICAL_BASE64'],validate=True)
        else:canon=(root/'cafe-canonical-source.json').read_bytes()
        args=(native,canon,side,'e95789f17a4b1c99762decba0dc460683cb89130fa88758569343e4a370fd2b7','540e8848632bf3cd45e7df611b5dc7defd509e32ffb358ffab8bafac4586f098','5da23bda04620c8c09cd69def4f32be74ea65f95ecd66843d2ae18fa657f98a5')
        a=c.audit(*args);f=a['frames'];self.assertEqual(a['terminal'],'SOURCE_CAMERA_MATH_PASS_NO_PACKAGE_ADMISSION');self.assertEqual(len(f),312)
        self.assertEqual(f[0]['planEyeMmFL'],[3950,18250,1620]);self.assertEqual(f[0]['blenderEyeM'],[-.55,-12.5,1.62])
        self.assertEqual(f[119]['shotId'],'exterior');self.assertEqual(f[120]['shotId'],'interior');self.assertEqual(f[120]['planEyeMmFL'],[5000,10950,1620])
        self.assertIsNone(a['identity']['jobFingerprintSha256']);self.assertIs(a['rendererAdmission'],False)
        self.assertEqual(a['poseSetSha256'],c.audit(*args)['poseSetSha256'])
        # Compare exact restored source with the reviewed old fixed sampler,
        # only at actual half-open frame times; no old renderer/camera import.
        old_path=os.environ.get('FLOORPLAN_OLD_CAFE_PATH')
        old_b64=os.environ.get('FLOORPLAN_OLD_CAFE_PATH_BASE64')
        if old_path or old_b64:
            old=Path(old_path).read_bytes()if old_path else base64.b64decode(old_b64,validate=True)
            self.assertEqual(c.sha(old),'d073736898556920de0bf4877d3cac0a1b280c1f37124268574dbc7410fba41c')
            ns={};exec(compile(old,'reviewed_old_cafe_path.py','exec'),ns)
            for row in f:
                sample=ns['camera'](row['index']/24)
                self.assertLess(c.norm(c.sub(row['blenderEyeM'],sample['blenderXYZm'])),1e-10)
                direction=c.unit(c.sub(sample['blenderTargetXYZm'],sample['blenderXYZm']),'old-target')
                self.assertLess(c.norm(c.sub(row['blenderForward'],direction)),1e-10)
    @unittest.skipUnless(os.environ.get('FLOORPLAN_W5_HISTORICAL_320'),'optional exact old mismatched package')
    def test_actual_legacy_320_never_yields_job(self):
        root=Path(os.environ['FLOORPLAN_W5_HISTORICAL_320']);z=(root/'package-include-registered.zip').read_bytes();g=(root/'direct-include-registered.glb').read_bytes()
        self.assertEqual(c.sha(z),'e7b6de56cfe07299eb6b89aa2671060fa2fcc147e363bc48767b80e56d4979cb')
        self.assertEqual(c.sha(g),'6d1ad9558e4e65a6e37d961ac97c493c8fa5d6fc9d616aa4c6980f1711cd5d87')
        with self.assertRaisesRegex(w.Hold,'raw-direct-mismatch'):w.preflight(z,g,'540e8848632bf3cd45e7df611b5dc7defd509e32ffb358ffab8bafac4586f098','business-sample-fictional-cafe-morning-light',{'width':320,'height':180,'samples':4,'profile':'planned-blender-cycles-v1-not-admitted'})
if __name__=='__main__':unittest.main(verbosity=2)
