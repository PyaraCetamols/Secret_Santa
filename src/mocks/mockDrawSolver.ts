import type { Restriction } from '../types';

export interface SolverResult {
  ok: boolean;
  assignments?: Map<string, string>;
  reason?: string;
}

/**
 * Simulates the backend Secret Santa matching engine.
 * Finds a complete directed bijection (each user gives to 1, receives from 1)
 * with no self-assignments and no forbidden directed edges (A -> B blocked).
 * Uses minimum-remaining-values (MRV) backtracking with randomized tie-breaking.
 */
export function solveSecretSantaMatching(
  participantUserIds: string[],
  restrictions: Restriction[],
  existingAssignments?: Map<string, string>,
  preferPreserveExisting = false
): SolverResult {
  const n = participantUserIds.length;
  if (n < 3) {
    return { ok: false, reason: 'At least three participants are required for a Secret Santa draw.' };
  }

  const blockedBy = new Map<string, Set<string>>();
  for (const uid of participantUserIds) {
    blockedBy.set(uid, new Set([uid])); // never draw yourself
  }
  for (const r of restrictions) {
    const set = blockedBy.get(r.blockerUserId);
    if (set) {
      set.add(r.blockedUserId);
    }
  }

  // Build candidate recipient lists for each giver
  const candidates = new Map<string, string[]>();
  for (const giver of participantUserIds) {
    const blocked = blockedBy.get(giver)!;
    const valid = participantUserIds.filter((rec) => !blocked.has(rec));
    if (valid.length === 0) {
      return {
        ok: false,
        reason: 'Restrictions leave at least one participant with no eligible recipient.',
      };
    }
    // Shuffle for randomness
    for (let i = valid.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [valid[i], valid[j]] = [valid[j], valid[i]];
    }
    // If repairing after withdrawal, prioritize existing recipient to preserve unaffected pairs
    if (preferPreserveExisting && existingAssignments?.has(giver)) {
      const prev = existingAssignments.get(giver)!;
      const idx = valid.indexOf(prev);
      if (idx > 0) {
        valid.splice(idx, 1);
        valid.unshift(prev);
      }
    }
    candidates.set(giver, valid);
  }

  // Quick check: every participant must also be receivable by at least 1 giver
  for (const rec of participantUserIds) {
    const canReceiveFromSomeone = participantUserIds.some(
      (giver) => !blockedBy.get(giver)!.has(rec)
    );
    if (!canReceiveFromSomeone) {
      return {
        ok: false,
        reason: 'Restrictions prevent one or more participants from receiving a gift.',
      };
    }
  }

  // Order givers by fewest valid candidates first (MRV)
  const orderedGivers = [...participantUserIds].sort(
    (a, b) => candidates.get(a)!.length - candidates.get(b)!.length
  );

  const usedRecipients = new Set<string>();
  const result = new Map<string, string>();
  let steps = 0;
  const maxSteps = 50000;

  function backtrack(idx: number): boolean {
    if (idx === orderedGivers.length) {
      return true;
    }
    if (++steps > maxSteps) return false;

    const giver = orderedGivers[idx];
    const choices = candidates.get(giver)!;
    for (const rec of choices) {
      if (usedRecipients.has(rec)) continue;
      usedRecipients.add(rec);
      result.set(giver, rec);
      if (backtrack(idx + 1)) {
        return true;
      }
      result.delete(giver);
      usedRecipients.delete(rec);
    }
    return false;
  }

  if (!backtrack(0)) {
    return {
      ok: false,
      reason: 'No valid matching exists that satisfies all current restrictions.',
    };
  }

  return { ok: true, assignments: result };
}
