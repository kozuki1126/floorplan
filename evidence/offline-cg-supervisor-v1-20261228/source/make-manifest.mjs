// Emits canonical exact known-source manifest to stdout only; no files or subprocesses.
import {ADMISSIONS} from './admissions.mjs';
import {SOURCE_INVENTORY,TOOL_PINS,BACKEND,BUDGET,validateManifest} from './contract.mjs';
const [admissionId,sourceRoot,nativePath,outputDir,...roles]=process.argv.slice(2);
if(!Object.prototype.hasOwnProperty.call(ADMISSIONS,admissionId??''))throw Error('usage: node make-manifest.mjs <known admission> <private source root> <native path> <fresh output path> role=/absolute/control ...');
const a=ADMISSIONS[admissionId],paths={};
for(const pair of roles){const k=pair.indexOf('=');if(k<=0)throw Error('control role=path');const role=pair.slice(0,k);if(Object.hasOwn(paths,role)||!Object.hasOwn(a.controlRoles,role))throw Error('unknown/duplicate control role');paths[role]=pair.slice(k+1);}
const manifest={schemaVersion:1,scope:'source-diagnostic-only',admissionId,sourceRoot,sourceInventory:{...SOURCE_INVENTORY},toolPins:{...TOOL_PINS},backend:{...BACKEND},native:{path:nativePath,sha256:a.nativeSha,canonicalSha256:a.canonicalSha,projectId:a.projectId,version:a.version},policy:{levelId:a.activeLevelId,ceilingPolicy:a.policy.ceilingPolicy,ceilingSurfacePolicy:a.policy.ceilingSurfacePolicy},controls:Object.fromEntries(Object.entries(a.controlRoles).map(([role,sha256])=>[role,{path:paths[role],sha256}])),budget:{...BUDGET},outputDir};
validateManifest(manifest);
process.stdout.write(JSON.stringify(manifest,null,2)+'\n');
