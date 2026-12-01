// Private, immutable per-result facts. Public leaderboard rows never contain these.
export const progressSchemaSQL = `CREATE TABLE IF NOT EXISTS rank_progress (
 runId TEXT PRIMARY KEY REFERENCES rank_run(runId) ON DELETE CASCADE,
 userId TEXT NOT NULL REFERENCES user(id) ON DELETE CASCADE,
 score INTEGER NOT NULL, previousBest INTEGER, previousRank INTEGER,
 previousBestAt INTEGER, recordedAt INTEGER NOT NULL, newRank INTEGER,
 uniqueScore INTEGER, completedAt INTEGER
);`;
const position = `(SELECT COUNT(*)+1 FROM rank_best x WHERE x.gameId=b.gameId AND (x.score>b.score OR (x.score=b.score AND x.resultOrder<b.resultOrder)))`;
export function beforeBest(db:any,runId:string,userId:string,now:number){
 return db.prepare(`INSERT INTO rank_progress(runId,userId,score,previousBest,previousRank,previousBestAt,recordedAt)
 SELECT r.runId,r.userId,r.score,b.score,CASE WHEN b.userId IS NULL THEN NULL ELSE ${position} END,oldRun.finalizedAt,?
 FROM rank_result r LEFT JOIN rank_best b ON b.userId=r.userId AND b.gameId=r.gameId
 LEFT JOIN rank_result oldResult ON oldResult.resultOrder=b.resultOrder LEFT JOIN rank_run oldRun ON oldRun.runId=oldResult.runId
 WHERE r.runId=? AND r.userId=? AND r.gameId IN ('2048','jump') ON CONFLICT(runId) DO NOTHING`).bind(now,runId,userId);
}
export function afterBest(db:any,runId:string,userId:string,now:number){
 return db.prepare(`UPDATE rank_progress SET newRank=(SELECT ${position} FROM rank_best b WHERE b.userId=? AND b.gameId=(SELECT gameId FROM rank_run WHERE runId=rank_progress.runId)),
 uniqueScore=(SELECT COUNT(*)=1 FROM rank_best WHERE gameId=(SELECT gameId FROM rank_run WHERE runId=rank_progress.runId) AND score=rank_progress.score),completedAt=?
 WHERE runId=? AND userId=? AND completedAt IS NULL`).bind(userId,now,runId,userId);
}
export async function progressFor(db:any,runId:string,userId:string){
 const r=await db.prepare(`SELECT p.*,currentResult.runId AS bestRunId,${position} AS currentRank
 FROM rank_progress p JOIN rank_best b ON b.userId=p.userId AND b.gameId=(SELECT gameId FROM rank_run WHERE runId=p.runId)
 JOIN rank_result currentResult ON currentResult.resultOrder=b.resultOrder WHERE p.runId=? AND p.userId=?`).bind(runId,userId).first();
 // A different tab's newer best or intervening rank change makes the snapshot unsuitable for rank claims.
 if(!r || r.bestRunId!==runId || r.currentRank!==r.newRank || (r.previousBest!==null && r.score<=r.previousBest))return null;
 return {runId,score:r.score,previousBest:r.previousBest,previousRank:r.previousRank,rank:r.newRank,uniqueScore:!!r.uniqueScore,
 previousBestAt:r.previousBestAt,recordedAt:r.recordedAt};
}
