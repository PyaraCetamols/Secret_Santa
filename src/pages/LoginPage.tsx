import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Mail,
  RotateCcw,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../app/providers/AuthProvider';
import { useDirection } from '../app/providers/DirectionProvider';
import { DirectionShell } from '../components/navigation/DirectionShell';
import { authService, isRealBackendEnabled } from '../services';

const loginSchema = z.object({
  email: z.string().trim().min(1, 'Email is required').email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

const resetEmailSchema = z
  .string()
  .trim()
  .min(1, 'Email is required')
  .email('Enter a valid email address');

const newPasswordSchema = z
  .object({
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .regex(/[a-z]/, 'Include at least one lowercase letter')
      .regex(/[0-9]/, 'Include at least one number'),
    confirmPassword: z.string().min(1, 'Please confirm your new password'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

type LoginFormValues = z.infer<typeof loginSchema>;
type ForgotStep = 'idle' | 'email' | 'otp' | 'new-password';

export function LoginPage() {
  const { login } = useAuth();
  const { direction } = useDirection();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectTo = searchParams.get('redirect') || '/dashboard';
  const loginPath =
    redirectTo !== '/dashboard'
      ? `/login?redirect=${encodeURIComponent(redirectTo)}`
      : '/login';

  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [resetSuccessMsg, setResetSuccessMsg] = useState<string | null>(null);

  const [forgotStep, setForgotStep] = useState<ForgotStep>('idle');
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotOtp, setForgotOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [forgotMsg, setForgotMsg] = useState<string | null>(null);
  const [forgotError, setForgotError] = useState<string | null>(null);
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
    setResetSuccessMsg(null);
    try {
      await login(values);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setServerError(err instanceof Error ? err.message : 'Unable to sign in.');
    }
  };

  const openForgotFlow = () => {
    const enteredEmail = getValues('email')?.trim();
    if (enteredEmail) {
      setForgotEmail(enteredEmail);
    }
    setServerError(null);
    setResetSuccessMsg(null);
    setForgotError(null);
    setForgotMsg(null);
    setForgotOtp('');
    setNewPassword('');
    setConfirmNewPassword('');
    setShowNewPassword(false);
    setForgotStep('email');
  };

  const closeForgotFlow = () => {
    setForgotStep('idle');
    setForgotError(null);
    setForgotMsg(null);
    setForgotOtp('');
    setNewPassword('');
    setConfirmNewPassword('');
    setShowNewPassword(false);
  };

  const handleForgotEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = resetEmailSchema.safeParse(forgotEmail);
    if (!parsed.success) {
      setForgotError(parsed.error.issues[0]?.message || 'Enter a valid email address');
      return;
    }

    const normalizedEmail = parsed.data.toLowerCase();
    setForgotBusy(true);
    setForgotError(null);
    setForgotMsg(null);
    try {
      const res = await authService.requestPasswordReset(normalizedEmail);
      setForgotEmail(normalizedEmail);
      setForgotOtp('');
      setForgotMsg(res.message);
      setForgotStep('otp');
    } catch (err) {
      setForgotError(
        err instanceof Error ? err.message : 'Unable to send password reset code.'
      );
    } finally {
      setForgotBusy(false);
    }
  };

  const handleVerifyOtpSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedCode = forgotOtp.trim();
    if (!trimmedCode) {
      setForgotError('Please enter the verification code sent to your email.');
      return;
    }
    if (trimmedCode.length < 4) {
      setForgotError('Please enter the full verification code from your email.');
      return;
    }
    setForgotError(null);
    setForgotMsg(null);
    setForgotStep('new-password');
  };

  const handleResendOtp = async () => {
    if (!forgotEmail.trim() || forgotBusy) return;
    setForgotBusy(true);
    setForgotError(null);
    try {
      await authService.requestPasswordReset(forgotEmail);
      setForgotMsg(`A new verification code has been sent to ${forgotEmail}.`);
    } catch (err) {
      setForgotError(
        err instanceof Error ? err.message : 'Unable to resend verification code.'
      );
    } finally {
      setForgotBusy(false);
    }
  };

  const handleConfirmPasswordReset = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = newPasswordSchema.safeParse({
      password: newPassword,
      confirmPassword: confirmNewPassword,
    });
    if (!parsed.success) {
      setForgotError(parsed.error.issues[0]?.message || 'Please check your new password.');
      return;
    }

    setForgotBusy(true);
    setForgotError(null);
    try {
      const normalizedEmail = forgotEmail.trim().toLowerCase();
      await authService.confirmPasswordReset(normalizedEmail, forgotOtp, parsed.data.password);
      closeForgotFlow();
      setValue('email', normalizedEmail);
      setValue('password', '');
      setServerError(null);
      setResetSuccessMsg(
        'Password reset successful! You can now sign in with your new password.'
      );
      navigate(loginPath, { replace: true });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to reset your password.';
      const isOtpError =
        err instanceof Error &&
        (err.name === 'CodeMismatchException' ||
          err.name === 'ExpiredCodeException' ||
          /verification code|otp|expired/i.test(err.message));

      if (isOtpError) {
        setForgotMsg(null);
        setForgotError(message);
        setForgotStep('otp');
      } else {
        setForgotError(message);
      }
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

  const secondaryBtnClass =
    direction === 'atelier'
      ? 'at-btn-outline !h-10 !px-3.5'
      : direction === 'workshop'
        ? 'btn btn-cream !h-10 !px-4 !text-xs'
        : 'px-4 h-[40px] border border-[#22201A]/30 text-xs uppercase tracking-wider cursor-pointer bg-transparent';

  const headingFont =
    direction === 'atelier'
      ? "font-['Playfair_Display'] text-4xl font-medium"
      : direction === 'workshop'
        ? "font-['Fredoka'] text-3xl font-medium"
        : "font-['Fraunces'] text-4xl font-light";

  const cardHeading =
    forgotStep === 'email'
      ? 'Reset password'
      : forgotStep === 'otp'
        ? 'Verify OTP'
        : forgotStep === 'new-password'
          ? 'Set new password'
          : 'Welcome back';

  const cardSubtitle =
    forgotStep === 'email'
      ? 'Enter your registered email to receive a password reset OTP.'
      : forgotStep === 'otp'
        ? `Enter the verification code sent to ${forgotEmail}.`
        : forgotStep === 'new-password'
          ? 'Choose and confirm a new password for your account.'
          : 'Sign in to view your exchanges, wishlists, and sealed parcels.';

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
            <h1 className={`${headingFont} m-0 mb-1.5`}>{cardHeading}</h1>
            <p className="text-xs opacity-75 m-0">{cardSubtitle}</p>
          </div>

          {forgotStep === 'idle' ? (
            <>
              {resetSuccessMsg && (
                <div
                  role="status"
                  className="flex items-start gap-2 p-3 mb-4 border border-[#17402C]/40 bg-[#17402C]/10 text-[#17402C] text-xs font-semibold rounded"
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{resetSuccessMsg}</span>
                </div>
              )}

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
                      onClick={openForgotFlow}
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
            </>
          ) : (
            <div className="space-y-4">
              {forgotMsg && (
                <div
                  role="status"
                  className="flex items-start gap-2 p-3 border border-[#17402C]/40 bg-[#17402C]/10 text-[#17402C] text-xs font-semibold rounded"
                >
                  <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{forgotMsg}</span>
                </div>
              )}

              {forgotError && (
                <div
                  role="alert"
                  className="flex items-start gap-2 p-3 border border-[#9E2B33]/50 bg-[#9E2B33]/10 text-[#9E2B33] text-xs font-semibold rounded"
                >
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{forgotError}</span>
                </div>
              )}

              {forgotStep === 'email' && (
                <form onSubmit={(e) => void handleForgotEmailSubmit(e)} className="space-y-4" noValidate>
                  <div>
                    <label htmlFor="forgot-email" className={labelClass}>
                      Email address
                    </label>
                    <input
                      id="forgot-email"
                      type="email"
                      autoComplete="email"
                      value={forgotEmail}
                      onChange={(e) => setForgotEmail(e.target.value)}
                      placeholder="Enter your account email"
                      className={inputClass}
                      required
                    />
                  </div>

                  <button type="submit" disabled={forgotBusy} className={submitClass}>
                    <Mail className="w-4 h-4" />
                    {forgotBusy ? 'Sending OTP…' : 'Send OTP'}
                  </button>
                </form>
              )}

              {forgotStep === 'otp' && (
                <form onSubmit={handleVerifyOtpSubmit} className="space-y-4" noValidate>
                  <div>
                    <label htmlFor="forgot-otp" className={labelClass}>
                      Verification code (OTP)
                    </label>
                    <input
                      id="forgot-otp"
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      maxLength={10}
                      value={forgotOtp}
                      onChange={(e) => setForgotOtp(e.target.value)}
                      placeholder="Enter the 6-digit OTP"
                      className={inputClass}
                      required
                    />
                  </div>

                  <button type="submit" disabled={forgotBusy} className={submitClass}>
                    <ShieldCheck className="w-4 h-4" />
                    Verify OTP
                  </button>

                  <div className="flex items-center justify-between gap-2 pt-1">
                    <button
                      type="button"
                      disabled={forgotBusy}
                      onClick={() => void handleResendOtp()}
                      className={`${secondaryBtnClass} inline-flex items-center gap-1.5`}
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      {forgotBusy ? 'Sending…' : 'Resend OTP'}
                    </button>

                    <button
                      type="button"
                      disabled={forgotBusy}
                      onClick={() => {
                        setForgotError(null);
                        setForgotMsg(null);
                        setForgotStep('email');
                      }}
                      className="text-xs underline opacity-75 hover:opacity-100 cursor-pointer bg-transparent border-0"
                    >
                      Change email
                    </button>
                  </div>
                </form>
              )}

              {forgotStep === 'new-password' && (
                <form
                  onSubmit={(e) => void handleConfirmPasswordReset(e)}
                  className="space-y-4"
                  noValidate
                >
                  <div>
                    <label htmlFor="forgot-new-password" className={labelClass}>
                      New password
                    </label>
                    <div className="relative">
                      <input
                        id="forgot-new-password"
                        type={showNewPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder="At least 8 characters with a number"
                        className={`${inputClass} pr-10`}
                        required
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPassword((v) => !v)}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 opacity-65 hover:opacity-100 cursor-pointer bg-transparent border-0"
                        aria-label={showNewPassword ? 'Hide password' : 'Show password'}
                      >
                        {showNewPassword ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label htmlFor="forgot-confirm-password" className={labelClass}>
                      Confirm new password
                    </label>
                    <input
                      id="forgot-confirm-password"
                      type={showNewPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      value={confirmNewPassword}
                      onChange={(e) => setConfirmNewPassword(e.target.value)}
                      placeholder="Repeat your new password"
                      className={inputClass}
                      required
                    />
                  </div>

                  <button type="submit" disabled={forgotBusy} className={submitClass}>
                    <KeyRound className="w-4 h-4" />
                    {forgotBusy ? 'Resetting password…' : 'Reset password'}
                  </button>

                  <div className="text-center">
                    <button
                      type="button"
                      disabled={forgotBusy}
                      onClick={() => {
                        setForgotError(null);
                        setForgotStep('otp');
                      }}
                      className="text-xs underline opacity-75 hover:opacity-100 cursor-pointer bg-transparent border-0"
                    >
                      Back to OTP verification
                    </button>
                  </div>
                </form>
              )}

              <div className="pt-3 border-t border-current/15 text-center">
                <button
                  type="button"
                  disabled={forgotBusy}
                  onClick={closeForgotFlow}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold underline opacity-80 hover:opacity-100 cursor-pointer bg-transparent border-0"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Back to sign in
                </button>
              </div>
            </div>
          )}
        </div>
      </main>
    </DirectionShell>
  );
}
