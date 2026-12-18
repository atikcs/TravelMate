import {
  useEffect,
  useRef,
  useState,
  type FormEvent,
  type KeyboardEvent,
  type ReactNode,
} from 'react';
import { Navigate, useLocation, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  CircleAlert,
  Eye,
  EyeOff,
  KeyRound,
  LogIn,
  UserPlus,
  type LucideIcon,
} from 'lucide-react';
import '@fontsource-variable/fraunces/wght-italic.css';
import { BrandMark } from '../components/layout/BrandMark';
import { useAppNavigate } from '../components/ui/AppLink';
import { Button } from '../components/ui/Button';
import { Field, Input } from '../components/ui/Field';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { authApi } from '../lib/api';
import { formatDateTime } from '../lib/format';
import { getDestinationImage } from '../lib/images';
import type { ForgotPasswordResult, ResetPasswordInput } from '../lib/types';
import '../styles/auth.css';

type Mode = 'signin' | 'register' | 'forgot' | 'reset';
type AuthTab = 'signin' | 'register' | 'forgot';
type FieldKey =
  | 'fullName'
  | 'email'
  | 'phoneNumber'
  | 'password'
  | 'token'
  | 'newPassword'
  | 'confirmPassword';

type Values = Record<FieldKey, string>;
type FieldErrors = Partial<Record<FieldKey, string>>;

const EMPTY_VALUES: Values = {
  fullName: '',
  email: '',
  phoneNumber: '',
  password: '',
  token: '',
  newPassword: '',
  confirmPassword: '',
};

const FIELD_IDS: Record<FieldKey, string> = {
  fullName: 'auth-full-name',
  email: 'auth-email',
  phoneNumber: 'auth-phone',
  password: 'auth-password',
  token: 'auth-token',
  newPassword: 'auth-new-password',
  confirmPassword: 'auth-confirm-password',
};

const FIELD_ORDER: Record<Mode, FieldKey[]> = {
  signin: ['email', 'password'],
  register: ['fullName', 'email', 'phoneNumber', 'password'],
  forgot: ['email'],
  reset: ['token', 'newPassword', 'confirmPassword'],
};

const COPY: Record<Mode, { eyebrow: string; title: string; subtitle: string }> = {
  signin: {
    eyebrow: 'Welcome back',
    title: 'Sign in to your travel desk',
    subtitle:
      'Pick up where you left off — bookings, plans and travel companions, all in one calm place.',
  },
  register: {
    eyebrow: 'Join TravelMate',
    title: 'Create your account',
    subtitle:
      'One account for curated tours, bus and train tickets, companion groups and custom trips.',
  },
  forgot: {
    eyebrow: 'Password recovery',
    title: 'Forgot your password?',
    subtitle: 'Enter the email on your account and we will prepare a reset token for you.',
  },
  reset: {
    eyebrow: 'Password recovery',
    title: 'Choose a new password',
    subtitle: 'Paste the reset token you received, then set a new password.',
  },
};

const TABS: Array<{ id: AuthTab; label: string; icon: LucideIcon }> = [
  { id: 'signin', label: 'Sign in', icon: LogIn },
  { id: 'register', label: 'Create account', icon: UserPlus },
  { id: 'forgot', label: 'Forgot password', icon: KeyRound },
];

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PASSWORD_HINT = 'At least 8 characters, including a letter and a digit.';

const COLLAGE = [
  { place: 'Kyoto, Japan', image: getDestinationImage('Kyoto') },
  { place: 'Santorini, Greece', image: getDestinationImage('Santorini') },
  { place: "Cox's Bazar", image: getDestinationImage("Cox's Bazar") },
];

function firstNameOf(fullName: string): string {
  const first = fullName.trim().split(/\s+/)[0];
  return first || 'traveller';
}

