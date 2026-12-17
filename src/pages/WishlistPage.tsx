import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Check, Gift, Lock, Plus } from 'lucide-react';
import { useAuth } from '../app/providers/AuthProvider';
import { useDirection } from '../app/providers/DirectionProvider';
import { DirectionShell } from '../components/navigation/DirectionShell';
import { ErrorState, LoadingState } from '../components/common/StateViews';
import { AtelierWishlist } from '../components/wishlist/AtelierWishlist';
import { WorkshopWishlist } from '../components/wishlist/WorkshopWishlist';
import { StorybookWishlist } from '../components/wishlist/StorybookWishlist';
import { eventService, wishlistService } from '../services';
import type { Event, WishlistItem, WishlistItemInput } from '../types';
import { formatEventStatusLabel, formatShortDate, starsToPriority } from '../utils/format';

export function WishlistPage() {
  const { eventId } = useParams<{ eventId: string }>();
  const { user } = useAuth();
  const { direction } = useDirection();
  const navigate = useNavigate();

  const [event, setEvent] = useState<Event | null>(null);
  const [liveEvents, setLiveEvents] = useState<Event[]>([]);
  const [items, setItems] = useState<WishlistItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [noEventsEmpty, setNoEventsEmpty] = useState(false);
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
    setLoading(true);
    setError(null);
    setNoEventsEmpty(false);
    try {
      const allEvents = await eventService.getEvents();
      const activeList = allEvents.filter((ev) => ev.status !== 'EXCHANGE_COMPLETED');
      setLiveEvents(activeList);

      if (!eventId) {
        if (activeList.length > 0) {
          navigate(`/events/${activeList[0].id}/wishlist`, { replace: true });
          return;
        }
        setEvent(null);
        setItems([]);
        setNoEventsEmpty(true);
        return;
      }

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
  }, [eventId, navigate]);

  useEffect(() => {
    void loadWishlist();
  }, [loadWishlist]);

  const exchangeTimestamp = event ? new Date(event.exchangeDate).getTime() : NaN;
  const isReadOnly = Boolean(event && !Number.isNaN(exchangeTimestamp) && Date.now() > exchangeTimestamp);

  const handleAdd = async (input: WishlistItemInput) => {
    if (!eventId || isReadOnly) return;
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
    if (!eventId || isReadOnly) return;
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
    if (!eventId || isReadOnly) return;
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
    if (!eventId || isReadOnly || !toast?.deletedItem) return;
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
    if (!eventId || isReadOnly) return;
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
    <DirectionShell activeNav="wishlists">
      {loading ? (
        <LoadingState message="Opening your gift ledger…" />
      ) : noEventsEmpty ? (
        <main
          className={
            direction === 'atelier'
              ? 'at-main max-w-3xl'
              : direction === 'workshop'
              ? 'ws-main max-w-3xl'
              : 'sb-main max-w-3xl'
          }
        >
          <div
            className={
              direction === 'atelier'
                ? 'at-card-framed text-center py-12'
                : direction === 'workshop'
                ? 'ws-panel p-10 text-center'
                : 'letter-card !py-12 !px-8 text-center'
            }
          >
            <Gift className="w-8 h-8 mx-auto mb-3 opacity-75" />
            <p className="text-[10px] uppercase tracking-[0.24em] opacity-70 m-0 mb-2">
              {direction === 'atelier'
                ? 'My Gift Ledger'
                : direction === 'workshop'
                ? 'Workshop Wishlist'
                : 'Christmas List'}
            </p>
            <h1
              className={
                direction === 'atelier'
                  ? "font-['Playfair_Display'] text-3xl sm:text-4xl font-medium m-0 mb-2"
                  : direction === 'workshop'
                  ? "font-['Fredoka'] text-3xl sm:text-4xl font-medium m-0 mb-2"
                  : "font-['Fraunces'] text-3xl sm:text-4xl font-light m-0 mb-2"
              }
            >
              No wishlists yet
            </h1>
            <p className="text-sm opacity-80 max-w-md mx-auto mb-7">
              Each wishlist belongs to a Secret Santa event so your assigned Santa knows what you
              would love to unwrap. Create or join an event first to start writing your wishes.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <Link
                to="/create-event"
                className={
                  direction === 'atelier'
                    ? 'at-btn'
                    : direction === 'workshop'
                    ? 'btn btn-cran'
                    : 'btn-dark !w-auto px-6 inline-flex items-center'
                }
              >
                <Plus className="w-4 h-4" />
                {direction === 'atelier'
                  ? 'New commission'
                  : direction === 'workshop'
                  ? 'Wrap a new event'
                  : 'Create event'}
              </Link>
              <Link
                to="/join"
                className={
                  direction === 'atelier'
                    ? 'at-btn-outline'
                    : direction === 'workshop'
                    ? 'btn btn-cream'
                    : 'px-5 h-[46px] inline-flex items-center border border-[#22201A]/30 text-xs uppercase tracking-[0.18em] text-[#22201A]'
                }
              >
                Join with a code
              </Link>
            </div>
          </div>
        </main>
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
      ) : (
        <>
          {liveEvents.length > 0 && (
            <section
              aria-label="Your live Secret Santa events"
              className={
                direction === 'atelier'
                  ? 'max-w-[1440px] mx-auto px-5 md:px-16 pt-6'
                  : direction === 'workshop'
                  ? 'max-w-[1320px] mx-auto px-4 md:px-10 pt-6'
                  : 'max-w-[820px] mx-auto px-5 pt-6'
              }
            >
              <div className="flex flex-wrap items-center gap-2.5">
                <span
                  className={
                    direction === 'atelier'
                      ? 'text-[10px] uppercase tracking-[0.2em] text-[#54695B] mr-1'
                      : direction === 'workshop'
                      ? 'text-xs font-extrabold text-[#FFFDF7]/75 mr-1'
                      : 'text-[10px] uppercase tracking-[0.2em] text-[#F4E7CF]/60 mr-1'
                  }
                >
                  Live events ({liveEvents.length}):
                </span>
                {liveEvents.map((ev) => {
                  const isCurrent = ev.id === event.id;
                  const cls =
                    direction === 'atelier'
                      ? `px-3 py-1.5 text-[11px] uppercase tracking-[0.14em] border transition-colors ${
                          isCurrent
                            ? 'bg-[#17402C] text-[#FBF5E8] border-[#17402C]'
                            : 'bg-[#FBF5E8] text-[#1B2A22] border-[#1B2A22]/20 hover:border-[#B08A4A]'
                        }`
                      : direction === 'workshop'
                      ? `px-3.5 py-1.5 rounded-full text-xs font-extrabold border-2 transition-all ${
                          isCurrent
                            ? 'bg-[#F5B940] text-[#17261E] border-[#17261E] shadow-[0_2px_0_#17261E]'
                            : 'bg-[#07362A] text-[#FFFDF7]/85 border-[#FFFDF7]/25 hover:border-[#F5B940]'
                        }`
                      : `px-3 py-1.5 text-[10.5px] uppercase tracking-[0.16em] border transition-colors ${
                          isCurrent
                            ? 'bg-[#F4E7CF] text-[#0A1220] border-[#F4E7CF] font-bold'
                            : 'bg-transparent text-[#F4E7CF]/80 border-[#E3C07F]/35 hover:border-[#E3C07F]'
                        }`;
                  return (
                    <Link
                      key={ev.id}
                      to={`/events/${ev.id}/wishlist`}
                      aria-current={isCurrent ? 'page' : undefined}
                      className={cls}
                    >
                      <span>{ev.name}</span>
                      <span className="opacity-70 ml-1.5">
                        · {formatShortDate(ev.exchangeDate)} ·{' '}
                        {formatEventStatusLabel(ev.status, ev.registrationClosed)}
                      </span>
                    </Link>
                  );
                })}
              </div>
            </section>
          )}
          {isReadOnly && (
            <section
              aria-label="Wishlist read-only notice"
              className={
                direction === 'atelier'
                  ? 'max-w-[1440px] mx-auto px-5 md:px-16 pt-4'
                  : direction === 'workshop'
                  ? 'max-w-[1320px] mx-auto px-4 md:px-10 pt-4'
                  : 'max-w-[820px] mx-auto px-5 pt-4'
              }
            >
              <div
                role="status"
                className={
                  direction === 'atelier'
                    ? 'flex items-center gap-2.5 border border-[#B08A4A]/45 bg-[#FBF5E8] px-4 py-2.5 text-xs text-[#1B2A22]'
                    : direction === 'workshop'
                    ? 'flex items-center gap-2.5 rounded-2xl border-2 border-[#17261E] bg-[#FFFDF7] px-4 py-2.5 text-xs font-bold text-[#17261E]'
                    : 'flex items-center gap-2.5 border border-[#E3C07F]/35 bg-[#121D33]/90 px-4 py-2.5 text-xs text-[#F4E7CF]'
                }
              >
                <Lock className="w-3.5 h-3.5 shrink-0" />
                <span>
                  The exchange date ({formatShortDate(event.exchangeDate)}) has passed. This
                  wishlist is now read-only.
                </span>
              </div>
            </section>
          )}
          {direction === 'atelier' ? (
            <AtelierWishlist
              key={event.id}
              event={event}
              items={items}
              saving={saving}
              readOnly={isReadOnly}
              onAdd={handleAdd}
              onUpdate={handleUpdate}
              onDelete={handleDeleteById}
              onChangePriority={handleChangePriority}
            />
          ) : direction === 'workshop' ? (
            <WorkshopWishlist
              key={event.id}
              user={user}
              event={event}
              items={items}
              saving={saving}
              readOnly={isReadOnly}
              onAdd={handleAdd}
              onUpdate={handleUpdate}
              onDelete={(it) => handleDeleteById(it.id)}
              onReorder={handleReorder}
              onChangePriority={handleChangePriority}
            />
          ) : (
            <StorybookWishlist
              key={event.id}
              event={event}
              items={items}
              saving={saving}
              readOnly={isReadOnly}
              onAdd={handleAdd}
              onUpdate={handleUpdate}
              onDelete={handleDeleteById}
              onChangePriority={handleChangePriority}
            />
          )}
        </>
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
