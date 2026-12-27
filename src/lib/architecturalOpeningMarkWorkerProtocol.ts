import type {FloorplanDocument} from '../types';
/** Lightweight protocol: no source geometry or PDF writer import on UI mount.
 * Worker checks exact equality against frozen diagnostic's actual profile. */
export const OPENING_MARK_NATIVE_PROFILE='architectural-A3-opening-marks-native-diagnostic-v1';
export const OPENING_MARK_NATIVE_TIMEOUT_MS=15_000;
export interface OpeningMarkWorkerRequest{kind:'opening-marks-native';document:FloorplanDocument;levelId:string;fontRaw:ArrayBuffer}
export type OpeningMarkWorkerResult={ok:true;profile:typeof OPENING_MARK_NATIVE_PROFILE;projectId:string;levelId:string;revision:string;rowCount:number;markCount:number;scale:50|100;fileId:string;buffer:ArrayBuffer}|{ok:false;reason:string};
