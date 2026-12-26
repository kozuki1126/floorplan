import WorkerConstructor from './a3RecoveryOptin.worker?worker&inline';
export function createRecoveryWorker():Worker{return new WorkerConstructor({name:'floorplan-a3-recovery-optin'});}
