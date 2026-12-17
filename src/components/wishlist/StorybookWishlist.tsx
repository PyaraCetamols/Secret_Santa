import { useState } from 'react';
import { ExternalLink, Gift, Pencil, Snowflake, Trash2 } from 'lucide-react';
import type { Event, WishlistItem, WishlistItemInput } from '../../types';
import {
  formatMoney,
  formatNumberWord,
  formatShortDate,
  priorityToStars,
  starsToPriority,
} from '../../utils/format';

interface WishlistViewProps {
  event: Event;
  items: WishlistItem[];
  saving: boolean;
  readOnly?: boolean;
  onAdd: (input: WishlistItemInput) => Promise<void>;
  onUpdate: (itemId: string, input: WishlistItemInput) => Promise<void>;
  onDelete: (itemId: string) => Promise<void>;
  onChangePriority: (item: WishlistItem, stars: number) => Promise<void>;
}

export function StorybookWishlist({
  event,
  items,
  saving,
  readOnly = false,
  onAdd,
  onUpdate,
  onDelete,
  onChangePriority,
}: WishlistViewProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [productUrl, setProductUrl] = useState('');
  const [estimatedPrice, setEstimatedPrice] = useState('');
  const [priorityStars, setPriorityStars] = useState(2);
  const [formError, setFormError] = useState<string | null>(null);

  const totalEstimated = items.reduce((sum, it) => sum + (it.estimatedPrice || 0), 0);

  const startEdit = (item: WishlistItem) => {
    setAdding(false);
    setEditingId(item.id);
    setName(item.name);
    setDescription(item.description || '');
    setProductUrl(item.productUrl || '');
    setEstimatedPrice(item.estimatedPrice !== undefined ? String(item.estimatedPrice) : '');
    setPriorityStars(priorityToStars(item.priority));
    setFormError(null);
  };

  const startAdd = () => {
    setEditingId(null);
    setAdding(true);
    setName('');
    setDescription('');
    setProductUrl('');
    setEstimatedPrice('');
    setPriorityStars(2);
    setFormError(null);
  };

  const cancelForm = () => {
    setEditingId(null);
    setAdding(false);
    setFormError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setFormError('Please enter a gift name.');
      return;
    }
    const parsedPrice = estimatedPrice.trim() ? Number(estimatedPrice) : undefined;
    if (parsedPrice !== undefined && (Number.isNaN(parsedPrice) || parsedPrice < 0)) {
      setFormError('Estimated price must be zero or more.');
      return;
    }
    const payload: WishlistItemInput = {
      name: name.trim(),
      description: description.trim() || undefined,
      productUrl: productUrl.trim() || undefined,
      estimatedPrice: parsedPrice,
      priority: starsToPriority(priorityStars),
    };
    if (editingId) {
      await onUpdate(editingId, payload);
    } else {
      await onAdd(payload);
    }
    cancelForm();
  };

  const renderForm = () => (
    <form
      onSubmit={(e) => void handleSubmit(e)}
      className="py-5 border-b border-[#22201A]/15 space-y-3"
    >
      {formError && <p className="text-xs text-[#A8232F] font-medium m-0">{formError}</p>}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="sm:col-span-2">
          <label className="block text-[10px] tracking-[0.2em] uppercase text-[#6E6A5C] mb-1">
            Wish title *
          </label>
          <input
            className="sb-input-light"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Linen-bound journal"
          />
        </div>
        <div>
          <label className="block text-[10px] tracking-[0.2em] uppercase text-[#6E6A5C] mb-1">
            Estimated ({event.currency})
          </label>
          <input
            className="sb-input-light"
            type="number"
            min="0"
            value={estimatedPrice}
            onChange={(e) => setEstimatedPrice(e.target.value)}
            placeholder="850"
          />
        </div>
      </div>
      <div>
        <label className="block text-[10px] tracking-[0.2em] uppercase text-[#6E6A5C] mb-1">
          Notes for your Santa
        </label>
        <input
          className="sb-input-light"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Editions, scents, or helpful details"
        />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
        <div>
          <label className="block text-[10px] tracking-[0.2em] uppercase text-[#6E6A5C] mb-1">
            Product URL (optional)
          </label>
          <input
            className="sb-input-light"
            type="url"
            value={productUrl}
            onChange={(e) => setProductUrl(e.target.value)}
            placeholder="https://..."
          />
        </div>
        <div className="flex items-center justify-between gap-3">
          <div>
            <span className="block text-[10px] tracking-[0.2em] uppercase text-[#6E6A5C] mb-1">
              Stars
            </span>
            <div className="prio !mt-0">
              {[1, 2, 3].map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => setPriorityStars(s)}
                  aria-label={`Set priority ${s}`}
                >
                  <i className={s <= priorityStars ? 'on' : ''} />
                </button>
              ))}
            </div>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={cancelForm}
              className="px-3 h-10 text-xs uppercase tracking-[0.16em] border border-[#22201A]/25 text-[#22201A] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 h-10 text-xs uppercase tracking-[0.16em] bg-[#153A2B] text-[#F4E7CF] font-bold cursor-pointer disabled:opacity-50"
            >
              {saving ? 'Saving…' : editingId ? 'Save' : 'Add wish'}
            </button>
          </div>
        </div>
      </div>
    </form>
  );

  return (
    <main className="sb-main flex flex-col items-center">
      <p className="ctx">
        <span>{event.name}</span>
        <span className="d" aria-hidden="true" />
        <span>Sealed until {formatShortDate(event.registrationDeadline)}</span>
      </p>

      <article className="sheet">
        <span className="frame" aria-hidden="true" />
        <h1>My Christmas list</h1>
        <p className="sub">for whoever draws my name, with love</p>
        <div className="snow-rule">
          <Snowflake className="w-3.5 h-3.5 text-[#8A6A2F]" />
        </div>

        {items.length === 0 && (!adding || readOnly) ? (
          <div className="py-10 text-center">
            <p className="font-['Fraunces'] text-xl mb-1">Nothing written on this sheet yet</p>
            <p className="text-xs text-[#6E6A5C]">
              {readOnly
                ? 'No wishes were added before the exchange date.'
                : 'Add a few wishes below to guide your Secret Santa.'}
            </p>
          </div>
        ) : (
          items.map((item) => {
            if (!readOnly && editingId === item.id) {
              return <div key={item.id}>{renderForm()}</div>;
            }
            const stars = priorityToStars(item.priority);
            return (
              <div key={item.id} className="wl-item">
                <span className="glyph">
                  <Gift className="w-4 h-4" />
                </span>
                <div>
                  <h2>{item.name}</h2>
                  {item.description && <p>{item.description}</p>}
                  {item.productUrl && (
                    <a
                      href={item.productUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-[10px] tracking-[0.16em] uppercase text-[#153A2B] underline mt-1"
                    >
                      View item
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  )}
                  <div className="prio" aria-label={`Priority ${stars} of 3`}>
                    {[1, 2, 3].map((s) => (
                      <button
                        key={s}
                        type="button"
                        disabled={readOnly}
                        aria-label={`Priority ${s}`}
                        className={readOnly ? '!cursor-default' : undefined}
                        onClick={() => {
                          if (!readOnly) void onChangePriority(item, s);
                        }}
                      >
                        <i className={s <= stars ? 'on' : ''} />
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <div className="price">
                    {item.estimatedPrice !== undefined
                      ? formatMoney(item.estimatedPrice, event.currency)
                      : '—'}
                    <span>estimated</span>
                  </div>
                  {!readOnly && (
                    <div className="acts">
                      <button
                        type="button"
                        aria-label={`Edit ${item.name}`}
                        onClick={() => startEdit(item)}
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        aria-label={`Remove ${item.name}`}
                        onClick={() => void onDelete(item.id)}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}

        {!readOnly &&
          (adding ? (
            renderForm()
          ) : (
            <div className="add">
              <span className="cir">+</span>
              <button type="button" onClick={startAdd}>
                add a wish
              </button>
            </div>
          ))}

        <div className="sheet-foot">
          <span className="f">
            {formatNumberWord(items.length).toLowerCase()}{' '}
            {items.length === 1 ? 'wish' : 'wishes'}, and I would be glad of any
          </span>
          <b>{formatMoney(totalEstimated, event.currency)}</b>
        </div>
      </article>

      <p className="mt-7 max-w-[560px] text-center font-['Caveat'] text-[19px] leading-snug text-[#F4E7CF]/50">
        This list is opened by one person only — whoever is assigned to you in the draw.
      </p>
    </main>
  );
}
