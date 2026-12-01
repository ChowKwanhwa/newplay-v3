'use strict';
const { Stack } = require('./engine.cjs');
const VERSION = 1;
const LIMITS = Object.freeze({maxDrops:1025,maxDropUs:120000000,maxElapsedUs:1800000000,maxBytes:16384});
function validateDrops(drops) {
  if (!Array.isArray(drops) || drops.length < 1 || drops.length > LIMITS.maxDrops) throw Error('invalid_transcript');
  let elapsedUs = 0;
  for (const delta of drops) {
    if (!Number.isSafeInteger(delta) || delta <= 0 || delta > LIMITS.maxDropUs) throw Error('invalid_transcript');
    elapsedUs += delta;
    if (elapsedUs > LIMITS.maxElapsedUs) throw Error('invalid_transcript');
  }
  return elapsedUs;
}
function replayStack(drops) {
  const elapsedUs = validateDrops(drops);
  const stack = new Stack();
  stack.start();
  for (let i = 0; i < drops.length; i++) {
    if (stack.phase !== 'play') throw Error('invalid_transcript');
    stack.tick(drops[i] / 1000000);
    stack.place();
    if (stack.phase === 'over' && i !== drops.length-1) throw Error('invalid_transcript');
  }
  return {score:stack.score,complete:stack.phase==='over',elapsedUs};
}
module.exports = {VERSION,LIMITS,validateDrops,replayStack};
