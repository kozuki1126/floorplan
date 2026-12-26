import type {FloorplanDocument} from '../types';
export const OPENING_NATIVE_PROFILE='architectural-A3-opening-schedule-native-v2-all-single-line';
export const OPENING_NATIVE_TIMEOUT_MS=15_000;
export interface OpeningWorkerRequest{kind:'opening-native';document:FloorplanDocument;levelId:string;fontRaw:ArrayBuffer}
export type OpeningWorkerResult={ok:true;profile:typeof OPENING_NATIVE_PROFILE;projectId:string;levelId:string;revision:string;rowCount:number;scale:50|100;fileId:string;buffer:ArrayBuffer}|{ok:false;reason:string};
