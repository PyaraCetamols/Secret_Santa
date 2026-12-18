import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AlertCircle, CheckCircle2, Eye, EyeOff, UserPlus } from 'lucide-react';
import { useAuth } from '../app/providers/AuthProvider';
import { useDirection } from '../app/providers/DirectionProvider';
import { DirectionShell } from '../components/navigation/DirectionShell';

const signupSchema = z
  .object({
    name: z.string().trim().min(2, 'Please enter your full name'),
    email: z.string().trim().min(1, 'Email is required').email('Enter a valid email address'),
    city: z.string().trim().optional(),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .regex(/[A-Za-z]/, 'Include at least one letter')
      .regex(/[0-9]/, 'Include at least one number'),
    confirmPassword: z.string().min(1, 'Please confirm your password'),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

type SignupFormValues = z.infer<typeof signupSchema>;

export function SignupPage() {
  const { signup } = useAuth();
  const { direction } = useDirection();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectTo = searchParams.get('redirect') || '/dashboard';

  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignupFormValues>({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      name: '',
      email: '',
      city: '',
      password: '',
      confirmPassword: '',
    },
  });

  const onSubmit = async (values: SignupFormValues) => {
    setServerError(null);
    try {
      await signup({
        name: values.name,
        email: values.email,
        city: values.city,
        password: values.password,
      });
      setSuccess(true);
      window.setTimeout(() => {
        navigate(redirectTo, { replace: true });
      }, 650);
    } catch (err) {
      setServerError(err instanceof Error ? err.message : 'Unable to create account.');
    }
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
      <main className="max-w-md mx-auto px-5 py-10 relative z-10">
        <div className={cardClass}>
          {direction === 'atelier' && <span className="seal" aria-hidden="true">SS</span>}
          {direction === 'storybook' && <span className="seal" aria-hidden="true">SS</span>}

          <div className="text-center mb-6">
            <p className="text-[10px] uppercase tracking-[0.26em] opacity-70 m-0 mb-2">
              Secret Santa, Sorted
            </p>
            <h1 className={`${headingFont} m-0 mb-1.5`}>Create your account</h1>
            <p className="text-xs opacity-75 m-0">
              Join an invitation or host your own seasonal exchange.
            </p>
          </div>

          {success ? (
            <div className="py-8 text-center space-y-3">
              <CheckCircle2 className="w-8 h-8 mx-auto text-[#17402C]" />
              <p className="font-semibold text-base m-0">Account created!</p>
              <p className="text-xs opacity-75 m-0">Taking you to your dashboard…</p>
            </div>
          ) : (
            <>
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
                  <label htmlFor="signup-name" className={labelClass}>
                    Full name
                  </label>
                  <input
                    id="signup-name"
                    type="text"
                    autoComplete="name"
                    className={inputClass}
                    placeholder="e.g. Priya Sharma"
                    {...register('name')}
                  />
                  {errors.name && (
                    <p className="text-xs text-[#9E2B33] mt-1 mb-0 font-semibold">
                      {errors.name.message}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="signup-email" className={labelClass}>
                    Email address
                  </label>
                  <input
                    id="signup-email"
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
                  <label htmlFor="signup-city" className={labelClass}>
                    City (optional)
                  </label>
                  <input
                    id="signup-city"
                    type="text"
                    className={inputClass}
                    placeholder="e.g. Bengaluru"
                    {...register('city')}
                  />
                </div>

                <div>
                  <label htmlFor="signup-password" className={labelClass}>
                    Password
                  </label>
                  <div className="relative">
                    <input
                      id="signup-password"
                      type={showPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      className={`${inputClass} pr-10`}
                      placeholder="At least 8 characters with a number"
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

                <div>
                  <label htmlFor="signup-confirm" className={labelClass}>
                    Confirm password
                  </label>
                  <input
                    id="signup-confirm"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    className={inputClass}
                    placeholder="Repeat your password"
                    {...register('confirmPassword')}
                  />
                  {errors.confirmPassword && (
                    <p className="text-xs text-[#9E2B33] mt-1 mb-0 font-semibold">
                      {errors.confirmPassword.message}
                    </p>
                  )}
                </div>

                <button type="submit" disabled={isSubmitting} className={submitClass}>
                  <UserPlus className="w-4 h-4" />
                  {isSubmitting ? 'Creating account…' : 'Create account'}
                </button>
              </form>
            </>
          )}

          <p className="text-center text-xs opacity-80 mt-5 mb-0">
            Already have an account?{' '}
            <Link
              to={`/login${redirectTo !== '/dashboard' ? `?redirect=${encodeURIComponent(redirectTo)}` : ''}`}
              className="underline font-bold"
            >
              Sign in
            </Link>
          </p>
        </div>
      </main>
    </DirectionShell>
  );
}
