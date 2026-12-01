import Engine from './engine.cjs';
import {coinBalance} from '../src/coins';

export const POLICY_2048='2048-milestones-v1';
export const rewardEnabled=(env:any)=>env.GAME_2048_REWARDS_ENABLED==='true';
const TIERS=[[256,1],[512,2],[1024,3],[2048,4]] as const;
export const gameOver2048=(board:number[])=>Engine.gameOver(board);
export function milestoneEvents(board:number[]){
 const max=Math.max(...board);
 return TIERS.filter(([tile])=>max>=tile).map(([tile,amount])=>({tile,amount}));
}
// Existing ledger is intentionally reused without DDL: the rank run is 2048,
// platformId represents a tile here, and the event-id namespace never overlaps Jump.
const eventPrefix='2048-milestone:';
export function milestoneWrite(db:any,runId:string,userId:string,hash:string,events:any[],now:number,proof:string|null=null){
 if(!events.length)return null;
 return db.prepare(`INSERT INTO game_coin_event(eventId,userId,runId,platformId,kind,amount,createdAt)
 SELECT ?||r.runId||':'||json_extract(m.value,'$.tile'),r.userId,r.runId,json_extract(m.value,'$.tile'),'pickup',json_extract(m.value,'$.amount'),?
 FROM rank_result r JOIN rank_run t ON t.runId=r.runId
 CROSS JOIN json_each(?) m
 WHERE r.runId=? AND r.userId=? AND r.transcriptHash=? AND r.gameId='2048' AND t.gameId='2048'
 AND json_extract(t.flags,'$.rewardPolicy')=? AND (? IS NULL OR json_extract(t.flags,'$.claimScope')=?)
 ON CONFLICT DO NOTHING RETURNING amount`).bind(eventPrefix,now,JSON.stringify(events),runId,userId,hash,POLICY_2048,proof,proof);
}
export async function milestoneReceipt(db:any,runId:string,userId:string,coinInsert:any){
 const rows=(await db.prepare("SELECT platformId AS tile,amount FROM game_coin_event WHERE runId=? AND userId=? AND kind='pickup' AND substr(eventId,1,15)=? ORDER BY platformId")
  .bind(runId,userId,eventPrefix).all()).results;
 return{balance:await coinBalance(db,userId),credited:(coinInsert?.results||[]).reduce((sum:number,e:any)=>sum+e.amount,0),
  earned:rows.reduce((sum:number,e:any)=>sum+e.amount,0),events:rows};
}
export function sessionFence(db:any,sessionId:string,userId:string){
 return db.prepare("SELECT json(CASE WHEN EXISTS(SELECT 1 FROM session WHERE id=? AND userId=? AND expiresAt>(julianday('now')-2440587.5)*86400000) THEN 'true' ELSE 'rank_session_revoked' END) AS live").bind(sessionId,userId);
}
export async function stillLive(db:any,sessionId:string,userId:string){
 return !!await db.prepare("SELECT 1 AS live FROM session WHERE id=? AND userId=? AND expiresAt>(julianday('now')-2440587.5)*86400000").bind(sessionId,userId).first();
}
