import { useState } from 'react';
import { ExternalLink, Pencil, Trash2 } from 'lucide-react';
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

export function AtelierWishlist({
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
      setFormError('Estimated price must be a non-negative number.');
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
    <form onSubmit={(e) => void handleSubmit(e)} className="py-5 border-b border-[#1B2A22]/15 space-y-3">
      {formError && (
        <p className="text-xs text-[#9E2B33] font-medium m-0">{formError}</p>
      )}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="sm:col-span-2">
          <label className="at-label">Gift name *</label>
          <input
            className="at-input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g. Handcrafted fountain pen"
          />
        </div>
        <div>
          <label className="at-label">Estimated price ({event.currency})</label>
          <input
            className="at-input"
            type="number"
            min="0"
            value={estimatedPrice}
            onChange={(e) => setEstimatedPrice(e.target.value)}
            placeholder="e.g. 650"
          />
        </div>
      </div>
      <div>
        <label className="at-label">Notes for your Santa</label>
        <input
          className="at-input"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Preferred colours, edition, sizing or allergies"
        />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-end">
        <div>
          <label className="at-label">Product URL (optional)</label>
          <input
            className="at-input"
            type="url"
            value={productUrl}
            onChange={(e) => setProductUrl(e.target.value)}
            placeholder="https://..."
          />
        </div>
        <div className="flex items-center justify-between gap-3">
          <div>
            <span className="at-label">Priority</span>
            <div className="pips !pt-1">
              {[1, 2, 3].map((dot) => (
                <button
                  key={dot}
                  type="button"
                  onClick={() => setPriorityStars(dot)}
                  aria-label={`Set priority ${dot}`}
                >
                  <i className={dot <= priorityStars ? 'on' : ''} />
                </button>
              ))}
            </div>
          </div>
          <div className="flex gap-2">
            <button type="button" className="at-btn-outline !h-9 !px-3.5" onClick={cancelForm}>
              Cancel
            </button>
            <button type="submit" disabled={saving} className="at-btn !h-9 !px-4">
              {saving ? 'Saving…' : editingId ? 'Save wish' : 'Add wish'}
            </button>
          </div>
        </div>
      </div>
    </form>
  );

  return (
    <main className="at-main">
      <div className="lede">
        <p className="k">
          <span>{event.name}</span>
          <span className="d" aria-hidden="true" />
          <span>Kept until {formatShortDate(event.registrationDeadline)}</span>
        </p>
        <h1>
          My gift <em>ledger</em>
        </h1>
        <p className="hand">what I would love to unwrap this year</p>
      </div>

      <div className="wl-grid">
        <div className="sheet">
          <span className="margin-line" aria-hidden="true" />

          {items.length === 0 && (!adding || readOnly) ? (
            <div className="py-10 text-center">
              <p className="font-['Playfair_Display'] text-xl mb-2">
                Your gift ledger is currently blank
              </p>
              <p className="text-xs text-[#54695B] mb-5">
                {readOnly
                  ? 'No wishes were recorded before the exchange date.'
                  : 'Add a few thoughtful hints so whoever draws your name knows what you would enjoy.'}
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
                  <span className="pips" aria-label={`Priority ${stars} of 3`}>
                    {[1, 2, 3].map((dot) => (
                      <button
                        key={dot}
                        type="button"
                        disabled={readOnly}
                        aria-label={`Priority ${dot}`}
                        className={readOnly ? '!cursor-default' : undefined}
                        onClick={() => {
                          if (!readOnly) void onChangePriority(item, dot);
                        }}
                      >
                        <i className={dot <= stars ? 'on' : ''} />
                      </button>
                    ))}
                  </span>
                  <div>
                    <h2>{item.name}</h2>
                    {item.description && <p>{item.description}</p>}
                    {item.productUrl && (
                      <a
                        className="plink"
                        href={item.productUrl}
                        target="_blank"
                        rel="noreferrer"
                      >
                        Product page
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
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
              );
            })
          )}

          {!readOnly &&
            (adding ? (
              renderForm()
            ) : (
              <div className="addrow">
                <span className="plus">+</span>
                <button type="button" onClick={startAdd}>
                  write another wish
                </button>
              </div>
            ))}

          <div className="sheet-foot">
            <span>
              {formatNumberWord(items.length)} {items.length === 1 ? 'wish' : 'wishes'}, estimated total
            </span>
            <b>{formatMoney(totalEstimated, event.currency)}</b>
          </div>
        </div>

        <aside className="rail">
          <div className="sealed">
            <div className="wax">SS</div>
            <h3>Kept under seal</h3>
            <p>
              Your list is opened by the one person assigned to you, and by nobody else.
            </p>
          </div>
          <p className="note">
            Priority is my own ordering — three dots means I would be happiest with that one.
          </p>
        </aside>
      </div>
    </main>
  );
}
