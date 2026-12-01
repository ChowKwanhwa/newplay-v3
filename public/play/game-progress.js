(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.NewPlayGameProgress=factory();})(typeof globalThis!=='undefined'?globalThis:this,function(){'use strict';
 function report(p,{runId,score,english=false}={}){
  if(!p||p.runId!==runId||p.score!==score||!Number.isSafeInteger(p.score)||p.score<0||!Number.isSafeInteger(p.rank)||p.rank<1)return null;
  const first=p.previousBest===null,old=p.previousBest,prior=p.previousRank;
  if(!first&&(!Number.isSafeInteger(old)||old<0||p.score<=old))return null;
  if(!first&&(!Number.isSafeInteger(prior)||prior<1))return null;
  const advance=!first&&p.rank<prior,delta=first?null:p.score-old;
  let title;
  if(!first&&prior===1&&p.rank===1)title=english?'New personal best. Still No. 1!':'刷新纪录，稳居第一！';
  else if(p.uniqueScore&&p.rank<=3&&(first||advance))title=english?['You are the new champion!','You are now No. 2!','You are now No. 3!'][p.rank-1]:['你是新冠军！','跃居第二名！','跃居第三名！'][p.rank-1];
  else if(p.rank<=10&&(first||prior>10))title=english?'Your first top-ten finish!':'首次跻身前十！';
  else if(advance)title=english?'Up to No. '+p.rank+'!':'升至第 '+p.rank+' 名！';
  else if(first)title=english?'Your first leaderboard score!':'首次上榜！';
  else title=english?'New personal best!':'刷新个人纪录！';
  const facts=[];if(delta!==null)facts.push('+'+delta+(english?' points':' 分'));
  if(advance)facts.push(english?'Up '+(prior-p.rank)+' places':'前进 '+(prior-p.rank)+' 位');
  else if(!first&&Number.isSafeInteger(p.previousBestAt)&&Number.isSafeInteger(p.recordedAt)&&p.previousBestAt>0&&p.recordedAt>=p.previousBestAt){
   const mins=Math.floor((p.recordedAt-p.previousBestAt)/60000);let t=mins<1?(english?'just now':'刚刚'):mins<60?(english?mins+' min ago':mins+' 分钟前'):mins<1440?(english?Math.floor(mins/60)+' hr ago':Math.floor(mins/60)+' 小时前'):(english?Math.floor(mins/1440)+' days ago':Math.floor(mins/1440)+' 天前');facts.push(english?'Previous best: '+t:'上次纪录：'+t);
  }
  return {title,fact:facts.join(' · ')};
 }
 return Object.freeze({report});
});
