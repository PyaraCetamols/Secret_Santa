import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Snowflake } from 'lucide-react';
import type { MyAssignment, User, WishlistItem } from '../../types';
import { formatBudgetRange, formatMoney, formatShortDate } from '../../utils/format';

interface RevealViewProps {
  user: User;
  assignment: MyAssignment;
  recipientItems: WishlistItem[];
}

interface StarParticle {
  id: number;
  left: string;
}

export function StorybookReveal({ user, assignment, recipientItems }: RevealViewProps) {
  const [phase, setPhase] = useState<'sealed' | 'opening' | 'open'>('sealed');
  const [stars, setStars] = useState<StarParticle[]>([]);

  const emitStars = () => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const list: StarParticle[] = [];
    for (let i = 0; i < 22; i++) {
      window.setTimeout(() => {
        setStars((prev) => [
          ...prev,
          { id: Date.now() + i + Math.random(), left: `${20 + Math.random() * 60}%` },
        ]);
      }, i * 55);
    }
    return list;
  };

  useEffect(() => {
    if (stars.length === 0) return;
    const timer = window.setTimeout(() => setStars([]), 2600);
    return () => window.clearTimeout(timer);
  }, [stars]);

  const handleOpen = () => {
    if (phase !== 'sealed') return;
    setPhase('opening');
    window.setTimeout(() => {
      setPhase('open');
      emitStars();
    }, 520);
  };

  const handleReseal = () => {
    setPhase('sealed');
  };

  return (
    <main className="sb-main flex flex-col items-center">
      <p className="ctx">
        <span>{assignment.eventName}</span>
        <span className="d" aria-hidden="true" />
        <span>Draw version {assignment.drawVersion}</span>
        <span className="d" aria-hidden="true" />
        <span>For {user.name}</span>
      </p>

      <div className={`stage ${phase === 'open' ? 'is-open' : ''}`}>
        <div
          className={`env ${phase === 'opening' ? 'open' : ''} ${
            phase === 'open' ? 'open gone' : ''
          }`}
          onClick={handleOpen}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              handleOpen();
            }
          }}
          aria-label="Open sealed letter"
        >
          <span className="flap" />
          <span className="seal">SS</span>
          <div className="addr">
            <p className="k">Sealed for</p>
            <p className="n">{user.name}</p>
            <p className="h">open on a quiet evening</p>
          </div>
        </div>

        <div className="stars-burst" aria-hidden="true">
          {stars.map((s) => (
            <i key={s.id} style={{ left: s.left }} />
          ))}
        </div>

        <article className={`reveal-letter ${phase === 'open' ? 'in' : ''}`}>
          <p className="lk">You are gifting</p>
          <h1>{assignment.recipient.name}</h1>
          <p className="lsub">
            {assignment.recipient.city && <span>{assignment.recipient.city}</span>}
            {assignment.recipient.city && assignment.recipient.email && <span className="d" />}
            {assignment.recipient.email && <span>{assignment.recipient.email}</span>}
          </p>
          <div className="divider">
            <Snowflake className="w-3.5 h-3.5 text-[#8A6A2F]" />
          </div>

          {recipientItems.length === 0 ? (
            <p className="text-center text-sm text-[#6E6A5C] py-6 m-0">
              {assignment.recipient.name} has not written a Christmas list yet.
            </p>
          ) : (
            recipientItems.slice(0, 5).map((item) => (
              <div key={item.id} className="wrow">
                <span className="n">{item.name}</span>
                <span className="p">
                  {item.estimatedPrice !== undefined
                    ? formatMoney(item.estimatedPrice, assignment.currency)
                    : '—'}
                </span>
              </div>
            ))
          )}

          <div className="lfoot">
            <span className="f">
              Budget
              <b>
                {formatBudgetRange(
                  assignment.budget,
                  assignment.currency,
                  assignment.budgetMin
                )}
              </b>
            </span>
            <span className="f">
              Out by
              <b>{formatShortDate(assignment.registrationDeadline)}</b>
            </span>
            <div className="flex items-center gap-4">
              <Link className="sealagain" to={`/events/${assignment.eventId}/my-assignment`}>
                Full details
              </Link>
              <button className="sealagain" type="button" onClick={handleReseal}>
                Seal it again
              </button>
            </div>
          </div>
        </article>

        <div className={`prompt ${phase !== 'sealed' ? 'gone' : ''}`}>
          <h2>Open your letter</h2>
          <p>Only you can read what is inside.</p>
          <button type="button" className="btn btn-cream !h-[50px]" onClick={handleOpen}>
            Break the seal
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </main>
  );
}
