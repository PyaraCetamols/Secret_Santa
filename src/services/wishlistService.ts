import { mockDb } from '../mocks/mockServerDb';
import type { Wishlist, WishlistItem } from '../types';
import { isRealBackendEnabled } from './aws/amplifyConfig';
import { apiRequest } from './aws/apiClient';
import type { WishlistService } from './contracts';

export const wishlistService: WishlistService = {
  getMyWishlist: (eventId) =>
    isRealBackendEnabled()
      ? apiRequest<Wishlist>(`/events/${encodeURIComponent(eventId)}/wishlist/me`)
      : mockDb.getMyWishlist(eventId),

  addItem: (eventId, data) =>
    isRealBackendEnabled()
      ? apiRequest<WishlistItem>(`/events/${encodeURIComponent(eventId)}/wishlist/items`, {
          method: 'POST',
          body: data,
        })
      : mockDb.addItem(eventId, data),

  updateItem: (eventId, itemId, data) =>
    isRealBackendEnabled()
      ? apiRequest<WishlistItem>(
          `/events/${encodeURIComponent(eventId)}/wishlist/items/${encodeURIComponent(itemId)}`,
          { method: 'PATCH', body: data }
        )
      : mockDb.updateItem(eventId, itemId, data),

  deleteItem: (eventId, itemId) =>
    isRealBackendEnabled()
      ? apiRequest<void>(
          `/events/${encodeURIComponent(eventId)}/wishlist/items/${encodeURIComponent(itemId)}`,
          { method: 'DELETE' }
        )
      : mockDb.deleteItem(eventId, itemId),

  reorderItems: (eventId, orderedItemIds) =>
    isRealBackendEnabled()
      ? apiRequest<Wishlist>(`/events/${encodeURIComponent(eventId)}/wishlist/reorder`, {
          method: 'PUT',
          body: { orderedItemIds },
        })
      : mockDb.reorderItems(eventId, orderedItemIds),

  getAssignedRecipientWishlist: (eventId) =>
    isRealBackendEnabled()
      ? apiRequest<Wishlist>(`/events/${encodeURIComponent(eventId)}/wishlist/recipient`)
      : mockDb.getAssignedRecipientWishlist(eventId),
};
