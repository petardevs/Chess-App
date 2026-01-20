const grids = document.querySelectorAll(".grid-item");
const progressWhiteEl = document.getElementById("progress-white");
const progressBlackEl = document.getElementById("progress-black");
const promotionModal = document.getElementById("promotion-modal");
const promotionButtons = document.querySelectorAll(".promo-btn");

const boardCells = [];
const state = {
   board: [],
   turn: "w",
   selected: null,
   legalMoves: [],
   enPassant: null,
   gameOver: false,
   awaitingPromotion: false
};

for (let i = 0; i < 8; i++) {
   boardCells[i] = [];
   for (let j = 0; j < 8; j++) {
      const cell = grids[i * 8 + j];
      cell.dataset.row = i;
      cell.dataset.col = j;
      boardCells[i][j] = cell;
   }
}

function createPiece(color, type) {
   return { color, type, moved: false };
}

function createInitialBoard() {
   const board = Array.from({ length: 8 }, () => Array(8).fill(null));

   for (let j = 0; j < 8; j++) {
      board[6][j] = createPiece("w", "p");
      board[1][j] = createPiece("b", "p");
   }

   board[7][0] = createPiece("w", "r");
   board[7][7] = createPiece("w", "r");
   board[0][0] = createPiece("b", "r");
   board[0][7] = createPiece("b", "r");

   board[7][1] = createPiece("w", "n");
   board[7][6] = createPiece("w", "n");
   board[0][1] = createPiece("b", "n");
   board[0][6] = createPiece("b", "n");

   board[7][2] = createPiece("w", "b");
   board[7][5] = createPiece("w", "b");
   board[0][2] = createPiece("b", "b");
   board[0][5] = createPiece("b", "b");

   board[7][3] = createPiece("w", "q");
   board[0][3] = createPiece("b", "q");

   board[7][4] = createPiece("w", "k");
   board[0][4] = createPiece("b", "k");

   return board;
}

function renderBoard() {
   for (let i = 0; i < 8; i++) {
      for (let j = 0; j < 8; j++) {
         const cell = boardCells[i][j];
         const piece = state.board[i][j];
         cell.innerHTML = "";
         if (!piece) continue;

         const pieceEl = document.createElement("div");
         pieceEl.className = `piece ${piece.color}${piece.type}`;

         const img = document.createElement("img");
         img.className = "piece-img";
         img.src = `assets/img/pieces/${piece.color}${piece.type}.png`;
         img.alt = `${piece.color}${piece.type}`;

         pieceEl.appendChild(img);
         cell.appendChild(pieceEl);
      }
   }
}

function isInside(row, col) {
   return row >= 0 && row < 8 && col >= 0 && col < 8;
}

function clearHighlights() {
   grids.forEach(cell => {
      cell.classList.remove("move-highlight");
      cell.classList.remove("capture-highlight");
   });
}

function addHighlight(row, col, isCapture) {
   const cell = boardCells[row][col];
   if (isCapture) {
      cell.classList.add("capture-highlight");
   } else {
      cell.classList.add("move-highlight");
   }
}

function isSquareAttacked(board, row, col, byColor) {
   const pawnDir = byColor === "w" ? -1 : 1;
   const pawnRow = row - pawnDir;

   if (isInside(pawnRow, col - 1)) {
      const piece = board[pawnRow][col - 1];
      if (piece && piece.color === byColor && piece.type === "p") return true;
   }
   if (isInside(pawnRow, col + 1)) {
      const piece = board[pawnRow][col + 1];
      if (piece && piece.color === byColor && piece.type === "p") return true;
   }

   const knightJumps = [[2, 1], [2, -1], [-2, 1], [-2, -1], [1, 2], [1, -2], [-1, 2], [-1, -2]];
   for (const [dr, dc] of knightJumps) {
      const r = row + dr;
      const c = col + dc;
      if (!isInside(r, c)) continue;
      const piece = board[r][c];
      if (piece && piece.color === byColor && piece.type === "n") return true;
   }

   const kingSteps = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
   for (const [dr, dc] of kingSteps) {
      const r = row + dr;
      const c = col + dc;
      if (!isInside(r, c)) continue;
      const piece = board[r][c];
      if (piece && piece.color === byColor && piece.type === "k") return true;
   }

   const rookDirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
   for (const [dr, dc] of rookDirs) {
      let r = row + dr;
      let c = col + dc;
      while (isInside(r, c)) {
         const piece = board[r][c];
         if (piece) {
            if (piece.color === byColor && (piece.type === "r" || piece.type === "q")) return true;
            break;
         }
         r += dr;
         c += dc;
      }
   }

   const bishopDirs = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
   for (const [dr, dc] of bishopDirs) {
      let r = row + dr;
      let c = col + dc;
      while (isInside(r, c)) {
         const piece = board[r][c];
         if (piece) {
            if (piece.color === byColor && (piece.type === "b" || piece.type === "q")) return true;
            break;
         }
         r += dr;
         c += dc;
      }
   }

   return false;
}

