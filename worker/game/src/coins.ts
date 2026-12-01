// Account-only nonredeemable game points. Only authoritative Snake effects debit; no transfer, redemption or external wallet API.
export function registrationCoin(db:any,userId:string,now:number){return db.prepare("INSERT INTO game_coin_event(eventId,userId,kind,amount,createdAt) VALUES(?,?,'registration',10,?) ON CONFLICT(eventId) DO NOTHING").bind('registration:'+userId,userId,now);}
// Presence check is schema-only and fails closed on database errors. Legacy databases
// without this additive table preserve their old balance. Once present, deductions
// remain visible even when both Snake feature flags are off (safe feature rollback).
export async function coinSnapshot(db:any,userId:string){
 const tables=(await db.prepare("SELECT name FROM sqlite_schema WHERE type='table' AND name IN('snake_coin_debit','snake_coin_credit','snake_coin_hold','snake_wallet_revision')").all()).results.map((r:any)=>r.name);
 const debit=tables.includes('snake_coin_debit'),authority=tables.includes('snake_coin_credit')&&tables.includes('snake_coin_hold')&&tables.includes('snake_wallet_revision');
 if(tables.some((n:string)=>['snake_coin_credit','snake_coin_hold','snake_wallet_revision'].includes(n))&&!authority)throw Error('coin_schema_incomplete');
 const sums=["(SELECT COALESCE(SUM(amount),0) FROM game_coin_event WHERE userId=?)",...(authority?["(SELECT COALESCE(SUM(amount),0) FROM snake_coin_credit WHERE userId=?)"]:[]),...(debit?["-(SELECT COALESCE(SUM(amount),0) FROM snake_coin_debit WHERE userId=?)"]:[])];
 const settled=sums.join('+').replace('+-','-');const held=authority?"(SELECT COALESCE(SUM(amount),0) FROM snake_coin_hold WHERE userId=? AND status='held')":'0';
 const version="(SELECT COUNT(*) FROM game_coin_event WHERE userId=?)"+(debit?"+(SELECT COUNT(*) FROM snake_coin_debit WHERE userId=?)":'')+(authority?"+COALESCE((SELECT version FROM snake_wallet_revision WHERE userId=?),0)":'');
 const sql=`SELECT ${settled} AS balance,${held} AS reserved,${version} AS revision`;
 const n=(debit?1:0)+(authority?1:0)+1+(authority?1:0)+1+(debit?1:0)+(authority?1:0);
 const r=await db.prepare(sql).bind(...Array(n).fill(userId)).first();
 if(![r.balance,r.reserved,r.revision].every(Number.isSafeInteger)||r.balance<0||r.reserved<0||r.reserved>r.balance||r.revision<0)throw Error('coin_balance_invalid');
 return{balance:r.balance,available:r.balance-r.reserved,reserved:r.reserved,revision:r.revision};
}
export async function coinBalance(db:any,userId:string){return (await coinSnapshot(db,userId)).balance;}
export function pickupCoins(db:any,runId:string,userId:string,hash:string,pickups:any[],now:number){if(!pickups.length)return [];return [db.prepare("INSERT INTO game_coin_event(eventId,userId,runId,platformId,kind,amount,createdAt) SELECT 'pickup:'||r.runId||':'||json_extract(p.value,'$.platformId'),r.userId,r.runId,json_extract(p.value,'$.platformId'),'pickup',json_extract(p.value,'$.amount'),? FROM rank_result r JOIN game_coin_run eligible ON eligible.runId=r.runId AND eligible.userId=r.userId AND eligible.version=1 CROSS JOIN json_each(?) p WHERE r.runId=? AND r.userId=? AND r.transcriptHash=? ON CONFLICT DO NOTHING RETURNING amount").bind(now,JSON.stringify(pickups),runId,userId,hash)];}
