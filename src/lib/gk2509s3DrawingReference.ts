import type {Fixture} from '../types';
import {isGk2509s3Reference,gk2509s3Nominal} from './fixturePlacement';
export const GK2509S3_NOTE='水平壁付参考900×215×153（本体D190＋後25）・固定／気流未確認';
export const GK2509S3_REVIEW_NOTE='GK-2509S3寸法／壁付要確認・固定／気流未確認';
export function gk2509s3DrawingReference(f:Fixture){if(!isGk2509s3Reference(f))return null;return {valid:gk2509s3Nominal(f)};}
