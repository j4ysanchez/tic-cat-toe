// Game rules and computer player. No DOM code, so it can also be tested in Node.
(function (root) {
  const LINES = [
    [0, 1, 2], [3, 4, 5], [6, 7, 8], // rows
    [0, 3, 6], [1, 4, 7], [2, 5, 8], // columns
    [0, 4, 8], [2, 4, 6],            // diagonals
  ];

  const other = (player) => (player === 'cat' ? 'dog' : 'cat');

  const emptySquares = (board) =>
    board.map((value, i) => (value ? -1 : i)).filter((i) => i >= 0);

  // Returns { winner, line }, { winner: 'draw' }, or null if the round is still going.
  function result(board) {
    for (const line of LINES) {
      const [a, b, c] = line;
      if (board[a] && board[a] === board[b] && board[a] === board[c]) {
        return { winner: board[a], line };
      }
    }
    return board.every(Boolean) ? { winner: 'draw' } : null;
  }

  const pick = (list, random) => list[Math.floor(random() * list.length)];

  function winningSquare(board, player) {
    return emptySquares(board).find((i) => {
      const next = board.slice();
      next[i] = player;
      return result(next)?.winner === player;
    });
  }

  const memo = new Map();

  // Minimax score from the point of view of `player`, who moves next.
  // Faster wins and slower losses score higher.
  function score(board, player) {
    const end = result(board);
    const free = emptySquares(board).length;
    if (end) return end.winner === 'draw' ? 0 : -(free + 1);

    const key = board.map((v) => (v ? v[0] : '-')).join('') + player;
    if (!memo.has(key)) {
      const scores = emptySquares(board).map((i) => {
        const next = board.slice();
        next[i] = player;
        return -score(next, other(player));
      });
      memo.set(key, Math.max(...scores));
    }
    return memo.get(key);
  }

  function bestSquares(board, player) {
    let best = -Infinity;
    let squares = [];
    for (const i of emptySquares(board)) {
      const next = board.slice();
      next[i] = player;
      const value = -score(next, other(player));
      if (value > best) {
        best = value;
        squares = [i];
      } else if (value === best) {
        squares.push(i);
      }
    }
    return squares;
  }

  function chooseMove(board, player, difficulty, random = Math.random) {
    if (difficulty === 'hard') return pick(bestSquares(board, player), random);
    if (difficulty === 'medium') {
      const win = winningSquare(board, player);
      if (win !== undefined) return win;
      const block = winningSquare(board, other(player));
      if (block !== undefined) return block;
    }
    return pick(emptySquares(board), random);
  }

  const api = { LINES, other, emptySquares, result, chooseMove };
  if (typeof module !== 'undefined') module.exports = api;
  else root.Logic = api;
})(this);