function findKing(board, color) {
   for (let i = 0; i < 8; i++) {
      for (let j = 0; j < 8; j++) {
         const piece = board[i][j];
         if (piece && piece.color === color && piece.type === "k") {
            return { row: i, col: j };
         }
      }
   }
   return null;
}

function isInCheck(board, color) {
   const king = findKing(board, color);
   if (!king) return false;
   const opponent = color === "w" ? "b" : "w";
   return isSquareAttacked(board, king.row, king.col, opponent);
}

function addLinearMoves(board, row, col, color, deltas, moves) {
   deltas.forEach(([dr, dc]) => {
      let r = row + dr;
      let c = col + dc;
      while (isInside(r, c)) {
         const target = board[r][c];
         if (!target) {
            moves.push({ row: r, col: c, capture: false });
         } else {
            if (target.color !== color) {
               moves.push({ row: r, col: c, capture: true });
            }
            break;
         }
         r += dr;
         c += dc;
      }
   });
}

function canCastle(board, color, side) {
   const row = color === "w" ? 7 : 0;
   const king = board[row][4];
   if (!king || king.type !== "k" || king.moved) return false;

   if (side === "k") {
      const rook = board[row][7];
      if (!rook || rook.type !== "r" || rook.moved) return false;
      if (board[row][5] || board[row][6]) return false;
      if (isInCheck(board, color)) return false;
      const opponent = color === "w" ? "b" : "w";
      if (isSquareAttacked(board, row, 5, opponent)) return false;
      if (isSquareAttacked(board, row, 6, opponent)) return false;
      return true;
   }

   const rook = board[row][0];
   if (!rook || rook.type !== "r" || rook.moved) return false;
   if (board[row][1] || board[row][2] || board[row][3]) return false;
   if (isInCheck(board, color)) return false;
   const opponent = color === "w" ? "b" : "w";
   if (isSquareAttacked(board, row, 3, opponent)) return false;
   if (isSquareAttacked(board, row, 2, opponent)) return false;
   return true;
}

