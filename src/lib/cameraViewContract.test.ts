import { describe, expect, it } from 'vitest';
import { decideCameraViewRequest, isSafeSelectedNdc, validateCameraViewToken, SELECTED_VIEW_SAFE_NDC, SELECTED_VIEW_SETTLE_FRAMES } from './cameraViewContract';
import type { CameraViewFrame, CameraViewContext, CameraViewPose } from './cameraViewContract';

const ctx:CameraViewContext={cameraGeneration:7,cameraId:'cam-7',selectionId:'lateral',levelId:'ground',qualityKey:'viewing:fast',boundsKey:'954x419x1800:FL0:rotation180',viewportWidth:970,viewportHeight:640,pixelRatio:1};
const pose:CameraViewPose={position:[0,1.062091,3.345471],target:[0,.945,0],up:[0,1,0],quaternion:[0,0,0,1],projectionMatrix:[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]};
const safe:CameraViewFrame['projectedExtents']=[-.294063,.294063,-.87162,.791541,-.7,.99];
const diagonal:CameraViewFrame['projectedExtents']=[-.320947,.302823,-.945703,.779648,-.7,.99];
const frame=(renderSerial:number,overrides:Partial<CameraViewFrame>={}):CameraViewFrame=>({renderSerial,context:ctx,pose,projectedExtents:safe,gestureActive:false,...overrides});
const stable=()=>[frame(10),frame(11),frame(12)];

describe('selected camera view admission (pure, no rendering)',()=>{
  it('uses the measured NDC margin; visible but over margin diagonal is rejected, explicit fit is separate',()=>{
    expect(SELECTED_VIEW_SAFE_NDC).toBe(.92);expect(SELECTED_VIEW_SETTLE_FRAMES).toBe(3);
    expect(isSafeSelectedNdc(safe)).toBe(true);
    expect(isSafeSelectedNdc(diagonal)).toBe(false);
    expect(isSafeSelectedNdc([-.319962,.285846,-.959518,.782627,-.7,.99])).toBe(false);
    const frames=[frame(10,{projectedExtents:diagonal}),frame(11,{projectedExtents:diagonal}),frame(12,{projectedExtents:diagonal})];
    expect(decideCameraViewRequest('inspect-near',frames,'lateral')).toEqual({kind:'reject',reason:'unsafe-current-view'});
    const explicit=decideCameraViewRequest('explicit-fit-current-angle',frames,'lateral');
    expect(explicit.kind).toBe('explicit-fit-current-angle');
    if(explicit.kind==='explicit-fit-current-angle')expect(Math.hypot(...explicit.direction)).toBeCloseTo(1,10);
    expect(isSafeSelectedNdc([-.92,.92,-.92,.92,-1.001,1.001])).toBe(true);
    expect(isSafeSelectedNdc([-.92,.92,-.92,.92,-1.002,1])).toBe(false);
    expect(isSafeSelectedNdc([0,Number.NaN,0,0,0,0])).toBe(false);
  });
  it('requires three actual consecutive stable rendered frames, not repeated samples',()=>{
    expect(decideCameraViewRequest('inspect-near',[frame(10),frame(11)],'lateral')).toEqual({kind:'reject',reason:'not-settled'});
    expect(decideCameraViewRequest('inspect-near',[frame(10),frame(10),frame(11)],'lateral')).toEqual({kind:'reject',reason:'not-settled'});
    expect(decideCameraViewRequest('inspect-near',[frame(10),frame(12),frame(13)],'lateral')).toEqual({kind:'reject',reason:'not-settled'});
    expect(decideCameraViewRequest('inspect-near',[frame(10),frame(11,{gestureActive:true}),frame(12)],'lateral')).toEqual({kind:'reject',reason:'not-settled'});
    expect(decideCameraViewRequest('inspect-near',stable(),'lateral').kind).toBe('preserve');
  });
  it('does not treat the measured residual top damping drift as a fixed pose',()=>{
    const p=(x:number):CameraViewPose=>({...pose,position:[x,2.809449,.076418] as Vec3Compat,target:[0,.9,0],up:[0,0,-1]});
    const samples=[frame(20,{pose:p(-.000205)}),frame(21,{pose:p(-.00135)}),frame(22,{pose:p(-.002515)})];
    expect(decideCameraViewRequest('inspect-near',samples,'lateral')).toEqual({kind:'reject',reason:'not-settled'});
    expect(decideCameraViewRequest('inspect-near',[frame(23,{pose:p(-.002515)}),frame(24,{pose:p(-.002515)}),frame(25,{pose:p(-.002515)})],'lateral').kind).toBe('preserve');
  });
  it('rejects gesture, wrong selection, malformed pose or projected depth',()=>{
    expect(decideCameraViewRequest('inspect-near',[], 'lateral')).toEqual({kind:'reject',reason:'missing-frame'});
    expect(decideCameraViewRequest('inspect-near',stable(),'other')).toEqual({kind:'reject',reason:'wrong-selection'});
    expect(decideCameraViewRequest('explicit-fit-current-angle',[frame(12,{gestureActive:true})],'lateral')).toEqual({kind:'reject',reason:'gesture-active'});
    expect(decideCameraViewRequest('inspect-near',[frame(12,{pose:{...pose,projectionMatrix:[1]}})],'lateral')).toEqual({kind:'reject',reason:'invalid-frame'});
    expect(decideCameraViewRequest('inspect-near',[frame(12,{projectedExtents:[0,0,0,0,1.01,1.2]})],'lateral')).toEqual({kind:'reject',reason:'unsafe-current-view'});
  });
  it('invalidates the acquired pose token for viewport, pixel ratio, camera, selection, quality, bounds or user movement',()=>{
    const result=decideCameraViewRequest('inspect-near',stable(),'lateral');expect(result.kind).toBe('preserve');if(result.kind!=='preserve')return;
    const token=result.token;
    expect(validateCameraViewToken(token,frame(13))).toBeNull();
    for(const context of [{...ctx,viewportWidth:971},{...ctx,pixelRatio:2},{...ctx,cameraGeneration:8},{...ctx,cameraId:'new'},{...ctx,selectionId:'other'},{...ctx,levelId:'upper'},{...ctx,qualityKey:'viewing:detail'},{...ctx,boundsKey:'changed'}])expect(validateCameraViewToken(token,frame(13,{context}))).toBe('context-changed');
    const projected=[...pose.projectionMatrix];projected[8]=.01;
    for(const newPose of [{...pose,position:[.001,1.062091,3.345471] as Vec3Compat},{...pose,target:[.01,.945,0] as Vec3Compat},{...pose,up:[0,0,-1] as Vec3Compat},{...pose,projectionMatrix:projected}])expect(validateCameraViewToken(token,frame(13,{pose:newPose}))).toBe('pose-changed');
    expect(validateCameraViewToken(token,frame(13,{projectedExtents:diagonal}))).toBe('unsafe-current-view');
    expect(validateCameraViewToken(token,frame(13,{gestureActive:true}))).toBe('gesture-active');
    expect(validateCameraViewToken(token,frame(11))).toBe('invalid-frame');
    expect(validateCameraViewToken(token,frame(13,{pose:{...pose,quaternion:[0,0,0,-1]}}))).toBeNull();
  });
});
type Vec3Compat=CameraViewPose['position'];
