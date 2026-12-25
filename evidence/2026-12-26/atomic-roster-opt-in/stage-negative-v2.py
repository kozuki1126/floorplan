"""Stage ONLY disposable fault-harness ThreePreview source. Never run on root.
Use python stage-negative.py --source FILE --output NEW_FILE. No overwrites.
"""
import argparse,hashlib
from pathlib import Path
p=argparse.ArgumentParser();p.add_argument('--source',type=Path,required=True);p.add_argument('--output',type=Path,required=True);a=p.parse_args()
s=a.source.read_text();assert hashlib.sha256(s.encode()).hexdigest()=='81b3791b381af666628d93bd28d730c4777b3a2d06ede7b25686630b2403a0b6'
def replace(old,new):
 global s
 assert s.count(old)==1,old[:100]
 s=s.replace(old,new)
replace("      const touched=new Set<string>();let drawStarted=false;\n      canvas.dataset.fastBuiltinBatchState='staging';", """      const touched=new Set<string>();let drawStarted=false;
      // QA ONLY: this file is generated solely in a disposable build. Explicit
      // second compile flag plus exact one-shot query, source and roster.
      type QaTrace={mode:string;trace:Array<Record<string,unknown>>;release?:()=>void};
      const qaWindow=window as Window&{__qaAtomicNegative?:QaTrace};
      const qaValues=new URLSearchParams(window.location.search).getAll('qaAtomicNegative');
      const qaIds=importRequests.map(r=>r.fixture.id);
      const qaRoster=['frbc','prep','sink','cart1','cart2','rack','prep2','cold','prep-90nb','nkb120-reference-1','nkb120-reference-2'].map(k=>'fixture-bakery-nkb120-display-trial-'+k);
      const qaMode=import.meta.env.VITE_ATOMIC_ROSTER_NEGATIVE_HARNESS==='1'&&pilotMode==='atomic'&&projectRef.current.id==='business-sample-bakery-nkb120-display-trial'&&qaIds.length===qaRoster.length&&new Set(qaIds).size===qaIds.length&&qaRoster.every(id=>qaIds.includes(id))&&qaValues.length===1&&['prepare-fail','post-proof-fail','stale-camera','cancel-plan'].includes(qaValues[0])&&!qaWindow.__qaAtomicNegative?qaValues[0]:null;
      const qa:QaTrace|null=qaMode?{mode:qaMode,trace:[]}:null;
      if(qa)qaWindow.__qaAtomicNegative=qa;
      const emitQa=(event:string,detail:Record<string,unknown>={})=>{if(qa&&qa.trace.length<64)qa.trace.push({event,...detail});};
      const qaSnapshot=()=>{
        const proxy:Array<Record<string,unknown>>=[];
        root.traverse(o=>{
          if(o instanceof THREE.InstancedMesh&&o.userData.fastFixtureBatch===true){
            const ids=(o.userData.fixtureIds??[]) as string[],hidden=(o.userData.hiddenFixtureIds??[]) as string[];
            ids.forEach((id,index)=>{
              if(!qaIds.includes(id))return;
              const matrix=new THREE.Matrix4();o.getMatrixAt(index,matrix);
              proxy.push({uuid:o.uuid,id,index,hidden:hidden.includes(id),matrix:matrix.toArray(),visible:o.visible});
            });
          }else if(qaIds.includes(String(o.userData.selectableId))&&o.name.startsWith('Fixture_')&&!o.name.startsWith('Fixture_ContactShadow')){
            proxy.push({uuid:o.uuid,id:String(o.userData.selectableId),visible:o.visible,matrix:o.matrix.toArray()});
          }
        });
        return {rootUuid:root.uuid,currentRoot:modelRootRef.current===root,cancelled,
          proxy:proxy.sort((a,b)=>JSON.stringify(a).localeCompare(JSON.stringify(b))),
          authoredChildren:root.children.filter(x=>!x.name.startsWith('Imported_')).map(x=>x.uuid),
          imported:root.children.filter(x=>x.name.startsWith('Imported_')).map(x=>String(x.userData.selectableId)),
          published:loadedImportedRoots.map(x=>String(x.userData.selectableId))};
      };
      let qaOrdinal=0;
      if(qa)emitQa('start',{ids:qaIds,valid:valid(),snapshot:qaSnapshot(),coreDataset:{...canvas.dataset}});
      const qaPrepare=async(request:FixtureImportRequest)=>{
        if(!qa)return loadImport(request,true);
        const ordinal=++qaOrdinal,id=request.fixture.id;
        emitQa('prepare-start',{ordinal,id,valid:valid()});
        if(ordinal===2&&qaMode==='prepare-fail'){emitQa('inject-prepare',{ordinal,id});throw Error('QA_NEGATIVE_PREPARE_2');}
        if(ordinal===2&&(qaMode==='stale-camera'||qaMode==='cancel-plan')){
          await new Promise<void>((resolve,reject)=>{
            const timer=window.setTimeout(()=>{delete qa.release;emitQa('wait-timeout');reject(Error('QA_NEGATIVE_WAIT_TIMEOUT'));},20000);
            qa.release=()=>{window.clearTimeout(timer);delete qa.release;emitQa('released',{valid:valid(),cancelled,currentRoot:modelRootRef.current===root,cameraPreset:cameraPresetRef.current});resolve();};
            emitQa('waiting-public-action',{ordinal,id,cameraPreset:cameraPresetRef.current});
          });
        }
        const item=await loadImport(request,true);
        emitQa('prepare-result',{ordinal,id,prepared:!!item,valid:valid(),cancelled,currentRoot:modelRootRef.current===root});
        return item;
      };
      canvas.dataset.fastBuiltinBatchState='staging';""")
