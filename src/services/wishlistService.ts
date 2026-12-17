import { mockDb } from '../mocks/mockServerDb';
import type { WishlistService } from './contracts';

export const wishlistService: WishlistService = {
  getMyWishlist: (eventId) => mockDb.getMyWishlist(eventId),
  addItem: (eventId, data) => mockDb.addItem(eventId, data),
  updateItem: (eventId, itemId, data) => mockDb.updateItem(eventId, itemId, data),
  deleteItem: (eventId, itemId) => mockDb.deleteItem(eventId, itemId),
  reorderItems: (eventId, orderedItemIds) => mockDb.reorderItems(eventId, orderedItemIds),
  getAssignedRecipientWishlist: (eventId) => mockDb.getAssignedRecipientWishlist(eventId),
};