function emailError(value: string): string | undefined {
  const email = value.trim();
  if (!email) return 'Enter your email address.';
  if (email.length > 150 || !EMAIL_PATTERN.test(email)) return 'Enter a valid email address.';
  return undefined;
}

function passwordError(value: string): string | undefined {
  if (!value) return 'Enter a password.';
  if (value.length < 8) return 'Use at least 8 characters.';
  if (value.length > 128) return 'Keep your password under 128 characters.';
  if (!/[A-Za-z]/.test(value) || !/\d/.test(value)) {
    return 'Include at least one letter and one digit.';
  }
  return undefined;
}

function validate(mode: Mode, values: Values): FieldErrors {
  const errors: FieldErrors = {};

  if (mode === 'signin') {
    errors.email = emailError(values.email);
    if (!values.password) errors.password = 'Enter your password.';
  } else if (mode === 'register') {
    const name = values.fullName.trim();
    if (name.length < 2) errors.fullName = 'Enter your full name (at least 2 characters).';
    else if (name.length > 100) errors.fullName = 'Keep your name under 100 characters.';
    errors.email = emailError(values.email);
    const phone = values.phoneNumber.trim();
    if (phone.length > 20) errors.phoneNumber = 'Phone number must be 20 characters or fewer.';
    errors.password = passwordError(values.password);
  } else if (mode === 'forgot') {
    errors.email = emailError(values.email);
  } else {
    if (!values.token.trim()) errors.token = 'Paste the reset token from your recovery message.';
    errors.newPassword = passwordError(values.newPassword);
    if (!values.confirmPassword) errors.confirmPassword = 'Re-enter your new password.';
    else if (values.confirmPassword !== values.newPassword) {
      errors.confirmPassword = 'Passwords do not match.';
    }
  }

  for (const key of Object.keys(errors) as FieldKey[]) {
    if (!errors[key]) delete errors[key];
  }
  return errors;
}

function InspirationArt() {
  return (
    <svg
      className="auth-inspire-art"
      viewBox="0 0 600 760"
      fill="none"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      focusable="false"
    >
      <circle cx="470" cy="150" r="96" stroke="#F2B84B" strokeOpacity="0.32" strokeWidth="1.5" />
      <circle
        cx="470"
        cy="150"
        r="62"
        stroke="#F2B84B"
        strokeOpacity="0.2"
        strokeWidth="1.5"
        strokeDasharray="3 9"
      />
      <path
        d="M-20 648C120 606 150 462 270 432S420 330 470 150"
        stroke="#DF5F3A"
        strokeWidth="3"
        strokeDasharray="2 12"
        strokeLinecap="round"
        strokeOpacity="0.9"
      />
      <circle cx="270" cy="432" r="7" fill="#F2B84B" stroke="#102820" strokeWidth="3" />
      <circle cx="470" cy="150" r="9" fill="#F7F2E8" stroke="#102820" strokeWidth="3" />
      <path d="M470 150V88" stroke="#F7F2E8" strokeOpacity="0.5" strokeWidth="2" strokeLinecap="round" />
      <path d="M470 88L512 102L470 116Z" fill="#DF5F3A" />
      <path
        d="M-20 760L120 560L215 690L300 520L420 760Z"
        fill="#F7F2E8"
        fillOpacity="0.04"
        stroke="#F7F2E8"
        strokeOpacity="0.09"
        strokeWidth="1.5"
      />
      <path
        d="M300 520L335 572L312 562L300 580"
        stroke="#F7F2E8"
        strokeOpacity="0.18"
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
      <path
        d="M0 706C90 686 150 726 240 706S400 686 600 711"
        stroke="#B7D4E2"
        strokeOpacity="0.24"
        strokeWidth="1.5"
      />
      <path
        d="M0 732C110 712 170 752 270 732S440 712 600 735"
        stroke="#B7D4E2"
        strokeOpacity="0.13"
        strokeWidth="1.5"
      />
    </svg>
  );
}

