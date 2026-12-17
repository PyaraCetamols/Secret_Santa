import type {
  APIGatewayProxyEventV2WithJWTAuthorizer,
  APIGatewayProxyResultV2,
} from 'aws-lambda';
import { DynamoDbSecretSantaRepository } from './lib/db';
import { AppError } from './lib/errors';
import { SecretSantaBackendService } from './lib/service';
import type { CallerIdentity } from './lib/types';

let cachedService: SecretSantaBackendService | null = null;

function getDefaultService(): SecretSantaBackendService {
  if (!cachedService) {
    const tableName = process.env.TABLE_NAME;
    if (!tableName) {
      throw new Error('TABLE_NAME environment variable is not configured.');
    }
    cachedService = new SecretSantaBackendService(new DynamoDbSecretSantaRepository(tableName));
  }
  return cachedService;
}

const JSON_HEADERS = {
  'Content-Type': 'application/json',
  'Cache-Control': 'no-store',
};

function json(statusCode: number, body: unknown): APIGatewayProxyResultV2 {
  return {
    statusCode,
    headers: JSON_HEADERS,
    body: JSON.stringify(body),
  };
}

function extractCaller(event: APIGatewayProxyEventV2WithJWTAuthorizer): CallerIdentity | null {
  const claims = event.requestContext?.authorizer?.jwt?.claims as
    | Record<string, string | number | boolean | string[]>
    | undefined;
  if (!claims || typeof claims.sub !== 'string' || !claims.sub) {
    return null;
  }
  const email = typeof claims.email === 'string' ? claims.email : '';
  const name =
    typeof claims.name === 'string' && claims.name.trim()
      ? claims.name
      : email.split('@')[0] || 'Participant';
  const city =
    typeof claims['custom:city'] === 'string' && claims['custom:city'].trim()
      ? claims['custom:city']
      : undefined;

  return {
    userId: claims.sub,
    email,
    name,
    city,
  };
}

function requireCaller(event: APIGatewayProxyEventV2WithJWTAuthorizer): CallerIdentity {
  const caller = extractCaller(event);
  if (!caller) {
    throw new AppError(401, 'UNAUTHENTICATED', 'Authentication required. Please sign in.');
  }
  return caller;
}

function parseBody<T>(event: APIGatewayProxyEventV2WithJWTAuthorizer): T {
  if (!event.body) {
    throw new AppError(400, 'INVALID_BODY', 'Request body is required.');
  }
  try {
    const raw = event.isBase64Encoded
      ? Buffer.from(event.body, 'base64').toString('utf8')
      : event.body;
    return JSON.parse(raw) as T;
  } catch {
    throw new AppError(400, 'INVALID_JSON', 'Request body must be valid JSON.');
  }
}

