import type { RestrictionRecord } from './types';

export interface SolverResult {
  ok: boolean;
  assignments?: Map<string, string>;
  reason?: string;
}

/**
 * Authoritative backend Secret Santa matching engine.
 * Finds a complete directed bijection (each active user gives to 1 and receives from 1)
 * with zero self-assignments and zero blocked directed edges (blocker -> blocked).
 * Uses Minimum Remaining Values (MRV) backtracking with randomized tie-breaking,
 * and supports minimal-change repair by prioritizing existing recipients first.
 */
export function solveSecretSantaMatching(
  participantUserIds: string[],
  restrictions: Pick<RestrictionRecord, 'blockerUserId' | 'blockedUserId'>[],
  existingAssignments?: Map<string, string>,
  preferPreserveExisting = false
): SolverResult {
  const uniqueIds = Array.from(new Set(participantUserIds));
  if (uniqueIds.length !== participantUserIds.length) {
    return { ok: false, reason: 'Duplicate participants detected in draw pool.' };
  }
  if (uniqueIds.length < 3) {
    return {
      ok: false,
      reason: 'At least three participants are required for a Secret Santa draw.',
    };
  }

  const participantSet = new Set(uniqueIds);
  const blockedBy = new Map<string, Set<string>>();
  for (const uid of uniqueIds) {
    blockedBy.set(uid, new Set([uid]));
  }

  for (const r of restrictions) {
    if (!participantSet.has(r.blockerUserId) || !participantSet.has(r.blockedUserId)) {
      continue;
    }
    blockedBy.get(r.blockerUserId)!.add(r.blockedUserId);
  }

  const candidates = new Map<string, string[]>();
  for (const giver of uniqueIds) {
    const blocked = blockedBy.get(giver)!;
    const valid = uniqueIds.filter((rec) => !blocked.has(rec));
    if (valid.length === 0) {
      return {
        ok: false,
        reason: 'Restrictions leave at least one participant with no eligible recipient.',
      };
    }

    for (let i = valid.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [valid[i], valid[j]] = [valid[j], valid[i]];
    }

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

  for (const rec of uniqueIds) {
    const canReceiveFromSomeone = uniqueIds.some((giver) => !blockedBy.get(giver)!.has(rec));
    if (!canReceiveFromSomeone) {
      return {
        ok: false,
        reason: 'Restrictions prevent one or more participants from receiving a gift.',
      };
    }
  }

  // Order givers by fewest valid candidates first (MRV); when repairing,
  // process givers whose previous assignment can be preserved first so
  // unaffected edges are locked in before re-routing broken edges.
  const orderedGivers = [...uniqueIds].sort((a, b) => {
    const lenDiff = candidates.get(a)!.length - candidates.get(b)!.length;
    if (lenDiff !== 0) return lenDiff;
    if (preferPreserveExisting && existingAssignments) {
      const aCanKeep =
        existingAssignments.has(a) &&
        candidates.get(a)![0] === existingAssignments.get(a)
          ? 0
          : 1;
      const bCanKeep =
        existingAssignments.has(b) &&
        candidates.get(b)![0] === existingAssignments.get(b)
          ? 0
          : 1;
      return aCanKeep - bCanKeep;
    }
    return 0;
  });

  const usedRecipients = new Set<string>();
  const result = new Map<string, string>();
  let steps = 0;
  const maxSteps = 50000;

  function backtrack(idx: number): boolean {
    if (idx === orderedGivers.length) {
      return true;
    }
    if (++steps > maxSteps) {
      return false;
    }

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

  if (!verifyCompleteMatching(uniqueIds, blockedBy, result)) {
    return {
      ok: false,
      reason: 'Generated matching failed constraint verification.',
    };
  }

  return { ok: true, assignments: result };
}

function verifyCompleteMatching(
  participantIds: string[],
  blockedBy: Map<string, Set<string>>,
  assignments: Map<string, string>
): boolean {
  if (assignments.size !== participantIds.length) return false;
  const seenRecipients = new Set<string>();
  const participantSet = new Set(participantIds);

  for (const giver of participantIds) {
    const rec = assignments.get(giver);
    if (!rec || !participantSet.has(rec)) return false;
    if (giver === rec) return false;
    if (blockedBy.get(giver)?.has(rec)) return false;
    if (seenRecipients.has(rec)) return false;
    seenRecipients.add(rec);
  }
  return seenRecipients.size === participantIds.length;
}
