import {coinBalance} from './coins';
import {snakeSummary} from '../snake/service';
// Read-only, bounded rank view. Never heals/removes deletion records or primary rows.
const PAGE=128,MAX_LEADERS=512,MAX_R2_HEADS=512;
export async function playerSummary(env:any,userId:string,viewerScope:string,filterRows?:(rows:any[])=>Promise<any[]>){
 const db=env.GAME_DB,started=Date.now();let heads=0;
 const expired=()=>Date.now()-started>2500;
 async function hidden(ids:string[]){if(expired())throw Error('budget');if(!ids.length)return new Set<string>();if(env.GAME_DELETION_DB?.prepare){const r=await env.GAME_DELETION_DB.prepare('SELECT userId FROM deletion_record WHERE userId IN (SELECT value FROM json_each(?))').bind(JSON.stringify(ids)).all();return new Set<string>(r.results.map((x:any)=>x.userId));}if(heads+ids.length>MAX_R2_HEADS)throw Error('budget');heads+=ids.length;const result:string[]=[];for(let i=0;i<ids.length;i+=8){const part=await Promise.all(ids.slice(i,i+8).map(async id=>(await env.GAME_DELETIONS.head('deleted/'+id))?id:null));result.push(...part.filter((x):x is string=>Boolean(x)));if(expired())throw Error('budget');}return new Set<string>(result as string[]);}
 const balance=await coinBalance(db,userId);
 const games:any[]=[];
 for(const gameId of ['jump','2048']){
  const own=await db.prepare('SELECT b.score,b.resultOrder FROM rank_best b JOIN public_profile p ON p.userId=b.userId JOIN user u ON u.id=b.userId WHERE b.userId=? AND b.gameId=?').bind(userId,gameId).first();
  if(!own){games.push({gameId,bestScore:null,rank:null,rankStatus:'no_score'});continue;}
  try{
   const tooMany=await db.prepare(`SELECT 1 AS present FROM rank_best b JOIN public_profile p ON p.userId=b.userId JOIN user u ON u.id=b.userId WHERE b.gameId=? AND (b.score>? OR (b.score=? AND b.resultOrder<?)) ORDER BY b.score DESC,b.resultOrder ASC LIMIT 1 OFFSET ?`).bind(gameId,own.score,own.score,own.resultOrder,MAX_LEADERS).first();if(tooMany)throw Error('budget');
   const revision=(await db.prepare('SELECT COALESCE(MAX(resultOrder),0) AS v FROM rank_result').first()).v;
   let cursorScore=Number.MAX_SAFE_INTEGER,cursorOrder=0,count=0,scanned=0,complete=false;const seen:string[]=[],masked=new Set<string>();
   while(scanned<MAX_LEADERS){if(expired())throw Error('budget');const rows=(await db.prepare(`SELECT b.userId,b.score,b.resultOrder FROM rank_best b JOIN public_profile p ON p.userId=b.userId JOIN user u ON u.id=b.userId WHERE b.gameId=? AND (b.score>? OR (b.score=? AND b.resultOrder<?)) AND (b.score<? OR (b.score=? AND b.resultOrder>?)) ORDER BY b.score DESC,b.resultOrder ASC LIMIT ?`).bind(gameId,own.score,own.score,own.resultOrder,cursorScore,cursorScore,cursorOrder,Math.min(PAGE,MAX_LEADERS-scanned)).all()).results;
    const ids=rows.map((x:any)=>x.userId),deleted=await hidden(ids);for(const id of ids){seen.push(id);if(deleted.has(id))masked.add(id);else count++;}scanned+=rows.length;if(rows.length<PAGE){complete=true;break;}const last=rows.at(-1);cursorScore=last.score;cursorOrder=last.resultOrder;
   }
   // At exact budget, a one-row indexed lookahead proves exhaustion without counting it.
   if(!complete){const next=await db.prepare(`SELECT 1 AS present FROM rank_best b JOIN public_profile p ON p.userId=b.userId JOIN user u ON u.id=b.userId WHERE b.gameId=? AND (b.score>? OR (b.score=? AND b.resultOrder<?)) AND (b.score<? OR (b.score=? AND b.resultOrder>?)) LIMIT 1`).bind(gameId,own.score,own.score,own.resultOrder,cursorScore,cursorScore,cursorOrder).first();if(next)throw Error('budget');}
   for(let i=0;i<seen.length;i+=PAGE){const ids=seen.slice(i,i+PAGE),again=await hidden(ids);if(ids.some(id=>again.has(id)!==masked.has(id)))throw Error('changed');}
   const current=await db.prepare('SELECT score,resultOrder FROM rank_best WHERE userId=? AND gameId=?').bind(userId,gameId).first(),lastRevision=(await db.prepare('SELECT COALESCE(MAX(resultOrder),0) AS v FROM rank_result').first()).v;
   if(!current||current.score!==own.score||current.resultOrder!==own.resultOrder||revision!==lastRevision||expired())throw Error('changed');
   games.push({gameId,bestScore:own.score,rank:count+1,rankStatus:'ok'});
  }catch{games.push({gameId,bestScore:own.score,rank:null,rankStatus:'unavailable'});}
 }
 // Stack is opt-in only after its canonical-wallet migration, without changing the other two rows.
 if(env.GAME_STACK_ENABLED==='true'){
  const gameId='stack';
  const own=await db.prepare('SELECT b.score,b.resultOrder FROM stack_best b JOIN public_profile p ON p.userId=b.userId WHERE b.userId=?').bind(userId).first();
  if(!own)games.push({gameId,bestScore:null,rank:null,rankStatus:'no_score'});
  else try{
   const ahead=(await db.prepare('SELECT b.userId FROM stack_best b JOIN public_profile p ON p.userId=b.userId WHERE b.score>? OR (b.score=? AND b.resultOrder<?) ORDER BY b.score DESC,b.resultOrder ASC LIMIT ?').bind(own.score,own.score,own.resultOrder,MAX_LEADERS+1).all()).results;
   if(ahead.length>MAX_LEADERS||expired())throw Error('budget');
   const ids=ahead.map((r:any)=>r.userId),masked=await hidden(ids);
   const confirm=(await db.prepare('SELECT b.userId FROM stack_best b JOIN public_profile p ON p.userId=b.userId WHERE b.score>? OR (b.score=? AND b.resultOrder<?) ORDER BY b.score DESC,b.resultOrder ASC LIMIT ?').bind(own.score,own.score,own.resultOrder,MAX_LEADERS+1).all()).results;
   const newest=await db.prepare('SELECT score,resultOrder FROM stack_best WHERE userId=?').bind(userId).first();
   if(newest?.score!==own.score||newest?.resultOrder!==own.resultOrder||confirm.length!==ids.length||confirm.some((r:any,i:number)=>r.userId!==ids[i])||expired())throw Error('changed');
   games.push({gameId,bestScore:own.score,rank:ids.length-masked.size+1,rankStatus:'ok'});
  }catch{games.push({gameId,bestScore:own.score,rank:null,rankStatus:'unavailable'});}
 }
 if(env.GAME_SNAKE_ENABLED==='true'){
  try{games.push(await snakeSummary(db,userId,rows=>filterRows?filterRows(rows):hidden(rows.map(r=>r.userId)).then(masked=>rows.filter(r=>!masked.has(r.userId)))));}
  catch{games.push({gameId:'snake',bestScore:null,rank:null,rankStatus:'unavailable'});}
 }
 return{balance,viewerScope,games};
}
