/* PLAI 2048: deterministic, dependency-free classic rules. No network or storage. */
(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.Plai2048Engine = api;
})(typeof window !== 'undefined' ? window : globalThis, function () {
  'use strict';
  const SIZE = 4, VERSION = 1, MAX_TILE = 2 ** 52;
  const DIRECTIONS = Object.freeze(['left', 'right', 'up', 'down']);
  function validBoard(board) {
    return Array.isArray(board) && board.length === 16 && Array.from({ length: 16 }, (_, i) => i).every(i =>
      Object.prototype.hasOwnProperty.call(board, i) && Number.isSafeInteger(board[i]) &&
      (board[i] === 0 || (board[i] >= 2 && board[i] <= MAX_TILE && 2 ** Math.round(Math.log2(board[i])) === board[i])));
  }
  function requireBoard(board) { if (!validBoard(board)) throw new TypeError('Expected 16 tiles, each zero or a safe power of two.'); }
  function requireDirection(direction) { if (!DIRECTIONS.includes(direction)) throw new TypeError('Direction must be left, right, up or down.'); }
  function lineIndices(direction, line) {
    return Array.from({ length: SIZE }, (_, position) => {
      if (direction === 'left') return line * SIZE + position;
      if (direction === 'right') return line * SIZE + SIZE - 1 - position;
      if (direction === 'up') return position * SIZE + line;
      return (SIZE - 1 - position) * SIZE + line;
    });
  }
  function move(board, direction) {
    requireBoard(board); requireDirection(direction);
    const result = Array(16).fill(0), movements = [], merges = [];
    let scoreDelta = 0;
    for (let line = 0; line < SIZE; line++) {
      const indices = lineIndices(direction, line);
      const tiles = indices.filter(i => board[i] !== 0).map(i => ({ index: i, value: board[i] }));
      let destination = 0;
      for (let i = 0; i < tiles.length; i++) {
        const tile = tiles[i], next = tiles[i + 1], to = indices[destination++];
        if (next && next.value === tile.value) {
          const value = tile.value * 2;
          if (!Number.isSafeInteger(value) || !Number.isSafeInteger(scoreDelta + value)) throw new RangeError('Tile or score exceeds safe integer range.');
          result[to] = value;
          scoreDelta += value;
          movements.push({ from: tile.index, to, value: tile.value, merged: true }, { from: next.index, to, value: next.value, merged: true });
          merges.push({ from: [tile.index, next.index], to, value });
          i++; // A newly merged tile can never merge again within the same move.
        } else {
          result[to] = tile.value;
          movements.push({ from: tile.index, to, value: tile.value, merged: false });
        }
      }
    }
    return { board: result, moved: result.some((v, i) => v !== board[i]), scoreDelta, movements, merges };
  }
  function randomUnit(rng) {
    const value = rng();
    if (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || value >= 1) throw new RangeError('RNG must return a number in [0,1).');
    return value;
  }
  function spawn(board, rng = Math.random) {
    requireBoard(board);
    if (typeof rng !== 'function') throw new TypeError('RNG must be a function.');
    const result = board.slice(), empty = [];
    board.forEach((value, index) => { if (value === 0) empty.push(index); });
    if (!empty.length) return { board: result, spawned: null };
    // First random draw chooses the empty cell uniformly; second chooses 2/4.
    const index = empty[Math.floor(randomUnit(rng) * empty.length)];
    const value = randomUnit(rng) < 0.9 ? 2 : 4;
    result[index] = value;
    return { board: result, spawned: { index, value } };
  }
  function won(board) { requireBoard(board); return board.some(value => value >= 2048); }
  function gameOver(board) {
    requireBoard(board);
    if (board.some(value => value === 0)) return false;
    for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; c++) {
      const i = r * SIZE + c;
      if ((c < SIZE - 1 && board[i] === board[i + 1]) || (r < SIZE - 1 && board[i] === board[i + SIZE])) return false;
    }
    return true;
  }
  function validateState(value) {
    if (!value || typeof value !== 'object' || Array.isArray(value) || value.version !== VERSION || !validBoard(value.board) ||
        !Number.isSafeInteger(value.score) || value.score < 0 || value.score % 4 !== 0 ||
        !Number.isSafeInteger(value.moves) || value.moves < 0 || typeof value.continued !== 'boolean') return null;
    // Strip unknown fields so callers cannot accidentally persist private input or UI data.
    return { version: VERSION, board: value.board.slice(), score: value.score, moves: value.moves, continued: value.continued };
  }
  function newGame(rng = Math.random) {
    const first = spawn(Array(16).fill(0), rng);
    const second = spawn(first.board, rng);
    return { version: VERSION, board: second.board, score: 0, moves: 0, continued: false };
  }
  function turn(value, direction, rng = Math.random) {
    const state = validateState(value);
    if (!state) throw new TypeError('Invalid game state.');
    const movement = move(state.board, direction);
    if (!movement.moved) return { ...movement, state, spawned: null };
    const score = state.score + movement.scoreDelta;
    if (!Number.isSafeInteger(score) || state.moves === Number.MAX_SAFE_INTEGER) throw new RangeError('State counters exceed safe integer range.');
    const addition = spawn(movement.board, rng);
    return { ...movement, board: addition.board.slice(), state: { ...state, board: addition.board, score, moves: state.moves + 1 }, spawned: addition.spawned };
  }
  function loadState(text) {
    if (typeof text !== 'string' || text.length > 8192) return null;
    try { return validateState(JSON.parse(text)); } catch (_) { return null; }
  }
  function serializeState(state) {
    const canonical = validateState(state);
    if (!canonical) throw new TypeError('Invalid game state.');
    return JSON.stringify(canonical);
  }
  return Object.freeze({ SIZE, VERSION, DIRECTIONS, MAX_TILE, validBoard, move, spawn, won, gameOver, validateState, newGame, turn, loadState, serializeState });
});