export function createApiHandler(service?: SecretSantaBackendService) {
  return async (
    event: APIGatewayProxyEventV2WithJWTAuthorizer
  ): Promise<APIGatewayProxyResultV2> => {
    const svc = service ?? getDefaultService();
    const method = event.requestContext?.http?.method?.toUpperCase() || 'GET';
    const rawPath = event.rawPath || '/';
    const path = rawPath.length > 1 && rawPath.endsWith('/') ? rawPath.slice(0, -1) : rawPath;

    try {
      // Public invite preview (no auth required)
      const publicInviteMatch = path.match(/^\/public\/invites\/([^/]+)$/);
      if (method === 'GET' && publicInviteMatch) {
        const preview = await svc.previewInvite(decodeURIComponent(publicInviteMatch[1]), null);
        return json(200, preview);
      }

      // Authenticated invite preview (accurately resolves alreadyJoined)
      const authInviteMatch = path.match(/^\/invites\/([^/]+)$/);
      if (method === 'GET' && authInviteMatch) {
        const caller = extractCaller(event);
        const preview = await svc.previewInvite(decodeURIComponent(authInviteMatch[1]), caller);
        return json(200, preview);
      }

      // All remaining routes require verified Cognito JWT identity
      const caller = requireCaller(event);

      // Profile bootstrap/sync
      if (method === 'GET' && path === '/me') {
        const profile = await svc.ensureUserProfile(caller);
        return json(200, profile);
      }

      // Events
      if (method === 'GET' && path === '/events') {
        return json(200, await svc.getEvents(caller));
      }
      if (method === 'POST' && path === '/events') {
        const body = parseBody<Parameters<SecretSantaBackendService['createEvent']>[1]>(event);
        return json(201, await svc.createEvent(caller, body));
      }
      if (method === 'POST' && path === '/events/join') {
        const body = parseBody<{ inviteCode: string }>(event);
        return json(200, await svc.joinEvent(caller, body.inviteCode));
      }

      const eventMatch = path.match(/^\/events\/([^/]+)$/);
      if (eventMatch) {
        const eventId = decodeURIComponent(eventMatch[1]);
        if (method === 'GET') {
          return json(200, await svc.getEvent(caller, eventId));
        }
        if (method === 'PATCH') {
          const body = parseBody<Parameters<SecretSantaBackendService['updateEvent']>[2]>(event);
          return json(200, await svc.updateEvent(caller, eventId, body));
        }
      }

      // Participants & Withdrawal
      const participantsMatch = path.match(/^\/events\/([^/]+)\/participants$/);
      if (method === 'GET' && participantsMatch) {
        return json(200, await svc.getParticipants(caller, decodeURIComponent(participantsMatch[1])));
      }

      const removePartMatch = path.match(/^\/events\/([^/]+)\/participants\/([^/]+)$/);
      if (method === 'DELETE' && removePartMatch) {
        await svc.removeParticipant(
          caller,
          decodeURIComponent(removePartMatch[1]),
          decodeURIComponent(removePartMatch[2])
        );
        return json(204, null);
      }

      const withdrawMatch = path.match(/^\/events\/([^/]+)\/withdraw$/);
      if (method === 'POST' && withdrawMatch) {
        return json(200, await svc.withdrawFromEvent(caller, decodeURIComponent(withdrawMatch[1])));
      }

      // Restrictions
      const myRestrictionsMatch = path.match(/^\/events\/([^/]+)\/restrictions\/me$/);
      if (method === 'GET' && myRestrictionsMatch) {
        return json(
          200,
          await svc.getMyRestrictions(caller, decodeURIComponent(myRestrictionsMatch[1]))
        );
      }

      const addRestrictionMatch = path.match(/^\/events\/([^/]+)\/restrictions$/);
      if (method === 'POST' && addRestrictionMatch) {
        const body = parseBody<{ blockedUserId: string }>(event);
        return json(
          201,
          await svc.addRestriction(
            caller,
            decodeURIComponent(addRestrictionMatch[1]),
            body.blockedUserId
          )
        );
      }

      const removeRestrictionMatch = path.match(/^\/events\/([^/]+)\/restrictions\/([^/]+)$/);
      if (method === 'DELETE' && removeRestrictionMatch) {
        await svc.removeRestriction(
          caller,
          decodeURIComponent(removeRestrictionMatch[1]),
          decodeURIComponent(removeRestrictionMatch[2])
        );
        return json(204, null);
      }

      // Wishlists
      const myWishlistMatch = path.match(/^\/events\/([^/]+)\/wishlist\/me$/);
      if (method === 'GET' && myWishlistMatch) {
        return json(200, await svc.getMyWishlist(caller, decodeURIComponent(myWishlistMatch[1])));
      }

      const recipientWishlistMatch = path.match(/^\/events\/([^/]+)\/wishlist\/recipient$/);
      if (method === 'GET' && recipientWishlistMatch) {
        return json(
          200,
          await svc.getAssignedRecipientWishlist(
            caller,
            decodeURIComponent(recipientWishlistMatch[1])
          )
        );
      }

      const wishlistItemsMatch = path.match(/^\/events\/([^/]+)\/wishlist\/items$/);
      if (method === 'POST' && wishlistItemsMatch) {
        const body = parseBody<Parameters<SecretSantaBackendService['addWishlistItem']>[2]>(event);
        return json(
          201,
          await svc.addWishlistItem(caller, decodeURIComponent(wishlistItemsMatch[1]), body)
        );
      }

      const wishlistReorderMatch = path.match(/^\/events\/([^/]+)\/wishlist\/reorder$/);
      if (method === 'PUT' && wishlistReorderMatch) {
        const body = parseBody<{ orderedItemIds: string[] }>(event);
        return json(
          200,
          await svc.reorderWishlistItems(
            caller,
            decodeURIComponent(wishlistReorderMatch[1]),
            body.orderedItemIds
          )
        );
      }

      const wishlistItemMatch = path.match(/^\/events\/([^/]+)\/wishlist\/items\/([^/]+)$/);
      if (wishlistItemMatch) {
        const eventId = decodeURIComponent(wishlistItemMatch[1]);
        const itemId = decodeURIComponent(wishlistItemMatch[2]);
        if (method === 'PATCH') {
          const body =
            parseBody<Parameters<SecretSantaBackendService['updateWishlistItem']>[3]>(event);
          return json(200, await svc.updateWishlistItem(caller, eventId, itemId, body));
        }
        if (method === 'DELETE') {
          await svc.deleteWishlistItem(caller, eventId, itemId);
          return json(204, null);
        }
      }

      // Draw & My Assignment
      const drawStatusMatch = path.match(/^\/events\/([^/]+)\/draw\/status$/);
      if (method === 'GET' && drawStatusMatch) {
        return json(200, await svc.getDrawStatus(caller, decodeURIComponent(drawStatusMatch[1])));
      }

      const startDrawMatch = path.match(/^\/events\/([^/]+)\/draw$/);
      if (method === 'POST' && startDrawMatch) {
        return json(200, await svc.startDraw(caller, decodeURIComponent(startDrawMatch[1])));
      }

      const myAssignmentMatch = path.match(/^\/events\/([^/]+)\/assignment\/me$/);
      if (method === 'GET' && myAssignmentMatch) {
        return json(
          200,
          await svc.getMyAssignment(caller, decodeURIComponent(myAssignmentMatch[1]))
        );
      }

      // Activity Log
      const activityMatch = path.match(/^\/events\/([^/]+)\/activity$/);
      if (method === 'GET' && activityMatch) {
        return json(200, await svc.getActivityLog(caller, decodeURIComponent(activityMatch[1])));
      }

      // Notifications
      if (method === 'GET' && path === '/notifications') {
        return json(200, await svc.getNotifications(caller));
      }
      if (method === 'POST' && path === '/notifications/read-all') {
        await svc.markAllNotificationsRead(caller);
        return json(204, null);
      }
      const notifReadMatch = path.match(/^\/notifications\/([^/]+)\/read$/);
      if (method === 'PATCH' && notifReadMatch) {
        await svc.markNotificationRead(caller, decodeURIComponent(notifReadMatch[1]));
        return json(204, null);
      }

      return json(404, { code: 'NOT_FOUND', message: 'Endpoint not found.' });
    } catch (err) {
      if (err instanceof AppError) {
        return json(err.statusCode, { code: err.code, message: err.message });
      }
      // Log safe operational metadata only — never log assignment mappings or sensitive bodies
      console.error(
        JSON.stringify({
          level: 'ERROR',
          method,
          path,
          errorName: err instanceof Error ? err.name : 'UnknownError',
        })
      );
      return json(500, {
        code: 'INTERNAL_ERROR',
        message: 'An unexpected server error occurred. Please try again.',
      });
    }
  };
}

export const handler = createApiHandler();