interface PasswordFieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  hint?: ReactNode;
  autoComplete: string;
  placeholder?: string;
  maxLength?: number;
  disabled?: boolean;
}

function PasswordField({
  id,
  label,
  value,
  onChange,
  error,
  hint,
  autoComplete,
  placeholder,
  maxLength = 128,
  disabled = false,
}: PasswordFieldProps) {
  const [visible, setVisible] = useState(false);

  return (
    <Field label={label} htmlFor={id} hint={hint} error={error} required>
      <div className="auth-password">
        <Input
          id={id}
          name={id}
          type={visible ? 'text' : 'password'}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          autoComplete={autoComplete}
          placeholder={placeholder}
          maxLength={maxLength}
          spellCheck={false}
          autoCapitalize="none"
          disabled={disabled}
        />
        <button
          type="button"
          className="auth-password-toggle"
          aria-label={visible ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
          aria-pressed={visible}
          onClick={() => setVisible((current) => !current)}
        >
          {visible ? (
            <EyeOff size={18} strokeWidth={2} aria-hidden="true" />
          ) : (
            <Eye size={18} strokeWidth={2} aria-hidden="true" />
          )}
        </button>
      </div>
    </Field>
  );
}

function safeNext(raw: string | null | undefined): string {
  if (!raw || !raw.startsWith('/') || raw.startsWith('//') || raw.startsWith('/login')) return '/';
  return raw;
}

export default function AuthPage() {
  const { isAuthenticated, login, register } = useAuth();
  const toast = useToast();
  const navigate = useAppNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const stateNext = (location.state as { next?: unknown } | null)?.next;
  const next = safeNext(searchParams.get('next') ?? (typeof stateNext === 'string' ? stateNext : null));

  const [mode, setMode] = useState<Mode>('signin');
  const [values, setValues] = useState<Values>(EMPTY_VALUES);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [resetResult, setResetResult] = useState<ForgotPasswordResult | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const panelRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const focusAfterModeChange = useRef(false);

  useEffect(() => {
    if (!focusAfterModeChange.current) return;
    focusAfterModeChange.current = false;
    panelRef.current?.querySelector<HTMLInputElement>('input')?.focus();
  }, [mode]);

  if (isAuthenticated) {
    return <Navigate to={next} replace />;
  }

  const activeTab: AuthTab = mode === 'reset' ? 'forgot' : mode;
  const copy = COPY[mode];

  function clearSensitive() {
    setValues((current) => ({
      ...current,
      password: '',
      newPassword: '',
      confirmPassword: '',
      token: '',
    }));
  }

  function changeMode(target: Mode, nextNotice: string | null = null) {
    setMode(target);
    setErrors({});
    setFormError(null);
    setNotice(nextNotice);
    clearSensitive();
    if (target === 'forgot') setResetResult(null);
  }

  function enterReset(token = '') {
    changeMode('reset');
    if (token) setValues((current) => ({ ...current, token }));
    focusAfterModeChange.current = true;
  }

  function setField(key: FieldKey, value: string) {
    setValues((current) => ({ ...current, [key]: value }));
    if (errors[key]) setErrors((current) => ({ ...current, [key]: undefined }));
    if (formError) setFormError(null);
    if (mode === 'forgot' && key === 'email' && resetResult) setResetResult(null);
  }

  function handleTabKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    let nextIndex: number | null = null;
    if (event.key === 'ArrowRight') nextIndex = (index + 1) % TABS.length;
    else if (event.key === 'ArrowLeft') nextIndex = (index - 1 + TABS.length) % TABS.length;
    else if (event.key === 'Home') nextIndex = 0;
    else if (event.key === 'End') nextIndex = TABS.length - 1;
    if (nextIndex === null) return;
    event.preventDefault();
    const target = TABS[nextIndex];
    if (!target) return;
    changeMode(target.id);
    tabRefs.current[nextIndex]?.focus();
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;

    setFormError(null);
    if (mode === 'signin') setNotice(null);

    const nextErrors = validate(mode, values);
    setErrors(nextErrors);
    const firstInvalid = FIELD_ORDER[mode].find((key) => nextErrors[key]);
    if (firstInvalid) {
      document.getElementById(FIELD_IDS[firstInvalid])?.focus();
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'signin') {
        const user = await login({ email: values.email.trim(), password: values.password });
        toast.success(`Welcome back, ${firstNameOf(user.fullName)}.`);
        navigate(next, { replace: true });
      } else if (mode === 'register') {
        const phone = values.phoneNumber.trim();
        const user = await register({
          fullName: values.fullName.trim(),
          email: values.email.trim(),
          password: values.password,
          phoneNumber: phone || null,
        });
        toast.success(`Welcome aboard, ${firstNameOf(user.fullName)}.`);
        navigate(next, { replace: true });
      } else if (mode === 'forgot') {
        const result = await authApi.forgotPassword(values.email.trim());
        setResetResult(result);
        toast.success(result.message);
      } else {
        const payload: ResetPasswordInput = {
          token: values.token.trim(),
          newPassword: values.newPassword,
          confirmPassword: values.confirmPassword,
        };
        const result = await authApi.resetPassword(payload);
        toast.success(result.message);
        setResetResult(null);
        focusAfterModeChange.current = true;
        changeMode('signin', `${result.message} Sign in with your new password.`);
      }
    } catch (error) {
      const message =
        error instanceof Error && error.message
          ? error.message
          : 'Something went wrong. Please try again.';
      setFormError(message);
      toast.error(message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="auth-shell">
      <aside className="auth-inspire" aria-label="TravelMate field notes">
        <InspirationArt />
        <div className="auth-inspire-inner">
          <p className="auth-inspire-kicker">TravelMate field notes</p>
          <h1 className="auth-inspire-title">
            The world is wide. <em>Go see it.</em>
          </h1>
          <p className="auth-inspire-lede">
            Curated group journeys, bus and train tickets, companion matching and private
            itineraries — one calm desk for the whole trip.
          </p>
          <ul className="auth-collage" role="list" aria-label="Destinations on the desk">
            {COLLAGE.map((item) => (
              <li key={item.place} className="auth-polaroid">
                <img
                  src={item.image.url}
                  alt={item.image.alt}
                  loading="lazy"
                  decoding="async"
                />
                <span className="auth-polaroid-label">{item.place}</span>
              </li>
            ))}
          </ul>
          <figure className="auth-quote">
            <blockquote>“Every day is a journey, and the journey itself is home.”</blockquote>
            <figcaption>Matsuo Bashō · The Narrow Road to the Deep North</figcaption>
          </figure>
        </div>
      </aside>

      <section className="auth-panel" aria-labelledby="auth-heading">
        <div className="auth-panel-inner">
          <div className="auth-brand">
            <BrandMark size={42} />
            <span>
              TravelMate<span className="auth-brand-dot">.</span>
            </span>
          </div>

          <div className="auth-card">
            <div className="auth-head">
              <p className="eyebrow">{copy.eyebrow}</p>
              <h2 id="auth-heading" className="auth-title">
                {copy.title}
              </h2>
              <p className="auth-subtitle">{copy.subtitle}</p>
            </div>

            <div className="auth-tabs" role="tablist" aria-label="Account access">
              {TABS.map((tab, index) => {
                const Icon = tab.icon;
                const selected = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    ref={(node) => {
                      tabRefs.current[index] = node;
                    }}
                    id={`auth-tab-${tab.id}`}
                    type="button"
                    role="tab"
                    aria-selected={selected}
                    aria-controls={`auth-panel-${tab.id}`}
                    tabIndex={selected ? 0 : -1}
                    className="auth-tab"
                    disabled={submitting}
                    onClick={() => changeMode(tab.id)}
                    onKeyDown={(event) => handleTabKeyDown(event, index)}
                  >
                    <Icon size={16} strokeWidth={2.1} aria-hidden="true" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>

            <div
              ref={panelRef}
              id={`auth-panel-${activeTab}`}
              className="auth-panel-body"
              role="tabpanel"
              aria-labelledby={`auth-tab-${activeTab}`}
            >
              {mode === 'signin' && notice ? (
                <p className="auth-notice" role="status">
                  {notice}
                </p>
              ) : null}

              <form className="auth-form" noValidate onSubmit={handleSubmit} aria-busy={submitting || undefined}>
                {formError ? (
                  <p className="auth-form-error" role="alert">
                    <CircleAlert size={16} strokeWidth={2.2} aria-hidden="true" />
                    <span>{formError}</span>
                  </p>
                ) : null}

                {mode === 'register' ? (
                  <Field
                    label="Full name"
                    htmlFor={FIELD_IDS.fullName}
                    error={errors.fullName}
                    required
                  >
                    <Input
                      id={FIELD_IDS.fullName}
                      name="fullName"
                      type="text"
                      value={values.fullName}
                      onChange={(event) => setField('fullName', event.target.value)}
                      autoComplete="name"
                      placeholder="Ada Lovelace"
                      maxLength={100}
                      disabled={submitting}
                    />
                  </Field>
                ) : null}

                {mode !== 'reset' ? (
                  <Field
                    label="Email address"
                    htmlFor={FIELD_IDS.email}
                    error={errors.email}
                    required
                  >
                    <Input
                      id={FIELD_IDS.email}
                      name="email"
                      type="email"
                      value={values.email}
                      onChange={(event) => setField('email', event.target.value)}
                      autoComplete="email"
                      inputMode="email"
                      autoCapitalize="none"
                      spellCheck={false}
                      placeholder="you@example.com"
                      maxLength={150}
                      disabled={submitting}
                    />
                  </Field>
                ) : null}

                {mode === 'register' ? (
                  <Field
                    label="Phone number (optional)"
                    htmlFor={FIELD_IDS.phoneNumber}
                    error={errors.phoneNumber}
                    hint="Only used for booking updates."
                  >
                    <Input
                      id={FIELD_IDS.phoneNumber}
                      name="phoneNumber"
                      type="tel"
                      value={values.phoneNumber}
                      onChange={(event) => setField('phoneNumber', event.target.value)}
                      autoComplete="tel"
                      placeholder="+880 1XXX XXXXXX"
                      maxLength={20}
                      disabled={submitting}
                    />
                  </Field>
                ) : null}

                {mode === 'signin' ? (
                  <PasswordField
                    id={FIELD_IDS.password}
                    label="Password"
                    value={values.password}
                    onChange={(value) => setField('password', value)}
                    error={errors.password}
                    autoComplete="current-password"
                    placeholder="Your password"
                    disabled={submitting}
                  />
                ) : null}

                {mode === 'register' ? (
                  <PasswordField
                    id={FIELD_IDS.password}
                    label="Password"
                    value={values.password}
                    onChange={(value) => setField('password', value)}
                    error={errors.password}
                    hint={PASSWORD_HINT}
                    autoComplete="new-password"
                    placeholder="Create a password"
                    disabled={submitting}
                  />
                ) : null}

                {mode === 'forgot' && resetResult ? (
                  <div className="auth-notice" role="status">
                    <p>{resetResult.message}</p>
                    {resetResult.resetToken ? (
                      <>
                        <p className="auth-token-label">
                          Development reset token
                          {resetResult.expiresAt ? (
                            <span> · expires {formatDateTime(resetResult.expiresAt)}</span>
                          ) : null}
                        </p>
                        <code className="auth-token">{resetResult.resetToken}</code>
                        <Button
                          variant="secondary"
                          size="sm"
                          icon={<ArrowRight size={16} aria-hidden="true" />}
                          onClick={() => enterReset(resetResult?.resetToken ?? '')}
                        >
                          Continue to reset password
                        </Button>
                      </>
                    ) : (
                      <p className="auth-notice-hint">
                        Received a token another way?{' '}
                        <button
                          type="button"
                          className="auth-inline-link"
                          onClick={() => enterReset()}
                        >
                          Reset password
                        </button>
                      </p>
                    )}
                  </div>
                ) : null}

                {mode === 'reset' ? (
                  <>
                    <Field
                      label="Reset token"
                      htmlFor={FIELD_IDS.token}
                      error={errors.token}
                      hint="Paste the token from your recovery response or email."
                      required
                    >
                      <Input
                        id={FIELD_IDS.token}
                        name="token"
                        type="text"
                        value={values.token}
                        onChange={(event) => setField('token', event.target.value)}
                        autoComplete="one-time-code"
                        autoCapitalize="none"
                        spellCheck={false}
                        placeholder="Paste reset token"
                        disabled={submitting}
                      />
                    </Field>
                    <PasswordField
                      id={FIELD_IDS.newPassword}
                      label="New password"
                      value={values.newPassword}
                      onChange={(value) => setField('newPassword', value)}
                      error={errors.newPassword}
                      hint={PASSWORD_HINT}
                      autoComplete="new-password"
                      placeholder="Create a new password"
                      disabled={submitting}
                    />
                    <PasswordField
                      id={FIELD_IDS.confirmPassword}
                      label="Confirm new password"
                      value={values.confirmPassword}
                      onChange={(value) => setField('confirmPassword', value)}
                      error={errors.confirmPassword}
                      autoComplete="new-password"
                      placeholder="Repeat your new password"
                      disabled={submitting}
                    />
                  </>
                ) : null}

                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  fullWidth
                  loading={submitting}
                  className="auth-submit"
                  icon={
                    mode === 'signin' ? (
                      <LogIn size={18} aria-hidden="true" />
                    ) : mode === 'register' ? (
                      <UserPlus size={18} aria-hidden="true" />
                    ) : (
                      <KeyRound size={18} aria-hidden="true" />
                    )
                  }
                >
                  {mode === 'signin'
                    ? submitting
                      ? 'Signing in…'
                      : 'Sign in'
                    : mode === 'register'
                      ? submitting
                        ? 'Creating account…'
                        : 'Create account'
                      : mode === 'forgot'
                        ? submitting
                          ? 'Sending token…'
                          : 'Send reset token'
                        : submitting
                          ? 'Updating password…'
                          : 'Update password'}
                </Button>
              </form>

              <div className="auth-alt">
                {mode === 'signin' || mode === 'register' ? (
                  <p className="auth-switch">
                    Have a reset token?{' '}
                    <button type="button" className="auth-inline-link" onClick={() => enterReset()}>
                      Reset password
                    </button>
                  </p>
                ) : null}

                {mode === 'forgot' ? (
                  <p className="auth-switch">
                    Already have a token?{' '}
                    <button type="button" className="auth-inline-link" onClick={() => enterReset()}>
                      Reset password
                    </button>
                  </p>
                ) : null}

                {mode === 'reset' || mode === 'forgot' ? (
                  <p className="auth-switch">
                    <button
                      type="button"
                      className="auth-inline-link auth-inline-back"
                      onClick={() => {
                        focusAfterModeChange.current = true;
                        changeMode('signin');
                      }}
                    >
                      <ArrowLeft size={15} aria-hidden="true" />
                      Back to sign in
                    </button>
                  </p>
                ) : null}
              </div>
            </div>
          </div>

          <p className="auth-demo">
            <span className="auth-demo-label">Local demo</span>
            Operator account <code>operator@example.test</code> using the <code>Demo:Password</code>{' '}
            user-secret.
          </p>
        </div>
      </section>
    </main>
  );
}
