import pathlib,hashlib,json,difflib
r=pathlib.Path('floorplan-recovered-repo');H=lambda b:hashlib.sha256(b).hexdigest()
I={str(p.relative_to(r)):H(p.read_bytes())for p in(r/'src').rglob('*')if p.is_file()}
D=lambda m:H(json.dumps(m,sort_keys=True,separators=(',',':')).encode())
assert len(I)==1189 and D(I)=='6f2ef1edd080a0a4385aeff54539e2bc668b3094592c4c0e504666fdc330a6d2'
paths=['src/App.tsx','src/components/Header.tsx','src/components/ThreePreview.tsx','src/lib/viewLifecycleDiagnostic.ts']
a={k:(r/k).read_bytes()if (r/k).is_file()else b''for k in paths};b=dict(a)
def rep(k,old,new):
 nl='\r\n'if b'\r\n'in b[k]else'\n'
 old=old.replace('\n',nl).encode();new=new.replace('\n',nl).encode()
 assert b[k].count(old)==1,(k,old[:90]);b[k]=b[k].replace(old,new)
app,header,three,helper=paths
rep(app,"import { startTransition, useCallback, useEffect, useMemo, useReducer, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react';","import { startTransition, useCallback, useEffect, useLayoutEffect, useMemo, useReducer, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent } from 'react';\nimport {beginViewLifecycleDiagnostic,isViewLifecycleDiagnosticActive,markViewLifecycleDiagnostic} from './lib/viewLifecycleDiagnostic';")
rep(app,"  const threeMountPolicy = deriveThreePreviewMountPolicy(viewMode, pendingThreeExports);","""  const threeMountPolicy = deriveThreePreviewMountPolicy(viewMode, pendingThreeExports);
  // Private diagnostic only: read committed DOM/mount policy and paint opportunities.
  const diagnosticPreviousViewModeRef=useRef(viewMode);
  useLayoutEffect(()=>{
    const previous=diagnosticPreviousViewModeRef.current;
    diagnosticPreviousViewModeRef.current=viewMode;
    if(previous!=='three'||viewMode!=='plan'||!isViewLifecycleDiagnosticActive())return;
    markViewLifecycleDiagnostic('mode-dom-commit',{from:previous,to:viewMode,mount:threeMountPolicy.mount,visible:threeMountPolicy.visible,exportOnly:threeMountPolicy.exportOnly,pendingThreeExports});
    if(typeof requestAnimationFrame!=='function'||typeof cancelAnimationFrame!=='function')return;
    let second:number|null=null;
    const first=requestAnimationFrame(()=>{
      markViewLifecycleDiagnostic('plan-raf-first',{planButtonPressed:document.querySelector('button[data-group-value="plan"]')?.getAttribute('aria-pressed')==='true',threeWrapPresent:!!document.querySelector('.three-wrap')});
      second=requestAnimationFrame(()=>{
        markViewLifecycleDiagnostic('plan-raf-second-opportunity',{planSvgPresent:!!document.querySelector('.editor2d-svg'),threeWrapPresent:!!document.querySelector('.three-wrap')});
        second=null;
      });
    });
    return ()=>{cancelAnimationFrame(first);if(second!==null)cancelAnimationFrame(second);};
  },[viewMode,pendingThreeExports,threeMountPolicy.mount,threeMountPolicy.visible,threeMountPolicy.exportOnly]);""")
rep(app,"      if (event.altKey && ['1', '2', '3'].includes(event.key)) {\n        event.preventDefault();\n        setViewMode(event.key === '1' ? 'plan' : event.key === '2' ? 'split' : 'three');","      if (event.altKey && ['1', '2', '3'].includes(event.key)) {\n        event.preventDefault();\n        if(event.key==='1'&&frontageAuthoringLiveRef.current.viewMode==='three')beginViewLifecycleDiagnostic('keyboard');\n        setViewMode(event.key === '1' ? 'plan' : event.key === '2' ? 'split' : 'three');")
rep(header,"import { useEffect, useRef, useState } from 'react';","import { useEffect, useRef, useState } from 'react';\nimport {beginViewLifecycleDiagnostic} from '../lib/viewLifecycleDiagnostic';")
rep(header,"              onClick={() => onViewMode(item.mode)}","              onClick={() => {if(viewMode==='three'&&item.mode==='plan')beginViewLifecycleDiagnostic('pointer');onViewMode(item.mode);}}")
rep(three,"import { forwardRef, useEffect, useImperativeHandle, useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';","import { forwardRef, useEffect, useImperativeHandle, useId, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react';\nimport {isViewLifecycleDiagnosticActive,markViewLifecycleDiagnostic} from '../lib/viewLifecycleDiagnostic';")
rep(three,"    return () => {\n      tenantConceptStopRef.current(undefined,true);\n      onSceneDisposedRef.current?.();","""    return () => {
      if(isViewLifecycleDiagnosticActive())markViewLifecycleDiagnostic('three-dispose-enter',{rendererClass:renderer.domElement.dataset.webglRendererClass??'',qualityStage:renderer.domElement.dataset.qualityStage??'',geometries:renderer.info.memory.geometries,textures:renderer.info.memory.textures,renderCalls:renderer.info.render.calls,renderTriangles:renderer.info.render.triangles,programs:renderer.info.programs?.length??null,sceneChildren:scene.children.length,gltfCacheEntries:gltfCacheRef.current.size,scenePending:sceneReadiness.status.pending});
      tenantConceptStopRef.current(undefined,true);
      onSceneDisposedRef.current?.();""")
