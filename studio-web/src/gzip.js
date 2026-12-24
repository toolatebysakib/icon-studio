import { gunzipSync, strFromU8 } from 'fflate';
// The browser's own unzip is faster; older Safari does not have it.
export async function gunzip(buf) {
  if (typeof DecompressionStream === 'function') { try { return await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).text(); } catch { /* fall through */ } }
  return strFromU8(gunzipSync(new Uint8Array(buf)));
}
