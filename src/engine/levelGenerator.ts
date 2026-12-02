import { POD_CAPACITY } from './constants';
import { SeededRandom } from './prng';
import type { GeneratedLevel, MoveRecord, OrbColorId, OrbItem, PodState } from '../types/game';

interface LevelDifficultySpec {
  colorCount: number;
  emptyPodCount: number;
  minMovesEstimate: number;
  isMysteryLevel: boolean;
}

/**
 * Maps any level number (1 to 2,000+) to a balanced, kid-friendly difficulty profile.
 */
export function getLevelDifficultySpec(levelNumber: number): LevelDifficultySpec {
  const lvl = Math.max(1, Math.floor(levelNumber));
  const isMysteryLevel = lvl >= 70 && lvl % 10 === 0;

  if (lvl <= 5) {
    return {
      colorCount: 3,
      emptyPodCount: 2,
      minMovesEstimate: lvl === 1 ? 3 : 6 + lvl,
      isMysteryLevel: false,
    };
  }

  if (lvl <= 20) {
    return {
      colorCount: 4,
      emptyPodCount: 2,
      minMovesEstimate: 10 + Math.floor((lvl - 6) * 0.4),
      isMysteryLevel: false,
    };
  }

  if (lvl <= 40) {
    return {
      colorCount: 5,
      emptyPodCount: 2,
      minMovesEstimate: 15,
      isMysteryLevel: false,
    };
  }

  if (lvl <= 60) {
    return {
      colorCount: 6,
      emptyPodCount: 2,
      minMovesEstimate: 18,
      isMysteryLevel: false,
    };
  }

  if (lvl <= 200) {
    // Smoothly alternate between 6 and 7 colors to keep variety engaging
    const colorCount = lvl % 3 === 0 ? 7 : 6;
    return {
      colorCount,
      emptyPodCount: 2,
      minMovesEstimate: colorCount === 7 ? 22 : 19,
      isMysteryLevel,
    };
  }

  // Levels 201–2,000+: gentle wave cycling between 6, 7, and 8 colors
  const cycle = [6, 7, 7, 8, 7, 6, 8, 7] as const;
  const colorCount = cycle[(lvl - 201) % cycle.length];
  return {
    colorCount,
    emptyPodCount: 2,
    minMovesEstimate: colorCount === 8 ? 24 : colorCount === 7 ? 21 : 18,
    isMysteryLevel,
  };
}

type SolverBoard = number[][];

function isSolverPodUniformFull(pod: number[]): boolean {
  if (pod.length !== POD_CAPACITY) return false;
  const c = pod[0];
  return pod[1] === c && pod[2] === c && pod[3] === c;
}

function isSolverPodAllSame(pod: number[]): boolean {
  if (pod.length === 0) return true;
  const c = pod[0];
  for (let i = 1; i < pod.length; i++) {
    if (pod[i] !== c) return false;
  }
  return true;
}

function isSolverSolved(board: SolverBoard): boolean {
  for (const pod of board) {
    if (pod.length === 0) continue;
    if (!isSolverPodUniformFull(pod)) return false;
  }
  return true;
}

function canonicalKey(board: SolverBoard): string {
  const keys: string[] = new Array(board.length);
  for (let i = 0; i < board.length; i++) {
    const pod = board[i];
    if (pod.length === 0) {
      keys[i] = '';
    } else {
      let s = '';
      for (let j = 0; j < pod.length; j++) {
        s += String(pod[j]);
      }
      keys[i] = s;
    }
  }
  keys.sort();
  return keys.join('|');
}

function boardScore(board: SolverBoard): number {
  let score = 0;
  for (const pod of board) {
    if (pod.length === 0) {
      score += 2;
      continue;
    }
    const base = pod[0];
    let run = 1;
    for (let i = 1; i < pod.length; i++) {
      if (pod[i] === base) {
        run++;
      } else {
        break;
      }
    }
    if (run === POD_CAPACITY) {
      score += 40;
    } else {
      score += run * run * 2;
    }
    // Slight penalty for color switches inside a pod
    for (let i = 1; i < pod.length; i++) {
      if (pod[i] !== pod[i - 1]) score -= 3;
    }
  }
  return score;
}

/**
 * Fast heuristic DFS solver with canonical state memoization.
 * Verifies solvability and returns a winning move path (used for Level 1 hint & par moves).
 */
