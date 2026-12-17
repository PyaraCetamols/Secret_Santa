import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Gift } from 'lucide-react';
import type { MyAssignment, User, WishlistItem } from '../../types';
import { formatBudgetRange, formatMoney, formatShortDate } from '../../utils/format';

interface RevealViewProps {
  user: User;
  assignment: MyAssignment;
  recipientItems: WishlistItem[];
}

interface ConfettiPiece {
  id: number;
  x: string;
  y: string;
  r: string;
  color: string;
  delay: string;
  circle: boolean;
}

export function WorkshopReveal({ user, assignment, recipientItems }: RevealViewProps) {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [pieces, setPieces] = useState<ConfettiPiece[]>([]);
  const firstName = user.name.split(' ')[0];

  const triggerBurst = () => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const colors = ['#F5B940', '#D72C3F', '#FFFDF7', '#3D6FB4', '#0B4A34'];
    const generated: ConfettiPiece[] = Array.from({ length: 34 }, (_, i) => {
      const ang = Math.random() * Math.PI * 2;
      const dist = 140 + Math.random() * 240;
      return {
        id: Date.now() + i,
        x: `${(Math.cos(ang) * dist).toFixed(0)}px`,
        y: `${(Math.sin(ang) * dist - 90).toFixed(0)}px`,
        r: `${(Math.random() * 720 - 360).toFixed(0)}deg`,
        color: colors[i % colors.length],
        delay: `${(Math.random() * 120).toFixed(0)}ms`,
        circle: i % 3 === 0,
      };
    });
    setPieces(generated);
  };

  useEffect(() => {
    if (pieces.length === 0) return;
    const timer = window.setTimeout(() => setPieces([]), 1500);
    return () => window.clearTimeout(timer);
  }, [pieces]);

  const handleUntie = () => {
    setOpen(true);
    window.setTimeout(triggerBurst, 260);
  };

  return (
    <main className="ws-main flex flex-col items-center">
      <p className="flex items-center gap-2.5 text-[11px] font-extrabold tracking-[0.14em] uppercase text-[#FFFDF7]/55 m-0 mb-4">
        <span>Draw version {assignment.drawVersion}</span>
        <span>·</span>
        <span>For {user.name}</span>
      </p>

      <div className={`scene ${open ? 'open' : ''}`}>
        <div className="gift">
          <span className="tag">For {firstName}</span>
          <div className="gbody">
            <span className="ribv" />
            <span className="ribh" />
          </div>
          <span className="glid" />
          <span className="knot" />
        </div>

        <div className="confetti" aria-hidden="true">
          {pieces.map((p) => (
            <i
              key={p.id}
              style={
                {
                  '--x': p.x,
                  '--y': p.y,
                  '--r': p.r,
                  background: p.color,
                  animationDelay: p.delay,
                  borderRadius: p.circle ? '50%' : '2px',
                  width: p.circle ? '9px' : '10px',
                  height: p.circle ? '9px' : '14px',
                } as React.CSSProperties
              }
            />
          ))}
        </div>

        <div className="ask">
          <h1>Your parcel is ready</h1>
          <p>Only your account can open it.</p>
          <button type="button" className="btn btn-cran !h-[52px] !px-7" onClick={handleUntie}>
            <Gift className="w-4 h-4" />
            Untie the ribbon
          </button>
        </div>

        <article className="reveal-card">
          <div className="card-top">
            <span>You are gifting</span>
            {assignment.assignmentUpdated && <span className="upd">Assignment updated</span>}
          </div>
          <div className="card-in">
            <h2 className="reveal-name">{assignment.recipient.name}</h2>
            <div className="who-row">
              <img
                alt={assignment.recipient.name}
                src={
                  assignment.recipient.avatarUrl ||
                  `https://i.pravatar.cc/48?u=${assignment.recipient.id}`
                }
              />
              {assignment.recipient.city && <span>{assignment.recipient.city}</span>}
              {assignment.recipient.city && assignment.recipient.email && <span>·</span>}
              {assignment.recipient.email && <span>{assignment.recipient.email}</span>}
            </div>

            <div className="chips mt-3.5 mb-1">
              <span className="chip">
                Budget{' '}
                {formatBudgetRange(
                  assignment.budget,
                  assignment.currency,
                  assignment.budgetMin
                )}
              </span>
              <span className="chip">
                Out by {formatShortDate(assignment.registrationDeadline)}
              </span>
            </div>

            <div className="giftlist">
              {recipientItems.length === 0 ? (
                <p className="text-xs font-bold text-[#4E5B50] py-4 m-0">
                  {assignment.recipient.name} hasn&apos;t pinned any wishes yet.
                </p>
              ) : (
                recipientItems.slice(0, 4).map((item) => (
                  <div key={item.id} className="gi">
                    <span className="sq">
                      <Gift className="w-3.5 h-3.5" />
                    </span>
                    <b>{item.name}</b>
                    <span>
                      {item.estimatedPrice !== undefined
                        ? formatMoney(item.estimatedPrice, assignment.currency)
                        : '—'}
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="card-foot">
            <p>Only you can see this</p>
            <div className="flex items-center gap-3.5">
              <button
                type="button"
                className="bg-transparent border-0 p-0 text-[11.5px] font-extrabold text-[#4E5B50] underline cursor-pointer"
                onClick={() => setOpen(false)}
              >
                Tie it back up
              </button>
              <button
                type="button"
                className="btn btn-cran btn-sm"
                onClick={() => navigate(`/events/${assignment.eventId}/my-assignment`)}
              >
                Open wishlist
              </button>
            </div>
          </div>
        </article>
      </div>
    </main>
  );
}
