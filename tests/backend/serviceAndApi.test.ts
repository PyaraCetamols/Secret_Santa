import type { APIGatewayProxyEventV2WithJWTAuthorizer, APIGatewayProxyStructuredResultV2 } from 'aws-lambda';
import { describe, expect, it } from 'vitest';
import { createApiHandler } from '../../amplify/functions/api/handler';
import { SecretSantaBackendService } from '../../amplify/functions/api/lib/service';
import type { EventRecord, MyAssignment, WishlistRecord } from '../../amplify/functions/api/lib/types';
import { InMemorySecretSantaRepository } from './inMemoryRepo';

type JwtCaller = { sub: string; email: string; name: string; city?: string } | null;

function makeEvent(
  method: string,
  rawPath: string,
  caller: JwtCaller,
  body?: unknown
): APIGatewayProxyEventV2WithJWTAuthorizer {
  return {
    version: '2.0',
    routeKey: `${method} ${rawPath}`,
    rawPath,
    rawQueryString: '',
    headers: { 'content-type': 'application/json' },
    isBase64Encoded: false,
    body: body !== undefined ? JSON.stringify(body) : undefined,
    requestContext: {
      accountId: '123456789012',
      apiId: 'test-api',
      domainName: 'test.execute-api.ap-southeast-2.amazonaws.com',
      domainPrefix: 'test',
      http: {
        method,
        path: rawPath,
        protocol: 'HTTP/1.1',
        sourceIp: '127.0.0.1',
        userAgent: 'vitest',
      },
      requestId: 'req-1',
      routeKey: `${method} ${rawPath}`,
      stage: '$default',
      time: '17/Dec/2026:12:00:00 +0000',
      timeEpoch: Date.now(),
      authorizer: caller
        ? {
            principalId: caller.sub,
            integrationLatency: 1,
            jwt: {
              claims: {
                sub: caller.sub,
                email: caller.email,
                name: caller.name,
                ...(caller.city ? { 'custom:city': caller.city } : {}),
              },
              scopes: [],
            },
          }
        : (undefined as unknown as APIGatewayProxyEventV2WithJWTAuthorizer['requestContext']['authorizer']),
    },
  };
}

async function invoke(
  handler: ReturnType<typeof createApiHandler>,
  method: string,
  path: string,
  caller: JwtCaller,
  body?: unknown
): Promise<{ status: number; data: unknown }> {
  const res = (await handler(makeEvent(method, path, caller, body))) as APIGatewayProxyStructuredResultV2;
  return {
    status: res.statusCode ?? 200,
    data: res.body ? JSON.parse(res.body) : null,
  };
}

const ANANYA = { sub: 'sub-ananya', email: 'ananya@example.com', name: 'Ananya Iyer', city: 'Bengaluru' };
const AMAN = { sub: 'sub-aman', email: 'aman@example.com', name: 'Aman Gupta', city: 'Mumbai' };
const PRIYA = { sub: 'sub-priya', email: 'priya@example.com', name: 'Priya Sharma', city: 'Delhi' };
const KABIR = { sub: 'sub-kabir', email: 'kabir@example.com', name: 'Kabir Nair', city: 'Chennai' };
const TARA = { sub: 'sub-tara', email: 'tara@example.com', name: 'Tara Sen', city: 'Kolkata' };
const OUTSIDER = { sub: 'sub-outsider', email: 'outsider@example.com', name: 'Outsider' };