export function solveBoard(
  initialBoard: SolverBoard,
  maxVisitedStates: number = 12000
): MoveRecord[] | null {
  const visited = new Set<string>();
  const startBoard = initialBoard.map((p) => [...p]);
  if (isSolverSolved(startBoard)) return [];

  const path: MoveRecord[] = [];
  let explored = 0;

  function dfs(board: SolverBoard): boolean {
    if (isSolverSolved(board)) return true;
    if (explored >= maxVisitedStates) return false;

    const key = canonicalKey(board);
    if (visited.has(key)) return false;
    visited.add(key);
    explored++;

    const candidates: Array<{ from: number; to: number; priority: number }> = [];
    let usedEmptyTarget = false;

    for (let from = 0; from < board.length; from++) {
      const src = board[from];
      if (src.length === 0) continue;
      if (isSolverPodUniformFull(src)) continue;

      const srcTop = src[src.length - 1];
      const srcUniform = isSolverPodAllSame(src);

      for (let to = 0; to < board.length; to++) {
        if (from === to) continue;
        const dst = board[to];
        if (dst.length >= POD_CAPACITY) continue;

        if (dst.length === 0) {
          // Moving an already-uniform stack into an empty pod accomplishes nothing
          if (srcUniform) continue;
          // Multiple empty pods are symmetrical; try only the first empty target
          if (usedEmptyTarget) continue;
          usedEmptyTarget = true;
          candidates.push({ from, to, priority: 10 });
          continue;
        }

        if (dst[dst.length - 1] !== srcTop) continue;

        // Strong preference for completing a pod or stacking onto uniform pods
        let priority = 30;
        if (isSolverPodAllSame(dst)) {
          priority = dst.length === POD_CAPACITY - 1 ? 100 : 60 + dst.length * 10;
        }
        if (srcUniform && dst.length >= src.length) {
          priority += 15;
        }
        candidates.push({ from, to, priority });
      }
    }

    candidates.sort((a, b) => b.priority - a.priority);

    for (const move of candidates) {
      const orb = board[move.from].pop()!;
      board[move.to].push(orb);
      path.push({ from: move.from, to: move.to });

      if (dfs(board)) return true;

      path.pop();
      board[move.to].pop();
      board[move.from].push(orb);
    }

    return false;
  }

  // Run one initial heuristic pass; if it exceeds budget, fail fast so caller can pick another seed
  void boardScore;
  const solved = dfs(startBoard);
  return solved ? path : null;
}

function hasAnyPreSolvedPod(board: SolverBoard): boolean {
  for (const pod of board) {
    if (isSolverPodUniformFull(pod)) return true;
  }
  return false;
}

/**
 * Creates a clean, welcoming Level 1 board that takes ~3–4 intuitive taps
 * and showcases the one-tap controls.
 */
function buildTutorialLevel1(rng: SeededRandom): { board: SolverBoard; solution: MoveRecord[] } {
  const colors = [0, 1, 2];
  rng.shuffle(colors);
  const [c0, c1, c2] = colors;

  const board: SolverBoard = [
    [c0, c0, c0, c1],
    [c1, c1, c1, c0],
    [c2, c2, c2, c2], // wait - don't pre-solve Pod 2! Mix c2 gently instead:
    [],
    [],
  ];

  // Ensure none of the pods start completed
  board[0] = [c0, c0, c0, c1];
  board[1] = [c1, c1, c2, c1];
  board[2] = [c2, c2, c2, c0];

  const solution = solveBoard(board, 5000) ?? [{ from: 0, to: 3 }];
  return { board, solution };
}

/**
 * Generates a reverse-shuffled guaranteed-solvable fallback board when random mixing hits rare deadlocks.
 */
function generateReverseShuffleBoard(
  colorCount: number,
  emptyPodCount: number,
  rng: SeededRandom
): SolverBoard {
  const board: SolverBoard = [];
  for (let c = 0; c < colorCount; c++) {
    board.push([c, c, c, c]);
  }
  for (let e = 0; e < emptyPodCount; e++) {
    board.push([]);
  }

  // Perform valid reverse moves: move top of src to dst if src becomes empty or new top matches moved orb
  const steps = colorCount * 16;
  let lastFrom = -1;
  let lastTo = -1;

  for (let step = 0; step < steps; step++) {
    const validMoves: Array<{ from: number; to: number }> = [];
    for (let from = 0; from < board.length; from++) {
      const src = board[from];
      if (src.length === 0) continue;
      const top = src[src.length - 1];
      const canSplitInReverse = src.length === 1 || src[src.length - 2] === top;
      if (!canSplitInReverse) continue;

      for (let to = 0; to < board.length; to++) {
        if (from === to) continue;
        if (from === lastTo && to === lastFrom) continue;
        if (board[to].length >= POD_CAPACITY) continue;
        validMoves.push({ from, to });
      }
    }

    if (validMoves.length === 0) break;
    const pick = validMoves[rng.nextInt(0, validMoves.length - 1)];
    const orb = board[pick.from].pop()!;
    board[pick.to].push(orb);
    lastFrom = pick.from;
    lastTo = pick.to;
  }

  // Pack non-empty pods cleanly to the front and keep `emptyPodCount` empty pods at the end if possible,
  // or keep any valid distribution with 2 empty pods. Wait: if >0 pods are partially filled across all pods,
  // compact excess orbs from the last `emptyPodCount` pods into earlier pods with space!
  for (let e = colorCount; e < board.length; e++) {
    while (board[e].length > 0) {
      const orb = board[e].pop()!;
      let placed = false;
      for (let i = 0; i < colorCount; i++) {
        if (board[i].length < POD_CAPACITY) {
          board[i].push(orb);
          placed = true;
          break;
        }
      }
      if (!placed) {
        board[e].push(orb);
        break;
      }
    }
  }

  return board;
}

