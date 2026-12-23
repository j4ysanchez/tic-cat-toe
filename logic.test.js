// Run with: node --test
const test = require('node:test');
const assert = require('node:assert');
const { LINES, other, emptySquares, result, chooseMove } = require('./logic.js');

const board = (text) => [...text].map((c) => ({ c: 'cat', d: 'dog', '-': null })[c]);

test('detects every winning line', () => {
  for (const line of LINES) {
    const b = Array(9).fill(null);
    line.forEach((i) => (b[i] = 'cat'));
    assert.deepStrictEqual(result(b), { winner: 'cat', line });
  }
});

test('detects a draw and an unfinished round', () => {
  assert.strictEqual(result(board('cdccdddcc')).winner, 'draw');
  assert.strictEqual(result(board('cd-------')), null);
});

test('medium wins before it blocks', () => {
  assert.strictEqual(chooseMove(board('cc-dd----'), 'dog', 'medium'), 5);
  assert.strictEqual(chooseMove(board('cc-d-----'), 'dog', 'medium'), 2);
});

test('easy only picks empty squares', () => {
  for (let i = 0; i < 200; i++) {
    const b = board('cd-c-d---');
    assert.ok(emptySquares(b).includes(chooseMove(b, 'cat', 'easy')));
  }
});

// Tries every possible opponent move against every move Hard might choose.
test('hard never loses, moving first or second', () => {
  for (const computer of ['cat', 'dog']) {
    const seen = new Set();
    const play = (b, turn) => {
      const key = b.join() + turn;
      if (seen.has(key)) return;
      seen.add(key);
      const end = result(b);
      if (end) return assert.notStrictEqual(end.winner, other(computer), key);
      let moves = emptySquares(b);
      if (turn === computer) {
        // Varying the random number walks through all of the equally good moves.
        moves = [...new Set(Array.from({ length: 9 }, (_, n) => chooseMove(b, turn, 'hard', () => n / 9)))];
      }
      for (const i of moves) {
        const next = b.slice();
        next[i] = turn;
        play(next, other(turn));
      }
    };
    play(Array(9).fill(null), 'cat');
    play(Array(9).fill(null), 'dog');
  }
});