function getPseudoMoves(board, row, col, piece, enPassant) {
   const moves = [];
   const color = piece.color;

   if (piece.type === "p") {
      const dir = color === "w" ? -1 : 1;
      const startRow = color === "w" ? 6 : 1;
      const oneRow = row + dir;
      if (isInside(oneRow, col) && !board[oneRow][col]) {
         moves.push({ row: oneRow, col, capture: false });
         const twoRow = row + dir * 2;
         if (row === startRow && !board[twoRow][col]) {
            moves.push({ row: twoRow, col, capture: false, doublePawn: true });
         }
      }

      [-1, 1].forEach(dc => {
         const r = row + dir;
         const c = col + dc;
         if (!isInside(r, c)) return;
         const target = board[r][c];
         if (target && target.color !== color) {
            moves.push({ row: r, col: c, capture: true });
         }
      });

      if (enPassant && enPassant.color === color) {
         if (row + dir === enPassant.row && Math.abs(col - enPassant.col) === 1) {
            moves.push({
               row: enPassant.row,
               col: enPassant.col,
               capture: true,
               enPassant: true,
               captureRow: enPassant.pawnRow,
               captureCol: enPassant.pawnCol
            });
         }
      }
   }

   if (piece.type === "r") {
      addLinearMoves(board, row, col, color, [[1, 0], [-1, 0], [0, 1], [0, -1]], moves);
   }

   if (piece.type === "b") {
      addLinearMoves(board, row, col, color, [[1, 1], [1, -1], [-1, 1], [-1, -1]], moves);
   }

   if (piece.type === "q") {
      addLinearMoves(board, row, col, color, [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]], moves);
   }

   if (piece.type === "n") {
      const jumps = [[2, 1], [2, -1], [-2, 1], [-2, -1], [1, 2], [1, -2], [-1, 2], [-1, -2]];
      jumps.forEach(([dr, dc]) => {
         const r = row + dr;
         const c = col + dc;
         if (!isInside(r, c)) return;
         const target = board[r][c];
         if (!target) {
            moves.push({ row: r, col: c, capture: false });
         } else if (target.color !== color) {
            moves.push({ row: r, col: c, capture: true });
         }
      });
   }

   if (piece.type === "k") {
      const steps = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
      steps.forEach(([dr, dc]) => {
         const r = row + dr;
         const c = col + dc;
         if (!isInside(r, c)) return;
         const target = board[r][c];
         if (!target) {
            moves.push({ row: r, col: c, capture: false });
         } else if (target.color !== color) {
            moves.push({ row: r, col: c, capture: true });
         }
      });

      if (canCastle(board, color, "k")) {
         moves.push({ row, col: 6, capture: false, castle: "k" });
      }
      if (canCastle(board, color, "q")) {
         moves.push({ row, col: 2, capture: false, castle: "q" });
      }
   }

   return moves;
}

function cloneBoard(board) {
   return board.map(row => row.map(piece => (piece ? { ...piece } : null)));
}

function applyMoveToBoard(board, move) {
   const newBoard = cloneBoard(board);
   const piece = newBoard[move.from.row][move.from.col];
   newBoard[move.from.row][move.from.col] = null;

   if (move.enPassant) {
      newBoard[move.captureRow][move.captureCol] = null;
   }

   if (move.castle) {
      const row = move.from.row;
      if (move.castle === "k") {
         const rook = newBoard[row][7];
         newBoard[row][7] = null;
         newBoard[row][5] = rook;
         if (rook) rook.moved = true;
      } else {
         const rook = newBoard[row][0];
         newBoard[row][0] = null;
         newBoard[row][3] = rook;
         if (rook) rook.moved = true;
      }
   }

   if (piece) piece.moved = true;
   if (piece) newBoard[move.to.row][move.to.col] = piece;

   if (move.promotion) {
      newBoard[move.to.row][move.to.col] = { color: piece.color, type: move.promotion, moved: true };
   }

   return newBoard;
}

function getLegalMovesForPiece(row, col) {
   const piece = state.board[row][col];
   if (!piece) return [];
   const pseudoMoves = getPseudoMoves(state.board, row, col, piece, state.enPassant);
   const legal = [];

   pseudoMoves.forEach(move => {
      const moveData = {
         from: { row, col },
         to: { row: move.row, col: move.col },
         capture: move.capture,
         enPassant: move.enPassant || false,
         captureRow: move.captureRow,
         captureCol: move.captureCol,
         castle: move.castle || null,
         doublePawn: move.doublePawn || false
      };
      const nextBoard = applyMoveToBoard(state.board, moveData);
      if (!isInCheck(nextBoard, piece.color)) {
         legal.push(moveData);
      }
   });

   return legal;
}

function showMovesForSelection() {
   clearHighlights();
   if (!state.selected) return;
   state.legalMoves.forEach(move => {
      addHighlight(move.to.row, move.to.col, move.capture || move.enPassant);
   });
}

function isHighlighted(row, col) {
   return boardCells[row][col].classList.contains("move-highlight") || boardCells[row][col].classList.contains("capture-highlight");
}