rep(three,"      controls.dispose();\n      restoreLevelPresentation(levelPresentationRef.current);","      controls.dispose();\n      markViewLifecycleDiagnostic('three-readiness-camera-controls-exit');\n      restoreLevelPresentation(levelPresentationRef.current);")
rep(three,"      if (currentLightingRoot) disposeLightingRigResources(currentLightingRoot);\n      disposeObject(scene);\n      disposeGltfCache(gltfCacheRef.current);","""      if (currentLightingRoot) disposeLightingRigResources(currentLightingRoot);
      markViewLifecycleDiagnostic('three-level-lighting-exit');
      markViewLifecycleDiagnostic('three-scene-dispose-enter');
      disposeObject(scene);
      if(isViewLifecycleDiagnosticActive())markViewLifecycleDiagnostic('three-scene-dispose-exit',{geometries:renderer.info.memory.geometries,textures:renderer.info.memory.textures});
      if(isViewLifecycleDiagnosticActive())markViewLifecycleDiagnostic('three-gltf-cache-enter',{entries:gltfCacheRef.current.size});
      disposeGltfCache(gltfCacheRef.current);
      if(isViewLifecycleDiagnosticActive())markViewLifecycleDiagnostic('three-gltf-cache-exit',{entries:gltfCacheRef.current.size});""")
rep(three,"      committedShaderLeaseScopeTokenRef.current='';\n      renderer.domElement.removeEventListener('webglcontextlost',onShaderLeaseContextLost);","      committedShaderLeaseScopeTokenRef.current='';\n      markViewLifecycleDiagnostic('three-environment-texture-cpu-shader-exit');\n      renderer.domElement.removeEventListener('webglcontextlost',onShaderLeaseContextLost);")
rep(three,"      renderer.dispose();\n      renderer.forceContextLoss();\n      renderer.domElement.remove();","""      markViewLifecycleDiagnostic('three-renderer-dispose-enter');
      renderer.dispose();
      markViewLifecycleDiagnostic('three-renderer-dispose-exit');
      markViewLifecycleDiagnostic('three-context-loss-enter');
      renderer.forceContextLoss();
      markViewLifecycleDiagnostic('three-context-loss-exit');
      renderer.domElement.remove();
      markViewLifecycleDiagnostic('three-canvas-removed');""")
rep(three,"      shadowPresentationRef.current = '';\n      activeOnlyCameraFitRef.current = '';\n    };\n  }, []);","      shadowPresentationRef.current = '';\n      activeOnlyCameraFitRef.current = '';\n      markViewLifecycleDiagnostic('three-dispose-exit');\n    };\n  }, []);")
b[helper]=b"""// Private instrumentation only. Never enable/adopt this diagnostic stage in runtime.
type DiagnosticPrimitive=string|number|boolean|null;
type DiagnosticDetail=Readonly<Record<string,DiagnosticPrimitive>>;
let generation=0,markCount=0;
const limit=128;
export function isViewLifecycleDiagnosticActive():boolean{return generation>0&&markCount<limit;}
export function markViewLifecycleDiagnostic(stage:string,detail:DiagnosticDetail={}):void{
 if(!isViewLifecycleDiagnosticActive())return;
 try{
  if(typeof performance==='undefined'||typeof performance.mark!=='function')return;
  performance.mark('fp-viewdiag:'+stage,{detail:{generation,...detail}});
  markCount++;
 }catch{/* diagnostics cannot own or alter editor behavior */}
}
export function beginViewLifecycleDiagnostic(origin:'pointer'|'keyboard'):void{
 generation++;
 markViewLifecycleDiagnostic('view-input',{origin,from:'three',to:'plan'});
}
"""
old=a[three].decode();new=b[three].decode()
oldStart=old.index("    return () => {\n      tenantConceptStopRef.current(undefined,true);\n      onSceneDisposedRef.current?.();")
oldCleanup=old[oldStart:old.index("  }, []);",oldStart)]
newStart=new.index("    return () => {\n      if(isViewLifecycleDiagnosticActive())markViewLifecycleDiagnostic('three-dispose-enter'")
newCleanup=new[newStart:new.index("  }, []);",newStart)]
assert ''.join(line for line in newCleanup.splitlines(keepends=True)if 'markViewLifecycleDiagnostic('not in line)==oldCleanup
m=dict(I);rows=[];patch=b''
for k in paths:
 raw=b[k];m[k]=H(raw);rows.append({'path':k,'oldSHA':I.get(k),'newSHA':H(raw),'bytes':len(raw),'gitSHA':hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()})
 p=b'diff --git a/'+k.encode()+b' b/'+k.encode()+b'\n'
 if not a[k]:p+=b'new file mode 100644\n'
 p+=b''.join(difflib.diff_bytes(difflib.unified_diff,a[k].splitlines(True),raw.splitlines(True),fromfile=(b'a/'+k.encode())if a[k]else b'/dev/null',tofile=b'b/'+k.encode()))
 patch+=p
assert len(m)==1190
print(json.dumps({'sourceCount':len(m),'sourceSHA':D(m),'patchSHA':H(patch),'patch':patch.decode(),'rows':rows,'cleanupOriginalCallsExact':True}))