describe('SecretSanta API handler & privacy/security invariants', () => {
  it('enforces authentication, authorization, wishlist privacy, and post-draw repair end-to-end', async () => {
    const repo = new InMemorySecretSantaRepository();
    const handler = createApiHandler(new SecretSantaBackendService(repo));

    // 1. Unauthenticated access rejected
    const unauth = await invoke(handler, 'GET', '/events', null);
    expect(unauth.status).toBe(401);

    // 2. Organiser creates "Friends Christmas Party" (₹500–₹1,000)
    const createRes = await invoke(handler, 'POST', '/events', ANANYA, {
      name: 'Friends Christmas Party',
      description: 'Annual cross-city exchange',
      budgetMin: 500,
      budget: 1000,
      currency: 'INR',
      location: 'Bengaluru',
      exchangeDate: '2026-12-25T18:00:00',
      registrationDeadline: '2026-12-22T18:00:00',
      openRegistrationImmediately: true,
    });
    expect(createRes.status).toBe(201);
    const created = createRes.data as EventRecord;
    expect(created.inviteCode).toHaveLength(6);
    expect(created.status).toBe('REGISTRATION_OPEN');

    // 3. Public invite preview works unauthenticated; authenticated preview tracks alreadyJoined
    const pubPreview = await invoke(handler, 'GET', `/public/invites/${created.inviteCode}`, null);
    expect(pubPreview.status).toBe(200);
    expect((pubPreview.data as { alreadyJoined: boolean }).alreadyJoined).toBe(false);

    // 4. Four friends join from different cities
    for (const friend of [AMAN, PRIYA, KABIR, TARA]) {
      const joinRes = await invoke(handler, 'POST', '/events/join', friend, {
        inviteCode: created.inviteCode,
      });
      expect(joinRes.status).toBe(200);
    }

    // Duplicate join rejected
    const dupJoin = await invoke(handler, 'POST', '/events/join', AMAN, {
      inviteCode: created.inviteCode,
    });
    expect(dupJoin.status).toBe(409);

    // Non-member cannot access event details
    const outsiderRes = await invoke(handler, 'GET', `/events/${created.id}`, OUTSIDER);
    expect(outsiderRes.status).toBe(403);

    // 5. Participants add wishlists
    for (const person of [ANANYA, AMAN, PRIYA, KABIR, TARA]) {
      const addItem = await invoke(handler, 'POST', `/events/${created.id}/wishlist/items`, person, {
        name: `${person.name.split(' ')[0]}'s gift idea`,
        estimatedPrice: 750,
        priority: 'HIGH',
      });
      expect(addItem.status).toBe(201);
    }

    // Recipient wishlist is sealed before draw
    const preDrawRecipientWl = await invoke(
      handler,
      'GET',
      `/events/${created.id}/wishlist/recipient`,
      AMAN
    );
    expect(preDrawRecipientWl.status).toBe(403);

    // 6. Directed mutual restriction between Ananya and Kabir (via each participant's private restrictions)
    const r1 = await invoke(handler, 'POST', `/events/${created.id}/restrictions`, ANANYA, {
      blockedUserId: KABIR.sub,
    });
    expect(r1.status).toBe(201);
    const r2 = await invoke(handler, 'POST', `/events/${created.id}/restrictions`, KABIR, {
      blockedUserId: ANANYA.sub,
    });
    expect(r2.status).toBe(201);

    // Restrictions are private per user
    const amanRestrictions = await invoke(
      handler,
      'GET',
      `/events/${created.id}/restrictions/me`,
      AMAN
    );
    expect(amanRestrictions.status).toBe(200);
    expect(amanRestrictions.data).toEqual([]);

    // Non-organiser cannot close registration or start draw
    const nonOrgClose = await invoke(handler, 'PATCH', `/events/${created.id}`, AMAN, {
      registrationClosed: true,
    });
    expect(nonOrgClose.status).toBe(403);
    const nonOrgDraw = await invoke(handler, 'POST', `/events/${created.id}/draw`, AMAN);
    expect(nonOrgDraw.status).toBe(200);
    expect((nonOrgDraw.data as { success: boolean; errorCode: string }).success).toBe(false);
    expect((nonOrgDraw.data as { errorCode: string }).errorCode).toBe('UNAUTHORIZED');

    // Organiser cannot jump status directly to DRAW_COMPLETED via settings
    const illegalJump = await invoke(handler, 'PATCH', `/events/${created.id}`, ANANYA, {
      status: 'DRAW_COMPLETED',
    });
    expect(illegalJump.status).toBe(409);

    // 7. Organiser closes registration and runs draw
    const closeRes = await invoke(handler, 'PATCH', `/events/${created.id}`, ANANYA, {
      registrationClosed: true,
    });
    expect(closeRes.status).toBe(200);

    const drawRes = await invoke(handler, 'POST', `/events/${created.id}/draw`, ANANYA);
    expect(drawRes.status).toBe(200);
    expect((drawRes.data as { success: boolean; drawVersion: number }).success).toBe(true);
    expect((drawRes.data as { drawVersion: number }).drawVersion).toBe(1);

    // 8. Each participant privately reveals only their own recipient and recipient's wishlist
    const assignmentsByGiver = new Map<string, MyAssignment>();
    for (const person of [ANANYA, AMAN, PRIYA, KABIR, TARA]) {
      const assignRes = await invoke(
        handler,
        'GET',
        `/events/${created.id}/assignment/me`,
        person
      );
      expect(assignRes.status).toBe(200);
      const myAssign = assignRes.data as MyAssignment;
      expect(myAssign.recipient.id).not.toBe(person.sub);
      assignmentsByGiver.set(person.sub, myAssign);

      const recWlRes = await invoke(
        handler,
        'GET',
        `/events/${created.id}/wishlist/recipient`,
        person
      );
      expect(recWlRes.status).toBe(200);
      const wl = recWlRes.data as WishlistRecord;
      expect(wl.ownerId).toBe(myAssign.recipient.id);
    }

    // Verify mutual restriction respected & complete bijection
    expect(assignmentsByGiver.get(ANANYA.sub)!.recipient.id).not.toBe(KABIR.sub);
    expect(assignmentsByGiver.get(KABIR.sub)!.recipient.id).not.toBe(ANANYA.sub);
    const uniqueRecipients = new Set(
      Array.from(assignmentsByGiver.values()).map((a) => a.recipient.id)
    );
    expect(uniqueRecipients.size).toBe(5);

    // 9. Late participant withdrawal (Tara withdraws post-draw) -> triggers atomic repair
    const withdrawRes = await invoke(handler, 'POST', `/events/${created.id}/withdraw`, TARA);
    expect(withdrawRes.status).toBe(200);
    expect((withdrawRes.data as { repairedAssignments: boolean }).repairedAssignments).toBe(true);

    // Withdrawn participant no longer has access to the event or historical assignments
    const taraAfterWithdraw = await invoke(
      handler,
      'GET',
      `/events/${created.id}/assignment/me`,
      TARA
    );
    expect(taraAfterWithdraw.status).toBe(403);

    // Remaining 4 participants have valid version 2 assignments, and only affected givers have assignmentUpdated = true
    const repairedRecipients = new Set<string>();
    for (const person of [ANANYA, AMAN, PRIYA, KABIR]) {
      const assignRes = await invoke(
        handler,
        'GET',
        `/events/${created.id}/assignment/me`,
        person
      );
      expect(assignRes.status).toBe(200);
      const updatedAssign = assignRes.data as MyAssignment;
      expect(updatedAssign.drawVersion).toBe(2);
      expect(updatedAssign.recipient.id).not.toBe(TARA.sub);
      expect(updatedAssign.recipient.id).not.toBe(person.sub);

      const prevRecipientId = assignmentsByGiver.get(person.sub)!.recipient.id;
      expect(updatedAssign.assignmentUpdated).toBe(updatedAssign.recipient.id !== prevRecipientId);
      repairedRecipients.add(updatedAssign.recipient.id);
    }
    expect(repairedRecipients.size).toBe(4);

    // Activity log never leaks giver->recipient mappings
    const actRes = await invoke(handler, 'GET', `/events/${created.id}/activity`, ANANYA);
    expect(actRes.status).toBe(200);
    const actJson = JSON.stringify(actRes.data);
    expect(actJson).not.toContain('recipientUserId');
    expect(actJson).not.toContain('->');
  });

  it('aborts post-draw withdrawal safely when fewer than 3 participants remain or repair is impossible', async () => {
    const repo = new InMemorySecretSantaRepository();
    const handler = createApiHandler(new SecretSantaBackendService(repo));

    const createRes = await invoke(handler, 'POST', '/events', ANANYA, {
      name: 'Small Triad',
      budget: 500,
      currency: 'INR',
      exchangeDate: '2026-12-25T18:00:00',
      registrationDeadline: '2026-12-22T18:00:00',
      openRegistrationImmediately: true,
    });
    const ev = createRes.data as EventRecord;

    await invoke(handler, 'POST', '/events/join', AMAN, { inviteCode: ev.inviteCode });
    await invoke(handler, 'POST', '/events/join', PRIYA, { inviteCode: ev.inviteCode });
    await invoke(handler, 'PATCH', `/events/${ev.id}`, ANANYA, { registrationClosed: true });

    const drawRes = await invoke(handler, 'POST', `/events/${ev.id}/draw`, ANANYA);
    expect((drawRes.data as { success: boolean }).success).toBe(true);

    // Trying to withdraw from a 3-person post-draw event must fail without overwriting assignments
    const withdrawRes = await invoke(handler, 'POST', `/events/${ev.id}/withdraw`, PRIYA);
    expect(withdrawRes.status).toBe(409);

    // All 3 original assignments remain intact at drawVersion 1
    for (const person of [ANANYA, AMAN, PRIYA]) {
      const assignRes = await invoke(handler, 'GET', `/events/${ev.id}/assignment/me`, person);
      expect(assignRes.status).toBe(200);
      expect((assignRes.data as MyAssignment).drawVersion).toBe(1);
    }
  });

  it('locks wishlist mutations per event once exchangeDate has passed while keeping viewing and future events active', async () => {
    const repo = new InMemorySecretSantaRepository();
    const service = new SecretSantaBackendService(repo);
    const handler = createApiHandler(service);

    const pastDeadline = new Date(Date.now() - 48 * 60 * 60 * 1000).toISOString();
    const pastExchange = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const futureExchange = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

    const createPast = await invoke(handler, 'POST', '/events', ANANYA, {
      name: 'Past Exchange',
      exchangeDate: futureExchange,
      registrationDeadline: pastDeadline,
      budget: 50,
      currency: 'USD',
    });
    expect(createPast.status).toBe(201);
    const pastEvent = createPast.data as EventRecord;

    const addBeforeDeadline = await invoke(
      handler,
      'POST',
      `/events/${pastEvent.id}/wishlist/items`,
      ANANYA,
      { name: 'Linen Apron', priority: 'MEDIUM' }
    );
    expect(addBeforeDeadline.status).toBe(201);
    const existingItem = addBeforeDeadline.data as { id: string };

    // Simulate the event exchangeDate passing
    const updatePast = await invoke(handler, 'PATCH', `/events/${pastEvent.id}`, ANANYA, {
      exchangeDate: pastExchange,
    });
    expect(updatePast.status).toBe(200);

    const createFuture = await invoke(handler, 'POST', '/events', ANANYA, {
      name: 'Future Exchange',
      exchangeDate: futureExchange,
      registrationDeadline: futureExchange,
      budget: 50,
      currency: 'USD',
    });
    expect(createFuture.status).toBe(201);
    const futureEvent = createFuture.data as EventRecord;

    // Viewing past event wishlist still succeeds
    const viewPast = await invoke(handler, 'GET', `/events/${pastEvent.id}/wishlist/me`, ANANYA);
    expect(viewPast.status).toBe(200);
    expect((viewPast.data as WishlistRecord).items).toHaveLength(1);

    // Mutating past event wishlist is rejected
    const addPast = await invoke(handler, 'POST', `/events/${pastEvent.id}/wishlist/items`, ANANYA, {
      name: 'Blocked Gift',
      priority: 'HIGH',
    });
    expect(addPast.status).toBe(409);

    const patchPast = await invoke(
      handler,
      'PATCH',
      `/events/${pastEvent.id}/wishlist/items/${existingItem.id}`,
      ANANYA,
      { name: 'Updated Apron' }
    );
    expect(patchPast.status).toBe(409);

    const deletePast = await invoke(
      handler,
      'DELETE',
      `/events/${pastEvent.id}/wishlist/items/${existingItem.id}`,
      ANANYA
    );
    expect(deletePast.status).toBe(409);

    const reorderPast = await invoke(
      handler,
      'PUT',
      `/events/${pastEvent.id}/wishlist/reorder`,
      ANANYA,
      { orderedIds: [existingItem.id] }
    );
    expect(reorderPast.status).toBe(409);

    // Future event wishlist remains editable for the same user
    const addFuture = await invoke(
      handler,
      'POST',
      `/events/${futureEvent.id}/wishlist/items`,
      ANANYA,
      { name: 'Wool Scarf', priority: 'HIGH' }
    );
    expect(addFuture.status).toBe(201);
  });
});
