import { describe, expect, it } from 'vitest';
import { solveSecretSantaMatching } from '../../amplify/functions/api/lib/solver';

function assertValidMatching(
  participants: string[],
  restrictions: Array<{ blockerUserId: string; blockedUserId: string }>,
  assignments: Map<string, string>
) {
  expect(assignments.size).toBe(participants.length);
  const recipients = new Set<string>();
  const blockedSet = new Set(restrictions.map((r) => `${r.blockerUserId}->${r.blockedUserId}`));

  for (const giver of participants) {
    const rec = assignments.get(giver);
    expect(rec).toBeDefined();
    expect(rec).not.toBe(giver);
    expect(participants).toContain(rec);
    expect(blockedSet.has(`${giver}->${rec}`)).toBe(false);
    recipients.add(rec!);
  }
  expect(recipients.size).toBe(participants.length);
}

describe('solveSecretSantaMatching', () => {
  it('generates a complete valid bijection for normal groups', () => {
    const users = ['u1', 'u2', 'u3', 'u4', 'u5'];
    const res = solveSecretSantaMatching(users, []);
    expect(res.ok).toBe(true);
    assertValidMatching(users, [], res.assignments!);
  });

  it('respects one-way restrictions even in a 3-person group', () => {
    const users = ['A', 'B', 'C'];
    // A blocks B -> only valid cycle is A->C, C->B, B->A
    const restrictions = [{ blockerUserId: 'A', blockedUserId: 'B' }];
    for (let i = 0; i < 15; i++) {
      const res = solveSecretSantaMatching(users, restrictions);
      expect(res.ok).toBe(true);
      assertValidMatching(users, restrictions, res.assignments!);
      expect(res.assignments!.get('A')).toBe('C');
      expect(res.assignments!.get('C')).toBe('B');
      expect(res.assignments!.get('B')).toBe('A');
    }
  });

  it('respects mutual and multiple restrictions', () => {
    const users = ['A', 'B', 'C', 'D', 'E'];
    const restrictions = [
      { blockerUserId: 'A', blockedUserId: 'B' },
      { blockerUserId: 'B', blockedUserId: 'A' },
      { blockerUserId: 'C', blockedUserId: 'D' },
      { blockerUserId: 'D', blockedUserId: 'C' },
      { blockerUserId: 'A', blockedUserId: 'C' },
    ];
    for (let i = 0; i < 20; i++) {
      const res = solveSecretSantaMatching(users, restrictions);
      expect(res.ok).toBe(true);
      assertValidMatching(users, restrictions, res.assignments!);
    }
  });

  it('ignores duplicate restrictions cleanly', () => {
    const users = ['A', 'B', 'C', 'D'];
    const restrictions = [
      { blockerUserId: 'A', blockedUserId: 'B' },
      { blockerUserId: 'A', blockedUserId: 'B' },
    ];
    const res = solveSecretSantaMatching(users, restrictions);
    expect(res.ok).toBe(true);
    assertValidMatching(users, restrictions, res.assignments!);
  });

  it('rejects fewer than 3 participants or duplicate participant IDs', () => {
    expect(solveSecretSantaMatching(['A', 'B'], []).ok).toBe(false);
    expect(solveSecretSantaMatching(['A', 'B', 'A'], []).ok).toBe(false);
  });

  it('detects impossible matching scenarios', () => {
    const users = ['A', 'B', 'C'];
    // A blocks both B and C -> impossible
    const r1 = [
      { blockerUserId: 'A', blockedUserId: 'B' },
      { blockerUserId: 'A', blockedUserId: 'C' },
    ];
    expect(solveSecretSantaMatching(users, r1).ok).toBe(false);

    // Nobody can give to C
    const r2 = [
      { blockerUserId: 'A', blockedUserId: 'C' },
      { blockerUserId: 'B', blockedUserId: 'C' },
    ];
    expect(solveSecretSantaMatching(users, r2).ok).toBe(false);

    // 4 people: A and B can only give to C (both block D, and block each other)
    const users4 = ['A', 'B', 'C', 'D'];
    const r3 = [
      { blockerUserId: 'A', blockedUserId: 'B' },
      { blockerUserId: 'A', blockedUserId: 'D' },
      { blockerUserId: 'B', blockedUserId: 'A' },
      { blockerUserId: 'B', blockedUserId: 'D' },
    ];
    expect(solveSecretSantaMatching(users4, r3).ok).toBe(false);
  });

  it('preserves unaffected assignments when repairing after a dropout (unconstrained)', () => {
    // Original cycle: A->B->C->D->E->A; C withdraws -> B->D should heal with 0 other changes
    const existing = new Map<string, string>([
      ['A', 'B'],
      ['B', 'C'],
      ['C', 'D'],
      ['D', 'E'],
      ['E', 'A'],
    ]);
    const remaining = ['A', 'B', 'D', 'E'];
    const res = solveSecretSantaMatching(remaining, [], existing, true);
    expect(res.ok).toBe(true);
    assertValidMatching(remaining, [], res.assignments!);
    expect(res.assignments!.get('A')).toBe('B');
    expect(res.assignments!.get('B')).toBe('D');
    expect(res.assignments!.get('D')).toBe('E');
    expect(res.assignments!.get('E')).toBe('A');
  });

  it('repairs safely when the healed edge (G->R) is blocked by a restriction', () => {
    const existing = new Map<string, string>([
      ['A', 'B'],
      ['B', 'C'],
      ['C', 'D'],
      ['D', 'E'],
      ['E', 'A'],
    ]);
    // C withdraws, and B has blocked D so B->D is forbidden
    const remaining = ['A', 'B', 'D', 'E'];
    const restrictions = [{ blockerUserId: 'B', blockedUserId: 'D' }];
    const res = solveSecretSantaMatching(remaining, restrictions, existing, true);
    expect(res.ok).toBe(true);
    assertValidMatching(remaining, restrictions, res.assignments!);
  });
});
