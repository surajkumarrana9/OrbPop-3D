import { POD_CAPACITY } from './constants';
import type { OrbItem, PodState } from '../types/game';

/** Returns true when a pod holds exactly 4 orbs of the same color. */
export function isPodCompleted(pod: PodState, capacity: number = POD_CAPACITY): boolean {
  if (pod.length !== capacity) return false;
  const firstColor = pod[0].color;
  for (let i = 1; i < pod.length; i++) {
    if (pod[i].color !== firstColor) return false;
  }
  return true;
}

/** Returns true when every pod is either empty or completed with 4 matching orbs. */
export function isBoardSolved(pods: PodState[], capacity: number = POD_CAPACITY): boolean {
  let hasAtLeastOneCompleted = false;
  for (const pod of pods) {
    if (pod.length === 0) continue;
    if (!isPodCompleted(pod, capacity)) return false;
    hasAtLeastOneCompleted = true;
  }
  return hasAtLeastOneCompleted;
}

/** Checks if moving the top orb from `fromIdx` to `toIdx` is legal under kid-friendly rules. */
export function canMoveOrb(
  pods: PodState[],
  fromIdx: number,
  toIdx: number,
  capacity: number = POD_CAPACITY
): boolean {
  if (fromIdx === toIdx) return false;
  if (fromIdx < 0 || fromIdx >= pods.length) return false;
  if (toIdx < 0 || toIdx >= pods.length) return false;

  const source = pods[fromIdx];
  const target = pods[toIdx];

  if (source.length === 0) return false;
  if (isPodCompleted(source, capacity)) return false;
  if (target.length >= capacity) return false;

  if (target.length === 0) return true;

  const topSource = source[source.length - 1];
  const topTarget = target[target.length - 1];
  return topSource.color === topTarget.color;
}

/** Clones pod states deeply so undo snapshots remain immutable. */
export function clonePods(pods: PodState[]): PodState[] {
  return pods.map((pod) => pod.map((orb) => ({ ...orb })));
}

/**
 * Applies a legal move on a cloned board and reveals the newly exposed top orb
 * (important for Mystery Orb levels).
 */
export function applyOrbMove(
  pods: PodState[],
  fromIdx: number,
  toIdx: number,
  capacity: number = POD_CAPACITY
): { nextPods: PodState[]; movedOrb: OrbItem; completedTarget: boolean; revealedPodIdx: number | null } | null {
  if (!canMoveOrb(pods, fromIdx, toIdx, capacity)) return null;

  const nextPods = clonePods(pods);
  const movedOrb = nextPods[fromIdx].pop();
  if (!movedOrb) return null;

  movedOrb.revealed = true;
  nextPods[toIdx].push(movedOrb);

  let revealedPodIdx: number | null = null;
  const srcAfter = nextPods[fromIdx];
  if (srcAfter.length > 0) {
    const newTop = srcAfter[srcAfter.length - 1];
    if (!newTop.revealed) {
      newTop.revealed = true;
      revealedPodIdx = fromIdx;
    }
  }

  const completedTarget = isPodCompleted(nextPods[toIdx], capacity);
  return { nextPods, movedOrb, completedTarget, revealedPodIdx };
}

/** Counts how many pods are currently completed. */
export function countCompletedPods(pods: PodState[], capacity: number = POD_CAPACITY): number {
  let count = 0;
  for (const pod of pods) {
    if (isPodCompleted(pod, capacity)) count++;
  }
  return count;
}

/** Returns true if at least one legal move exists on the current board. */
export function hasAnyLegalMove(pods: PodState[], capacity: number = POD_CAPACITY): boolean {
  for (let i = 0; i < pods.length; i++) {
    for (let j = 0; j < pods.length; j++) {
      if (canMoveOrb(pods, i, j, capacity)) return true;
    }
  }
  return false;
}
