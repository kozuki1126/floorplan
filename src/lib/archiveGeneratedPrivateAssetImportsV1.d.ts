/** Vite explicit URL, non-inlined ZIPs only in the private archive graph. */
declare module '*.zip?url&no-inline' {
 const src:string;
 export default src;
}
