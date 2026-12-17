// test_minimax.js - Automated tests for Tic-Tac-Toe Minimax Algorithm

const WINNING_COMBINATIONS = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8], // Rows
  [0, 3, 6], [1, 4, 7], [2, 5, 8], // Columns
  [0, 4, 8], [2, 4, 6]             // Diagonals
];

function checkWinner(board) {
  for (const combo of WINNING_COMBINATIONS) {
    const [a, b, c] = combo;
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return { winner: board[a], combination: combo };
    }
  }
  if (board.every(cell => cell !== null)) {
    return { winner: 'tie', combination: null };
  }
  return null;
}

function getAvailableMoves(board) {
  const moves = [];
  for (let i = 0; i < 9; i++) {
    if (board[i] === null) moves.push(i);
  }
  return moves;
}

function minimax(board, depth, isMaximizing, aiSymbol, humanSymbol) {
  const result = checkWinner(board);
  if (result) {
    if (result.winner === aiSymbol) return 10 - depth;
    if (result.winner === humanSymbol) return depth - 10;
    if (result.winner === 'tie') return 0;
  }

  const availableMoves = getAvailableMoves(board);

  if (isMaximizing) {
    let maxEval = -Infinity;
    for (const move of availableMoves) {
      board[move] = aiSymbol;
      const evaluation = minimax(board, depth + 1, false, aiSymbol, humanSymbol);
      board[move] = null;
      maxEval = Math.max(maxEval, evaluation);
    }
    return maxEval;
  } else {
    let minEval = Infinity;
    for (const move of availableMoves) {
      board[move] = humanSymbol;
      const evaluation = minimax(board, depth + 1, true, aiSymbol, humanSymbol);
      board[move] = null;
      minEval = Math.min(minEval, evaluation);
    }
    return minEval;
  }
}

function getBestMove(board, aiSymbol, humanSymbol) {
  let bestScore = -Infinity;
  let bestMove = null;
  const availableMoves = getAvailableMoves(board);

  // Optimization: If board is completely empty, center or corner is optimal
  if (availableMoves.length === 9) {
    const openingMoves = [0, 2, 4, 6, 8];
    return openingMoves[Math.floor(Math.random() * openingMoves.length)];
  }

  for (const move of availableMoves) {
    board[move] = aiSymbol;
    const score = minimax(board, 0, false, aiSymbol, humanSymbol);
    board[move] = null;

    if (score > bestScore) {
      bestScore = score;
      bestMove = move;
    }
  }
  return bestMove;
}

function simulateGame(aiGoesFirst) {
  const board = Array(9).fill(null);
  const aiSymbol = aiGoesFirst ? 'X' : 'O';
  const humanSymbol = aiGoesFirst ? 'O' : 'X';
  let currentTurn = 'X';

  while (true) {
    const outcome = checkWinner(board);
    if (outcome) {
      return outcome.winner;
    }

    if (currentTurn === aiSymbol) {
      const move = getBestMove(board, aiSymbol, humanSymbol);
      board[move] = aiSymbol;
    } else {
      // Random player
      const available = getAvailableMoves(board);
      const randomMove = available[Math.floor(Math.random() * available.length)];
      board[randomMove] = humanSymbol;
    }

    currentTurn = currentTurn === 'X' ? 'O' : 'X';
  }
}

function simulateSelfPlay() {
  const board = Array(9).fill(null);
  let currentTurn = 'X';

  while (true) {
    const outcome = checkWinner(board);
    if (outcome) {
      return outcome.winner;
    }

    const aiSymbol = currentTurn;
    const humanSymbol = currentTurn === 'X' ? 'O' : 'X';
    const move = getBestMove(board, aiSymbol, humanSymbol);
    board[move] = aiSymbol;

    currentTurn = currentTurn === 'X' ? 'O' : 'X';
  }
}

console.log('--- Starting Tic-Tac-Toe Minimax AI Verification ---');

// Test 1: AI (X) vs Random (O) - 500 games
let aiFirstWins = 0, aiFirstTies = 0, aiFirstLosses = 0;
const TOTAL_GAMES = 500;
for (let i = 0; i < TOTAL_GAMES; i++) {
  const res = simulateGame(true);
  if (res === 'X') aiFirstWins++;
  else if (res === 'tie') aiFirstTies++;
  else aiFirstLosses++;
}
console.log(`Test 1 [AI as X (1st) vs Random]: Wins: ${aiFirstWins}, Ties: ${aiFirstTies}, Losses: ${aiFirstLosses}`);
if (aiFirstLosses > 0) {
  console.error('FAILED: AI lost as first player!');
  process.exit(1);
}

// Test 2: Random (X) vs AI (O) - 500 games
let aiSecondWins = 0, aiSecondTies = 0, aiSecondLosses = 0;
for (let i = 0; i < TOTAL_GAMES; i++) {
  const res = simulateGame(false);
  if (res === 'O') aiSecondWins++;
  else if (res === 'tie') aiSecondTies++;
  else aiSecondLosses++;
}
console.log(`Test 2 [AI as O (2nd) vs Random]: Wins: ${aiSecondWins}, Ties: ${aiSecondTies}, Losses: ${aiSecondLosses}`);
if (aiSecondLosses > 0) {
  console.error('FAILED: AI lost as second player!');
  process.exit(1);
}

// Test 3: Minimax vs Minimax (Self-Play) - must ALWAYS be tie
const selfPlayResult = simulateSelfPlay();
console.log(`Test 3 [Minimax vs Minimax]: Result = ${selfPlayResult}`);
if (selfPlayResult !== 'tie') {
  console.error('FAILED: Self-play must result in a tie!');
  process.exit(1);
}

console.log('--- All Minimax Tests PASSED with 0 losses! ---');
