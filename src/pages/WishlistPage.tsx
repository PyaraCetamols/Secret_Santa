import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Check } from 'lucide-react';
import { useAuth } from '../app/providers/AuthProvider';
import { useDirection } from '../app/providers/DirectionProvider';
import { DirectionShell } from '../components/navigation/DirectionShell';
import { ErrorState, LoadingState } from '../components/common/StateViews';
import { AtelierWishlist } from '../components/wishlist/AtelierWishlist';
import { WorkshopWishlist } from '../components/wishlist/WorkshopWishlist';
import { StorybookWishlist } from '../components/wishlist/StorybookWishlist';
import { eventService, wishlistService } from '../services';
import type { Event, WishlistItem, WishlistItemInput } from '../types';
import { starsToPriority } from '../utils/format';

export function WishlistPage() {
  const { eventId } = useParams<{ eventId: string }>();
  const { user } = useAuth();
  const { direction } = useDirection();

  const [event, setEvent] = useState<Event | null>(null);
  const [items, setItems] = useState<WishlistItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<{ msg: string; deletedItem?: WishlistItem } | null>(null);

  const showToast = (msg: string, deletedItem?: WishlistItem) => {
    setToast({ msg, deletedItem });
    window.setTimeout(() => {
      setToast((prev) => (prev?.msg === msg ? null : prev));
    }, 3600);
  };

  const loadWishlist = useCallback(async () => {
    if (!eventId) {
      setError('No event selected.');
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const [ev, wl] = await Promise.all([
        eventService.getEvent(eventId),
        wishlistService.getMyWishlist(eventId),
      ]);
      setEvent(ev);
      setItems(wl.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load your wishlist.');
    } finally {
      setLoading(false);
    }
  }, [eventId]);

  useEffect(() => {
    void loadWishlist();
  }, [loadWishlist]);

  const handleAdd = async (input: WishlistItemInput) => {
    if (!eventId) return;
    setSaving(true);
    try {
      const added = await wishlistService.addItem(eventId, input);
      setItems((prev) => [...prev, added]);
      showToast('Wish saved to your list');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add wish.');
    } finally {
      setSaving(false);
    }
  };

  const handleUpdate = async (itemId: string, input: WishlistItemInput) => {
    if (!eventId) return;
    setSaving(true);
    try {
      const updated = await wishlistService.updateItem(eventId, itemId, input);
      setItems((prev) => prev.map((it) => (it.id === itemId ? updated : it)));
      showToast('Wish updated');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update wish.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteById = async (itemId: string) => {
    if (!eventId) return;
    const removed = items.find((i) => i.id === itemId);
    setSaving(true);
    try {
      await wishlistService.deleteItem(eventId, itemId);
      setItems((prev) => prev.filter((it) => it.id !== itemId));
      showToast('Gift removed', removed);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete wish.');
    } finally {
      setSaving(false);
    }
  };

  const handleUndoDelete = async () => {
    if (!eventId || !toast?.deletedItem) return;
    const item = toast.deletedItem;
    setToast(null);
    await handleAdd({
      name: item.name,
      description: item.description,
      productUrl: item.productUrl,
      estimatedPrice: item.estimatedPrice,
      priority: item.priority,
    });
  };

  const handleReorder = async (orderedIds: string[]) => {
    if (!eventId) return;
    const prevOrder = items;
    const byId = new Map(items.map((i) => [i.id, i]));
    setItems(orderedIds.map((id) => byId.get(id)!).filter(Boolean));
    try {
      const updated = await wishlistService.reorderItems(eventId, orderedIds);
      setItems(updated.items);
      showToast('Wishlist order saved');
    } catch {
      setItems(prevOrder);
    }
  };

  const handleChangePriority = async (item: WishlistItem, stars: number) => {
    await handleUpdate(item.id, {
      name: item.name,
      description: item.description,
      productUrl: item.productUrl,
      estimatedPrice: item.estimatedPrice,
      priority: starsToPriority(stars),
    });
  };

  return (
    <DirectionShell
      activeNav="wishlists"
      compact={direction === 'storybook'}
      backTo={event ? `/events/${event.id}` : '/dashboard'}
      backLabel={direction === 'storybook' ? 'Back to the evening' : undefined}
    >
      {loading ? (
        <LoadingState message="Opening your gift ledger…" />
      ) : error || !event || !user ? (
        <ErrorState
          title="Unable to load wishlist"
          message={error || 'Event not found or access denied.'}
          onRetry={() => void loadWishlist()}
          action={
            <Link to="/dashboard" className="underline text-sm font-semibold">
              Back to dashboard
            </Link>
          }
        />
      ) : direction === 'atelier' ? (
        <AtelierWishlist
          event={event}
          items={items}
          saving={saving}
          onAdd={handleAdd}
          onUpdate={handleUpdate}
          onDelete={handleDeleteById}
          onChangePriority={handleChangePriority}
        />
      ) : direction === 'workshop' ? (
        <WorkshopWishlist
          user={user}
          event={event}
          items={items}
          saving={saving}
          onAdd={handleAdd}
          onUpdate={handleUpdate}
          onDelete={(it) => handleDeleteById(it.id)}
          onReorder={handleReorder}
          onChangePriority={handleChangePriority}
        />
      ) : (
        <StorybookWishlist
          event={event}
          items={items}
          saving={saving}
          onAdd={handleAdd}
          onUpdate={handleUpdate}
          onDelete={handleDeleteById}
          onChangePriority={handleChangePriority}
        />
      )}

      {toast && (
        <div
          className={
            direction === 'workshop'
              ? 'ws-toast'
              : direction === 'atelier'
              ? 'fixed left-1/2 -translate-x-1/2 bottom-6 z-40 bg-[#FBF5E8] text-[#1B2A22] border border-[#B08A4A] px-5 py-2.5 shadow-lg flex items-center gap-3 text-xs font-medium'
              : 'fixed left-1/2 -translate-x-1/2 bottom-6 z-40 bg-[#F4E7CF] text-[#22201A] border border-[#E3C07F] px-5 py-2.5 shadow-2xl flex items-center gap-3 text-xs font-semibold'
          }
          role="status"
        >
          <span className="w-5 h-5 rounded-full bg-[#17402C] text-[#FFFDF7] grid place-items-center shrink-0">
            <Check className="w-3 h-3" />
          </span>
          <span>{toast.msg}</span>
          {toast.deletedItem && (
            <button
              type="button"
              onClick={() => void handleUndoDelete()}
              className="underline font-bold cursor-pointer ml-1"
            >
              Undo
            </button>
          )}
        </div>
      )}
    </DirectionShell>
  );
}
