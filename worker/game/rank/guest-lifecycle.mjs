// Guest-only lifecycle metadata in the existing rate-limit table; no DDL.
export const GUEST_HASH_PREFIX='guest1:';
export const GUEST_STARTS_PER_MINUTE=10;
export const GUEST_SCAN_LIMIT=32;
const CURSOR='__newplay_guest_cleanup_cursor_v1';
export async function cleanExpiredGuestRuns(db,now=Date.now()){
 const saved=await db.prepare('SELECT count FROM rate_limit WHERE id=? AND window=0').bind(CURSOR).first();
 const cursor=Number.isSafeInteger(saved?.count)&&saved.count>=0?saved.count:0;
 // rowid range uses the existing rowid index; owned history is never materialized or modified.
 const rows=(await db.prepare('SELECT rowid AS position FROM rank_run WHERE rowid>? ORDER BY rowid LIMIT ?').bind(cursor,GUEST_SCAN_LIMIT).all()).results;
 const last=rows.length?rows.at(-1).position:0;
 const predicate="userId IS NULL AND finalizedAt IS NULL AND expiresAt<=? AND length(keyHash)=71 AND substr(keyHash,1,7)='guest1:' AND substr(keyHash,8) NOT GLOB '*[^0-9a-f]*' AND NOT EXISTS (SELECT 1 FROM rank_progress WHERE rank_progress.runId=rank_run.runId) AND NOT EXISTS (SELECT 1 FROM rank_result WHERE rank_result.runId=rank_run.runId)";
 const deletion=rows.length?db.prepare('DELETE FROM rank_run WHERE rowid>? AND rowid<=? AND '+predicate).bind(cursor,last,now):db.prepare('DELETE FROM rank_run WHERE 0');
 const results=await db.batch([deletion,db.prepare('INSERT INTO rate_limit(id,window,count) VALUES(?,0,?) ON CONFLICT(id,window) DO UPDATE SET count=excluded.count WHERE rate_limit.count=?').bind(CURSOR,last,cursor)]);
 return{scanned:rows.length,deleted:results[0].meta.changes,cursorAdvanced:results[1].meta.changes>0};
}