function openPromotionModal(color) {
   promotionButtons.forEach(btn => {
      const type = btn.dataset.piece;
      let img = btn.querySelector("img");
      if (!img) {
         img = document.createElement("img");
         btn.appendChild(img);
      }
      img.src = `assets/img/pieces/${color}${type}.png`;
      img.alt = `${color}${type}`;
   });

   promotionModal.classList.remove("hidden");

   return new Promise(resolve => {
      state.awaitingPromotion = true;
      promotionButtons.forEach(btn => {
         btn.onclick = () => {
            const choice = btn.dataset.piece;
            promotionModal.classList.add("hidden");
            state.awaitingPromotion = false;
            resolve(choice);
         };
      });
   });
}

function updateProgressBar() {
   const values = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
   let white = 0;
   let black = 0;

   for (let i = 0; i < 8; i++) {
      for (let j = 0; j < 8; j++) {
         const piece = state.board[i][j];
         if (!piece) continue;
         const value = values[piece.type] || 0;
         if (piece.color === "w") white += value;
         if (piece.color === "b") black += value;
      }
   }

   const total = white + black;
   if (total === 0) {
      progressWhiteEl.style.flex = "1";
      progressBlackEl.style.flex = "1";
      return;
   }

   progressWhiteEl.style.flex = String(white / total);
   progressBlackEl.style.flex = String(black / total);
}

function hasAnyLegalMoves(color) {
   for (let i = 0; i < 8; i++) {
      for (let j = 0; j < 8; j++) {
         const piece = state.board[i][j];
         if (!piece || piece.color !== color) continue;
         const moves = getLegalMovesForPiece(i, j);
         if (moves.length > 0) return true;
      }
   }
   return false;
}

function handleGameEndIfNeeded() {
   const colorToMove = state.turn;
   const noMoves = !hasAnyLegalMoves(colorToMove);
   if (!noMoves) return;

   if (isInCheck(state.board, colorToMove)) {
      const winner = colorToMove === "w" ? "Black" : "White";
      alert(`Winner: ${winner}`);
   } else {
      alert("Draw: stalemate");
   }
   state.gameOver = true;
}

async function performMove(move) {
   const piece = state.board[move.from.row][move.from.col];
   if (!piece) return;

   state.board = applyMoveToBoard(state.board, move);

   const isPawn = piece.type === "p";
   const lastRank = piece.color === "w" ? 0 : 7;
   if (isPawn && move.to.row === lastRank) {
      const promotion = await openPromotionModal(piece.color);
      state.board[move.to.row][move.to.col] = { color: piece.color, type: promotion, moved: true };
   }

   if (isPawn && move.doublePawn) {
      const dir = piece.color === "w" ? -1 : 1;
      state.enPassant = {
         row: move.from.row + dir,
         col: move.from.col,
         pawnRow: move.to.row,
         pawnCol: move.to.col,
         color: piece.color === "w" ? "b" : "w"
      };
   } else {
      state.enPassant = null;
   }

   clearHighlights();
   state.selected = null;
   state.legalMoves = [];

   state.turn = state.turn === "w" ? "b" : "w";

   renderBoard();
   updateProgressBar();
   handleGameEndIfNeeded();
}

function selectPiece(row, col) {
   const piece = state.board[row][col];
   if (!piece || piece.color !== state.turn) return;
   state.selected = { row, col };
   state.legalMoves = getLegalMovesForPiece(row, col);
   showMovesForSelection();
}

function handleCellClick(cell) {
   if (state.gameOver || state.awaitingPromotion) return;

   const row = Number(cell.dataset.row);
   const col = Number(cell.dataset.col);
   const piece = state.board[row][col];

   if (state.selected && isHighlighted(row, col)) {
      const move = state.legalMoves.find(m => m.to.row === row && m.to.col === col);
      if (move) {
         performMove(move);
      }
      return;
   }

   if (piece && piece.color === state.turn) {
      selectPiece(row, col);
      return;
   }

   state.selected = null;
   state.legalMoves = [];
   clearHighlights();
}

state.board = createInitialBoard();
renderBoard();
updateProgressBar();

grids.forEach(cell => {
   cell.addEventListener("click", () => handleCellClick(cell));
});
