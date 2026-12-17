import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  DndContext,
  PointerSensor,
  KeyboardSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  arrayMove,
  rectSortingStrategy,
  sortableKeyboardCoordinates,
  useSortable,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { ArrowLeft, Check, ExternalLink, GripVertical, Plus, X } from 'lucide-react';
import type { Event, User, WishlistItem, WishlistItemInput } from '../../types';
import {
  formatMoney,
  formatShortDate,
  priorityToStars,
  starsToPriority,
} from '../../utils/format';

interface SortableCardProps {
  item: WishlistItem;
  currency: string;
  readOnly: boolean;
  onEdit: (id: string, input: WishlistItemInput) => Promise<void>;
  onDelete: (item: WishlistItem) => Promise<void>;
  onPriority: (item: WishlistItem, stars: number) => Promise<void>;
}

function SortableWishCard({
  item,
  currency,
  readOnly,
  onEdit,
  onDelete,
  onPriority,
}: SortableCardProps) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: item.id,
    disabled: readOnly,
  });

  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(item.name);
  const [description, setDescription] = useState(item.description || '');
  const [productUrl, setProductUrl] = useState(item.productUrl || '');
  const [price, setPrice] = useState(
    item.estimatedPrice !== undefined ? String(item.estimatedPrice) : ''
  );

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  const stars = priorityToStars(item.priority);

  const handleSaveInline = async () => {
    const cleanName = name.trim() || 'Untitled gift';
    const parsedPrice = price.trim() ? Math.max(0, Number(price)) : undefined;
    await onEdit(item.id, {
      name: cleanName,
      description: description.trim() || undefined,
      productUrl: productUrl.trim() || undefined,
      estimatedPrice: Number.isNaN(parsedPrice) ? undefined : parsedPrice,
      priority: item.priority,
    });
    setEditing(false);
  };

  return (
    <article
      ref={setNodeRef}
      style={style}
      className={`pin-card ${isDragging ? 'is-dragging' : ''}`}
    >
      <div className="ctop">
        {!readOnly && (
          <button
            type="button"
            className="grip"
            aria-label={`Reorder ${item.name}`}
            {...attributes}
            {...listeners}
          >
            <GripVertical className="w-4 h-4" />
          </button>
        )}
        <div className="stars-row" aria-label={`Priority ${stars} of 3`}>
          {[1, 2, 3].map((s) => (
            <button
              key={s}
              type="button"
              disabled={readOnly}
              aria-label={`priority ${s}`}
              className={`star ${s <= stars ? 'on' : ''} ${readOnly ? '!cursor-default' : ''}`}
              onClick={() => {
                if (!readOnly) void onPriority(item, s);
              }}
            />
          ))}
        </div>
        {!readOnly && (
          <button
            type="button"
            aria-label={`Remove ${item.name}`}
            className="pin-x"
            onClick={() => void onDelete(item)}
          >
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {readOnly || !editing ? (
        <div>
          <h3>{item.name}</h3>
          <p className="note">{item.description || 'No extra notes yet.'}</p>
          {item.productUrl && (
            <a
              href={item.productUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 text-[11px] font-bold text-[#3D6FB4] hover:underline mt-1"
            >
              Product link
              <ExternalLink className="w-3 h-3" />
            </a>
          )}
          <div className="cfoot">
            <span className="price-tag">
              {item.estimatedPrice !== undefined
                ? formatMoney(item.estimatedPrice, currency)
                : 'Any'}
            </span>
            {!readOnly && (
              <button
                type="button"
                className="edit-link"
                onClick={() => {
                  setName(item.name);
                  setDescription(item.description || '');
                  setProductUrl(item.productUrl || '');
                  setPrice(item.estimatedPrice !== undefined ? String(item.estimatedPrice) : '');
                  setEditing(true);
                }}
              >
                Edit
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-2">
          <input
            className="inp"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Gift name"
          />
          <input
            className="inp"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Note for your Santa"
          />
          <input
            className="inp"
            type="url"
            value={productUrl}
            onChange={(e) => setProductUrl(e.target.value)}
            placeholder="Product URL (optional)"
          />
          <div className="flex items-center justify-between gap-2">
            <input
              className="inp !w-24"
              type="number"
              min="0"
              value={price}
              onChange={(e) => setPrice(e.target.value)}
              placeholder="Price"
            />
            <div className="flex gap-3">
              <button
                type="button"
                className="text-[11px] font-bold opacity-70 cursor-pointer"
                onClick={() => setEditing(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="edit-link"
                onClick={() => void handleSaveInline()}
              >
                Save
              </button>
            </div>
          </div>
        </div>
      )}
    </article>
  );
}

interface WorkshopWishlistProps {
  user: User;
  event: Event;
  items: WishlistItem[];
  saving: boolean;
  readOnly?: boolean;
  onAdd: (input: WishlistItemInput) => Promise<void>;
  onUpdate: (itemId: string, input: WishlistItemInput) => Promise<void>;
  onDelete: (item: WishlistItem) => Promise<void>;
  onReorder: (orderedIds: string[]) => Promise<void>;
  onChangePriority: (item: WishlistItem, stars: number) => Promise<void>;
}

export function WorkshopWishlist({
  user,
  event,
  items,
  saving,
  readOnly = false,
  onAdd,
  onUpdate,
  onDelete,
  onReorder,
  onChangePriority,
}: WorkshopWishlistProps) {
  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState('');
  const [newNote, setNewNote] = useState('');
  const [newPrice, setNewPrice] = useState('');
  const [newUrl, setNewUrl] = useState('');

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const firstName = user.name.split(' ')[0];
  const totalSum = items.reduce((sum, it) => sum + (it.estimatedPrice || 0), 0);

  const handleDragEnd = (evt: DragEndEvent) => {
    const { active, over } = evt;
    if (!over || active.id === over.id) return;
    const oldIdx = items.findIndex((i) => i.id === active.id);
    const newIdx = items.findIndex((i) => i.id === over.id);
    if (oldIdx === -1 || newIdx === -1) return;
    const moved = arrayMove(items, oldIdx, newIdx);
    void onReorder(moved.map((m) => m.id));
  };

  const handlePinNew = async () => {
    if (!newName.trim()) return;
    const parsedPrice = newPrice.trim() ? Math.max(0, Number(newPrice)) : undefined;
    await onAdd({
      name: newName.trim(),
      description: newNote.trim() || undefined,
      productUrl: newUrl.trim() || undefined,
      estimatedPrice: Number.isNaN(parsedPrice) ? undefined : parsedPrice,
      priority: starsToPriority(2),
    });
    setNewName('');
    setNewNote('');
    setNewPrice('');
    setNewUrl('');
    setAdding(false);
  };

  return (
    <main className="ws-main max-w-[1320px]">
      <div className="crumb">
        <Link to={`/events/${event.id}`}>
          <ArrowLeft className="w-3.5 h-3.5" />
          {event.name}
        </Link>
      </div>

      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
        <div>
          <h1 className="font-['Fredoka'] font-medium text-[40px] leading-tight m-0 mb-1.5">
            {firstName}&apos;s wishlist
          </h1>
          <p className="m-0 text-[13px] text-[#FFFDF7]/70 font-semibold">
            Kept until {formatShortDate(event.registrationDeadline)} · seen only by the person gifting you
          </p>
        </div>
        {!readOnly && (
          <button
            type="button"
            className="btn btn-cran self-start md:self-auto"
            onClick={() => setAdding(true)}
          >
            <Plus className="w-4 h-4" />
            Add gift idea
          </button>
        )}
      </div>

      <div className="ws-board">
        <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
          <SortableContext items={items.map((i) => i.id)} strategy={rectSortingStrategy}>
            <div className="ws-grid">
              {items.map((item) => (
                <SortableWishCard
                  key={item.id}
                  item={item}
                  currency={event.currency}
                  readOnly={readOnly}
                  onEdit={onUpdate}
                  onDelete={onDelete}
                  onPriority={onChangePriority}
                />
              ))}

              {readOnly && items.length === 0 && (
                <p className="col-span-full py-6 text-center text-sm font-semibold text-[#FFFDF7]/75">
                  No gifts were pinned to this board before the exchange date.
                </p>
              )}

              {!readOnly && (
                <div
                  className="addcard"
                  onClick={() => {
                    if (!adding) setAdding(true);
                  }}
                  role="button"
                  tabIndex={0}
                onKeyDown={(e) => {
                  if ((e.key === 'Enter' || e.key === ' ') && !adding) {
                    e.preventDefault();
                    setAdding(true);
                  }
                }}
              >
                {!adding ? (
                  <>
                    <span className="cir">
                      <Plus className="w-5 h-5" />
                    </span>
                    <b className="font-['Fredoka'] font-medium text-[17px] text-[#17261E]">
                      Add a gift
                    </b>
                    <span className="text-[11.5px] font-bold text-[#17261E]/55 mt-0.5">
                      pin one more to the board
                    </span>
                  </>
                ) : (
                  <div
                    className="w-full space-y-2"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <h4 className="m-0 font-['Fredoka'] font-medium text-[17px] text-[#17261E]">
                      New gift
                    </h4>
                    <input
                      className="inp"
                      value={newName}
                      onChange={(e) => setNewName(e.target.value)}
                      placeholder="Gift name"
                      autoFocus
                    />
                    <input
                      className="inp"
                      value={newNote}
                      onChange={(e) => setNewNote(e.target.value)}
                      placeholder="A note for your Santa"
                    />
                    <input
                      className="inp"
                      type="url"
                      value={newUrl}
                      onChange={(e) => setNewUrl(e.target.value)}
                      placeholder="Product URL (optional)"
                    />
                    <div className="flex items-center gap-2 pt-1">
                      <input
                        className="inp !w-24"
                        type="number"
                        min="0"
                        value={newPrice}
                        onChange={(e) => setNewPrice(e.target.value)}
                        placeholder="Price"
                      />
                      <button
                        type="button"
                        disabled={saving || !newName.trim()}
                        onClick={() => void handlePinNew()}
                        className="h-10 px-4 rounded-full font-extrabold text-xs border-2 border-[#17261E] bg-[#D72C3F] text-[#FFFDF7] shadow-[0_3px_0_#A81F30] cursor-pointer disabled:opacity-50 inline-flex items-center gap-1"
                      >
                        <Check className="w-3.5 h-3.5" />
                        Pin it
                      </button>
                      <button
                        type="button"
                        onClick={() => setAdding(false)}
                        className="h-10 px-3 rounded-full font-extrabold text-xs text-[#17261E] cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </div>
              )}
            </div>
          </SortableContext>
        </DndContext>

        <div className="board-foot">
          <p>
            <b>{items.length}</b> {items.length === 1 ? 'gift' : 'gifts'} · estimated total{' '}
            <b>{formatMoney(totalSum, event.currency)}</b>
          </p>
          <p>
            {readOnly
              ? 'Wishlist locked — exchange date has passed.'
              : 'Drag a card to reorder. Star it to set priority.'}
          </p>
        </div>
      </div>
    </main>
  );
}
