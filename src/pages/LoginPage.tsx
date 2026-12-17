import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AlertCircle, Eye, EyeOff, KeyRound, Mail, Sparkles } from 'lucide-react';
import { useAuth } from '../app/providers/AuthProvider';
import { useDirection } from '../app/providers/DirectionProvider';
import { DirectionShell } from '../components/navigation/DirectionShell';
import { authService, isRealBackendEnabled } from '../services';

const loginSchema = z.object({
  email: z.string().trim().min(1, 'Email is required').email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export function LoginPage() {
  const { login } = useAuth();
  const { direction } = useDirection();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectTo = searchParams.get('redirect') || '/dashboard';

  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotMsg, setForgotMsg] = useState<string | null>(null);
  const [forgotBusy, setForgotBusy] = useState(false);

  const {
    register,
    handleSubmit,
    setValue,
    getValues,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const onSubmit = async (values: LoginFormValues) => {
    setServerError(null);
    try {
      await login(values);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setServerError(err instanceof Error ? err.message : 'Unable to sign in.');
    }
  };

  const handleForgotSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!forgotEmail.trim()) return;
    setForgotBusy(true);
    try {
      const res = await authService.requestPasswordReset(forgotEmail);
      setForgotMsg(res.message);
    } finally {
      setForgotBusy(false);
    }
  };

  const fillDemo = (email: string) => {
    setValue('email', email, { shouldValidate: true });
    setValue('password', 'Winter2026!', { shouldValidate: true });
    setServerError(null);
  };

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

  const labelClass =
    direction === 'atelier'
      ? 'at-label'
      : direction === 'workshop'
      ? 'block text-[11px] font-extrabold uppercase tracking-wider text-[#4E5B50] mb-1.5'
      : 'block text-[10px] tracking-[0.2em] uppercase text-[#6E6A5C] mb-1.5';

  const submitClass =
    direction === 'atelier'
      ? 'at-btn w-full'
      : direction === 'workshop'
      ? 'btn btn-cran w-full'
      : 'btn-dark';

  const headingFont =
    direction === 'atelier'
      ? "font-['Playfair_Display'] text-4xl font-medium"
      : direction === 'workshop'
      ? "font-['Fredoka'] text-3xl font-medium"
      : "font-['Fraunces'] text-4xl font-light";

  return (
    <DirectionShell compact backTo="/" backLabel="Overview" footerType="minimal">
      <main className="max-w-md mx-auto px-5 py-12 relative z-10">
        <div className={cardClass}>
          {direction === 'atelier' && <span className="seal" aria-hidden="true">SS</span>}
          {direction === 'storybook' && <span className="seal" aria-hidden="true">SS</span>}

          <div className="text-center mb-6">
            <p className="text-[10px] uppercase tracking-[0.26em] opacity-70 m-0 mb-2">
              Secret Santa, Sorted
            </p>
            <h1 className={`${headingFont} m-0 mb-1.5`}>Welcome back</h1>
            <p className="text-xs opacity-75 m-0">
              Sign in to view your exchanges, wishlists, and sealed parcels.
            </p>
          </div>

          {serverError && (
            <div
              role="alert"
              className="flex items-start gap-2 p-3 mb-4 border border-[#9E2B33]/50 bg-[#9E2B33]/10 text-[#9E2B33] text-xs font-semibold rounded"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{serverError}</span>
            </div>
          )}

          <form onSubmit={(e) => void handleSubmit(onSubmit)(e)} className="space-y-4" noValidate>
            <div>
              <label htmlFor="login-email" className={labelClass}>
                Email address
              </label>
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                className={inputClass}
                placeholder="you@example.com"
                {...register('email')}
              />
              {errors.email && (
                <p className="text-xs text-[#9E2B33] mt-1 mb-0 font-semibold">
                  {errors.email.message}
                </p>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between">
                <label htmlFor="login-password" className={labelClass}>
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setForgotOpen((v) => {
                      const next = !v;
                      if (next) {
                        const enteredEmail = getValues('email')?.trim();
                        if (enteredEmail) {
                          setForgotEmail(enteredEmail);
                        }
                      }
                      return next;
                    });
                    setForgotMsg(null);
                  }}
                  className="text-[11px] font-semibold underline opacity-75 hover:opacity-100 mb-1.5 cursor-pointer bg-transparent border-0"
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  className={`${inputClass} pr-10`}
                  placeholder="Enter your password"
                  {...register('password')}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 opacity-65 hover:opacity-100 cursor-pointer bg-transparent border-0"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {errors.password && (
                <p className="text-xs text-[#9E2B33] mt-1 mb-0 font-semibold">
                  {errors.password.message}
                </p>
              )}
            </div>

            <button type="submit" disabled={isSubmitting} className={submitClass}>
              <KeyRound className="w-4 h-4" />
              {isSubmitting ? 'Signing in…' : 'Sign in'}
            </button>
          </form>

          {forgotOpen && (
            <form
              onSubmit={(e) => void handleForgotSubmit(e)}
              className="mt-5 pt-4 border-t border-current/15 space-y-2.5"
            >
              <p className="text-xs font-semibold m-0 flex items-center gap-1.5">
                <Mail className="w-3.5 h-3.5" />
                Reset password
              </p>
              <div className="flex gap-2">
                <input
                  type="email"
                  value={forgotEmail}
                  onChange={(e) => setForgotEmail(e.target.value)}
                  placeholder="Enter your account email"
                  className={inputClass}
                  required
                />
                <button
                  type="submit"
                  disabled={forgotBusy}
                  className={
                    direction === 'atelier'
                      ? 'at-btn-outline !h-11 !px-3 shrink-0'
                      : direction === 'workshop'
                      ? 'btn btn-cream !h-11 !px-4 !text-xs shrink-0'
                      : 'px-4 h-[42px] border border-[#22201A]/30 text-xs uppercase tracking-wider shrink-0 cursor-pointer'
                  }
                >
                  {forgotBusy ? 'Sending…' : 'Send'}
                </button>
              </div>
              {forgotMsg && <p className="text-xs opacity-80 m-0">{forgotMsg}</p>}
            </form>
          )}

          {!isRealBackendEnabled() && (
            <div className="mt-6 pt-4 border-t border-current/15 space-y-3">
              <div className="text-[11px] opacity-75 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Quick demo credentials:</span>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => fillDemo('ananya.iyer@gmail.com')}
                  className="text-xs px-2.5 py-1 border border-current/25 hover:bg-current/5 cursor-pointer"
                >
                  Ananya Iyer (Organiser)
                </button>
                <button
                  type="button"
                  onClick={() => fillDemo('aman.gupta@gmail.com')}
                  className="text-xs px-2.5 py-1 border border-current/25 hover:bg-current/5 cursor-pointer"
                >
                  Aman Gupta (Guest)
                </button>
              </div>
            </div>
          )}

          <p className="text-center text-xs opacity-80 mt-5 mb-0">
            New to Secret Santa, Sorted?{' '}
            <Link
              to={`/signup${redirectTo !== '/dashboard' ? `?redirect=${encodeURIComponent(redirectTo)}` : ''}`}
              className="underline font-bold"
            >
              Create an account
            </Link>
          </p>
        </div>
      </main>
    </DirectionShell>
  );
}
