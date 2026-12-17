import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AlertCircle, ArrowLeft, Gift } from 'lucide-react';
import { useDirection } from '../app/providers/DirectionProvider';
import { DirectionShell } from '../components/navigation/DirectionShell';
import { eventService } from '../services';

const createEventSchema = z
  .object({
    name: z.string().trim().min(2, 'Event name is required (at least 2 characters)'),
    description: z.string().trim().optional(),
    budgetMin: z
      .string()
      .optional()
      .transform((v) => (v && v.trim() !== '' ? Number(v) : undefined))
      .refine((v) => v === undefined || (!Number.isNaN(v) && v >= 0), {
        message: 'Minimum budget must be non-negative',
      }),
    budget: z
      .string()
      .min(1, 'Gift budget is required')
      .transform((v) => Number(v))
      .refine((v) => !Number.isNaN(v) && v >= 0, {
        message: 'Budget must be a valid non-negative number',
      }),
    currency: z.string().min(1, 'Please select a currency'),
    exchangeDate: z.string().min(1, 'Exchange date is required'),
    registrationDeadline: z.string().min(1, 'Registration deadline is required'),
    location: z.string().trim().optional(),
    openRegistrationImmediately: z.boolean().optional(),
  })
  .refine(
    (d) =>
      d.budgetMin === undefined ||
      d.budgetMin <= d.budget,
    {
      message: 'Minimum budget cannot exceed maximum budget',
      path: ['budgetMin'],
    }
  )
  .refine(
    (d) => {
      if (!d.exchangeDate || !d.registrationDeadline) return true;
      return new Date(d.registrationDeadline) <= new Date(d.exchangeDate);
    },
    {
      message: 'Registration deadline cannot be after the exchange date',
      path: ['registrationDeadline'],
    }
  );

type CreateEventFormInput = z.input<typeof createEventSchema>;
type CreateEventFormOutput = z.output<typeof createEventSchema>;