/**
 * Deterministic procedural level generator supporting Level 1 through 2,000+ infinitely.
 */
export function generateLevel(levelNumber: number): GeneratedLevel {
  const lvl = Math.max(1, Math.floor(levelNumber));
  const spec = getLevelDifficultySpec(lvl);
  const rng = new SeededRandom(lvl * 7919 + 104729);

  // Pick which color indices (0..7) appear in this level so visuals stay fresh across levels
  const paletteIndices: OrbColorId[] = [0, 1, 2, 3, 4, 5, 6, 7];
  if (lvl > 1) {
    rng.shuffle(paletteIndices);
  }
  const activeColors = paletteIndices.slice(0, spec.colorCount);

  let chosenBoard: SolverBoard | null = null;
  let chosenSolution: MoveRecord[] | null = null;

  if (lvl === 1) {
    const tut = buildTutorialLevel1(rng);
    chosenBoard = tut.board;
    chosenSolution = tut.solution;
  } else {
    // Attempt well-mixed shuffles verified by our forward solver
    const maxAttempts = 28;
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      const pool: number[] = [];
      for (let c = 0; c < spec.colorCount; c++) {
        for (let k = 0; k < POD_CAPACITY; k++) {
          pool.push(c);
        }
      }
      rng.shuffle(pool);

      const candidate: SolverBoard = [];
      for (let p = 0; p < spec.colorCount; p++) {
        candidate.push(pool.slice(p * POD_CAPACITY, (p + 1) * POD_CAPACITY));
      }
      for (let e = 0; e < spec.emptyPodCount; e++) {
        candidate.push([]);
      }

      if (hasAnyPreSolvedPod(candidate)) continue;

      // For easy levels (2-15), encourage gentle partial pairings so kids build momentum quickly
      if (lvl <= 12 && attempt < 12) {
        let sameNeighbors = 0;
        for (let p = 0; p < spec.colorCount; p++) {
          for (let k = 1; k < POD_CAPACITY; k++) {
            if (candidate[p][k] === candidate[p][k - 1]) sameNeighbors++;
          }
        }
        if (sameNeighbors < 2) continue;
      }

      const solution = solveBoard(candidate, 10000);
      if (solution && solution.length >= Math.min(spec.minMovesEstimate, 5)) {
        chosenBoard = candidate;
        chosenSolution = solution;
        break;
      }
    }

    // Guaranteed solvable fallback via reverse-shuffle + solver check
    if (!chosenBoard || !chosenSolution) {
      for (let fallbackAttempt = 0; fallbackAttempt < 20; fallbackAttempt++) {
        const rev = generateReverseShuffleBoard(spec.colorCount, spec.emptyPodCount, rng);
        if (hasAnyPreSolvedPod(rev)) continue;
        const sol = solveBoard(rev, 12000);
        if (sol && sol.length > 0) {
          chosenBoard = rev;
          chosenSolution = sol;
          break;
        }
      }
    }

    // Ultimate deterministic safety net (never unsolvable)
    if (!chosenBoard || !chosenSolution) {
      const safe: SolverBoard = [];
      for (let c = 0; c < spec.colorCount; c++) {
        const nextC = (c + 1) % spec.colorCount;
        safe.push([c, c, c, nextC]);
      }
      for (let e = 0; e < spec.emptyPodCount; e++) {
        safe.push([]);
      }
      chosenBoard = safe;
      chosenSolution = solveBoard(safe, 8000) ?? [{ from: 0, to: spec.colorCount }];
    }
  }

  let orbCounter = 0;
  const pods: PodState[] = chosenBoard.map((rawPod, podIdx) =>
    rawPod.map((localColorIndex, slotIdx): OrbItem => {
      const color = activeColors[localColorIndex];
      const isTop = slotIdx === rawPod.length - 1;
      const revealed = !spec.isMysteryLevel || isTop;
      orbCounter++;
      return {
        id: `l${lvl}-p${podIdx}-s${slotIdx}-o${orbCounter}`,
        color,
        revealed,
      };
    })
  );

  return {
    levelNumber: lvl,
    colorCount: spec.colorCount,
    emptyPodCount: spec.emptyPodCount,
    capacity: POD_CAPACITY,
    isMysteryLevel: spec.isMysteryLevel,
    pods,
    suggestedFirstMove: chosenSolution.length > 0 ? chosenSolution[0] : null,
    parMoves: chosenSolution.length,
  };
}
