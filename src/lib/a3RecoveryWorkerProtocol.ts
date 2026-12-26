import type {RecoveryRasterInput,RecoveryRasterResult} from './a3RecoveryRasterCore';
export type RecoveryWorkerRequest={id:1;input:RecoveryRasterInput;canonicalSha256:string;ownShapeSha256:string;optionsText:string;lineageText:string};
export type RecoveryWorkerResponse={id:1;ok:true;result:RecoveryRasterResult;canonicalSha256:string;ownShapeSha256:string;optionsText:string;lineageText:string}|{id:1;ok:false;reason:string};
