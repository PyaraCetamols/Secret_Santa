import { useState } from 'react';
import { Link } from 'react-router-dom';
import type { MyAssignment, User, WishlistItem } from '../../types';
import { formatBudgetRange, formatMoney, formatShortDate } from '../../utils/format';

interface RevealViewProps {
  user: User;
  assignment: MyAssignment;
  recipientItems: WishlistItem[];
}

export function AtelierReveal({ user, assignment, recipientItems }: RevealViewProps) {
  const [phase, setPhase] = useState<'sealed' | 'opening' | 'open'>('sealed');

  const handleOpen = () => {
    if (phase !== 'sealed') return;
    setPhase('opening');
    window.setTimeout(() => {
      setPhase('open');
    }, 480);
  };

  const handleReseal = () => {
    setPhase('sealed');
  };

  return (
    <div className="stage">
      <p className="context">
        <span>{assignment.eventName}</span>
        <span className="d" aria-hidden="true" />
        <span>Draw version {assignment.drawVersion}</span>
        <span className="d" aria-hidden="true" />
        <span>For {user.name}</span>
      </p>

      <div className="wrap">
        <div
          className={`env ${phase === 'opening' ? 'is-opening' : ''} ${
            phase === 'open' ? 'is-open' : ''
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
          aria-label="Open sealed assignment envelope"
        >
          <span className="flap" />
          <span className="wax">SS</span>
          <div className="address">
            <p className="to">Deliver to</p>
            <p className="name">{user.name}</p>
            <p className="note">not a peek before the exchange</p>
          </div>
        </div>

        <article className={`letter ${phase === 'open' ? 'is-in' : ''}`}>
          <p className="k">You are gifting</p>
          <h1>{assignment.recipient.name}</h1>
          <p className="sub">
            {assignment.recipient.city && <span>{assignment.recipient.city}</span>}
            {assignment.recipient.city && assignment.recipient.email && <span className="d" />}
            {assignment.recipient.email && <span>{assignment.recipient.email}</span>}
          </p>
          <div className="rule" />

          {recipientItems.length === 0 ? (
            <p className="text-center text-sm text-[#54695B] py-6 m-0">
              {assignment.recipient.name} has not added wishlist items yet. Check back soon!
            </p>
          ) : (
            recipientItems.slice(0, 5).map((item) => (
              <div key={item.id} className="wh">
                <span className="n">{item.name}</span>
                <span className="p">
                  {item.estimatedPrice !== undefined
                    ? formatMoney(item.estimatedPrice, assignment.currency)
                    : '—'}
                </span>
              </div>
            ))
          )}

          <div className="foot">
            <span className="f">
              Budget{' '}
              <b>
                {formatBudgetRange(
                  assignment.budget,
                  assignment.currency,
                  assignment.budgetMin
                )}
              </b>
            </span>
            <span className="f">
              Out by <b>{formatShortDate(assignment.registrationDeadline)}</b>
            </span>
            <div className="flex items-center gap-4">
              <Link className="hide" to={`/events/${assignment.eventId}/my-assignment`}>
                Full wishlist
              </Link>
              <button className="hide" type="button" onClick={handleReseal}>
                Seal it again
              </button>
            </div>
          </div>
        </article>
      </div>

      {phase !== 'open' && (
        <div className="seal-prompt">
          <button type="button" className="at-btn" onClick={handleOpen}>
            Break the seal
          </button>
          <p>Only you can open this envelope.</p>
        </div>
      )}
    </div>
  );
}