replace("      const results=await stageAtomicNativePreview(importRequests,request=>loadImport(request,true),valid,staged=>{","""      const results=await stageAtomicNativePreview(importRequests,qa?qaPrepare:request=>loadImport(request,true),valid,staged=>{
        if(qa)emitQa('commit-enter',{ids:staged.map(x=>String(x.userData.selectableId)),valid:valid()});""")
replace("        } finally {for(const {mesh,before,after}of hooks){mesh.onBeforeRender=before;mesh.onAfterRender=after;}}\n        loadedImportedRoots.push(...staged);","""        } finally {for(const {mesh,before,after}of hooks){mesh.onBeforeRender=before;mesh.onAfterRender=after;}
          if(qa)emitQa('hooks-restored',{count:hooks.length,exact:hooks.every(h=>h.mesh.onBeforeRender===h.before&&h.mesh.onAfterRender===h.after)});
        }
        if(qaMode==='post-proof-fail'){
          emitQa('inject-post-proof',{proof:JSON.parse(canvas.dataset.fastBuiltinBatchProof??'{}'),snapshot:qaSnapshot()});
          throw Error('QA_NEGATIVE_POST_PROOF');
        }
        if(qa)emitQa('publish-before',{ids:staged.map(x=>String(x.userData.selectableId))});
        loadedImportedRoots.push(...staged);""")
replace("        markExactAtomicPilotEnd?.();\n      },staged=>{","""        markExactAtomicPilotEnd?.();
        if(qa)emitQa('publish-after',{snapshot:qaSnapshot()});
      },staged=>{
        if(qa)emitQa('rollback-enter',{ids:staged.map(x=>String(x.userData.selectableId)),touched:[...touched],drawStarted,snapshot:qaSnapshot()});""")
replace("          disposeObject(item);\n        }\n        if(modelRootRef.current===root&&!cancelled){","""          disposeObject(item);
          if(qa)emitQa('disposed',{id:String(item.userData.selectableId),parentNull:item.parent===null});
        }
        if(modelRootRef.current===root&&!cancelled){""")
replace("          if(drawStarted&&!batchRenderer.getContext().isContextLost())batchRenderer.render(batchScene,batchCamera);\n        }\n      });","""          if(drawStarted&&!batchRenderer.getContext().isContextLost()){
            if(qa)emitQa('rollback-redraw-enter');
            batchRenderer.render(batchScene,batchCamera);
            if(qa)emitQa('rollback-redraw-returned');
          }
        }
        if(qa)emitQa('rollback-exit',{snapshot:qaSnapshot(),stagedDetached:staged.every(x=>x.parent!==root)});
      });""")
replace("      return results;\n    };\n    const runMeasuredDirect", """      if(qa)emitQa('results',{statuses:results.map(x=>x.status),reasons:results.map(x=>x.status==='rejected'?String(x.reason):null),current:pilotCurrent(),cancelled});
      return results;
    };
    const runMeasuredDirect""")
# Deliberately do not rewrite successful/failed application timing methods.
# The runner observes original dataset plus persisted QA trace.
assert not a.output.exists()
a.output.write_text(s)
print(hashlib.sha256(s.encode()).hexdigest())