export function CreateEventPage() {
  const { direction } = useDirection();
  const navigate = useNavigate();
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<CreateEventFormInput, unknown, CreateEventFormOutput>({
    resolver: zodResolver(createEventSchema),
    defaultValues: {
      name: '',
      description: '',
      budgetMin: '500',
      budget: '1000',
      currency: 'INR',
      exchangeDate: '2026-12-25',
      registrationDeadline: '2026-12-22',
      location: '',
      openRegistrationImmediately: false,
    },
  });

  const onSubmit = async (values: CreateEventFormOutput) => {
    setServerError(null);
    try {
      const created = await eventService.createEvent({
        name: values.name,
        description: values.description,
        budgetMin: values.budgetMin,
        budget: values.budget,
        currency: values.currency,
        location: values.location,
        exchangeDate: `${values.exchangeDate}T18:00:00`,
        registrationDeadline: `${values.registrationDeadline}T18:00:00`,
        openRegistrationImmediately: values.openRegistrationImmediately,
      });
      navigate(`/events/${created.id}`);
    } catch (err) {
      setServerError(err instanceof Error ? err.message : 'Unable to create event.');
    }
  };

  const mainClass =
    direction === 'atelier'
      ? 'at-main max-w-3xl'
      : direction === 'workshop'
      ? 'ws-main max-w-3xl'
      : 'sb-main max-w-3xl';

  const cardClass =
    direction === 'atelier'
      ? 'at-card-framed'
      : direction === 'workshop'
      ? 'ws-panel p-8'
      : 'letter-card !p-9';

  const inputClass =
    direction === 'atelier'
      ? 'at-input'
      : direction === 'workshop'
      ? 'inp !h-11'
      : 'sb-input-light';

  const textareaClass =
    direction === 'atelier'
      ? 'at-textarea'
      : direction === 'workshop'
      ? 'inp'
      : 'sb-input-light !h-auto py-2.5';

  const labelClass =
    direction === 'atelier'
      ? 'at-label'
      : direction === 'workshop'
      ? 'block text-[11px] font-extrabold uppercase tracking-wider text-[#4E5B50] mb-1.5'
      : 'block text-[10px] tracking-[0.2em] uppercase text-[#6E6A5C] mb-1.5';

  const submitClass =
    direction === 'atelier'
      ? 'at-btn'
      : direction === 'workshop'
      ? 'btn btn-cran'
      : 'btn-dark !w-auto px-8';

  const headingFont =
    direction === 'atelier'
      ? "font-['Playfair_Display'] text-4xl font-medium"
      : direction === 'workshop'
      ? "font-['Fredoka'] text-4xl font-medium"
      : "font-['Fraunces'] text-4xl font-light";

  return (
    <DirectionShell activeNav="create">
      <main className={mainClass}>
        <div className="mb-6">
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-1.5 text-xs uppercase tracking-[0.18em] opacity-75 hover:opacity-100"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to dashboard
          </Link>
        </div>

        <div className={cardClass}>
          {direction === 'atelier' && <span className="seal" aria-hidden="true">SS</span>}
          {direction === 'storybook' && <span className="seal" aria-hidden="true">SS</span>}

          <div className="mb-7">
            <p className="text-[10px] uppercase tracking-[0.26em] opacity-70 m-0 mb-2">
              {direction === 'atelier'
                ? 'New Commission'
                : direction === 'workshop'
                ? 'Wrap a new event'
                : 'New Chapter'}
            </p>
            <h1 className={`${headingFont} m-0 mb-1.5`}>Create a Secret Santa event</h1>
            <p className="text-sm opacity-75 m-0">
              Set the gift budget, dates, and meeting details. You&apos;ll start as the organiser
              and get an invite code to share right away.
            </p>
          </div>

          {serverError && (
            <div
              role="alert"
              className="flex items-start gap-2 p-3 mb-5 border border-[#9E2B33]/50 bg-[#9E2B33]/10 text-[#9E2B33] text-xs font-semibold rounded"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{serverError}</span>
            </div>
          )}

          <form onSubmit={(e) => void handleSubmit(onSubmit)(e)} className="space-y-5" noValidate>
            <div>
              <label htmlFor="evt-name" className={labelClass}>
                Event name *
              </label>
              <input
                id="evt-name"
                type="text"
                className={inputClass}
                placeholder="e.g. Studio Christmas Dinner"
                {...register('name')}
              />
              {errors.name && (
                <p className="text-xs text-[#9E2B33] mt-1 mb-0 font-semibold">
                  {errors.name.message}
                </p>
              )}
            </div>

            <div>
              <label htmlFor="evt-desc" className={labelClass}>
                Description &amp; gifting notes
              </label>
              <textarea
                id="evt-desc"
                rows={3}
                className={textareaClass}
                placeholder="Share theme ideas, courier instructions, or gathering plans…"
                {...register('description')}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label htmlFor="evt-currency" className={labelClass}>
                  Currency *
                </label>
                <select id="evt-currency" className={inputClass} {...register('currency')}>
                  <option value="INR">INR (₹)</option>
                  <option value="USD">USD ($)</option>
                  <option value="GBP">GBP (£)</option>
                  <option value="EUR">EUR (€)</option>
                </select>
                {errors.currency && (
                  <p className="text-xs text-[#9E2B33] mt-1 mb-0 font-semibold">
                    {errors.currency.message}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="evt-budget-min" className={labelClass}>
                  Min budget (optional)
                </label>
                <input
                  id="evt-budget-min"
                  type="number"
                  min="0"
                  className={inputClass}
                  placeholder="500"
                  {...register('budgetMin')}
                />
                {errors.budgetMin && (
                  <p className="text-xs text-[#9E2B33] mt-1 mb-0 font-semibold">
                    {errors.budgetMin.message}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="evt-budget" className={labelClass}>
                  Target / max budget *
                </label>
                <input
                  id="evt-budget"
                  type="number"
                  min="0"
                  className={inputClass}
                  placeholder="1000"
                  {...register('budget')}
                />
                {errors.budget && (
                  <p className="text-xs text-[#9E2B33] mt-1 mb-0 font-semibold">
                    {errors.budget.message}
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="evt-deadline" className={labelClass}>
                  Registration deadline *
                </label>
                <input
                  id="evt-deadline"
                  type="date"
                  className={inputClass}
                  {...register('registrationDeadline')}
                />
                {errors.registrationDeadline && (
                  <p className="text-xs text-[#9E2B33] mt-1 mb-0 font-semibold">
                    {errors.registrationDeadline.message}
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="evt-exchange-date" className={labelClass}>
                  Gift exchange date *
                </label>
                <input
                  id="evt-exchange-date"
                  type="date"
                  className={inputClass}
                  {...register('exchangeDate')}
                />
                {errors.exchangeDate && (
                  <p className="text-xs text-[#9E2B33] mt-1 mb-0 font-semibold">
                    {errors.exchangeDate.message}
                  </p>
                )}
              </div>
            </div>

            <div>
              <label htmlFor="evt-location" className={labelClass}>
                Location or meeting details (optional)
              </label>
              <input
                id="evt-location"
                type="text"
                className={inputClass}
                placeholder="e.g. Bengaluru · Video call link shared on the night"
                {...register('location')}
              />
            </div>

            <label className="flex items-center gap-2.5 text-xs font-medium cursor-pointer pt-1">
              <input
                type="checkbox"
                className="w-4 h-4 accent-[#17402C]"
                {...register('openRegistrationImmediately')}
              />
              <span>Open registration immediately (otherwise starts as Draft)</span>
            </label>

            <div className="pt-3 flex flex-wrap items-center justify-between gap-4 border-t border-current/15">
              <Link to="/dashboard" className="text-xs underline opacity-75 hover:opacity-100">
                Cancel
              </Link>
              <button type="submit" disabled={isSubmitting} className={submitClass}>
                <Gift className="w-4 h-4" />
                {isSubmitting ? 'Creating event…' : 'Create Event'}
              </button>
            </div>
          </form>
        </div>
      </main>
    </DirectionShell>
  );
}
