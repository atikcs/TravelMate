import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  CalendarDays,
  CircleAlert,
  KeyRound,
  LogOut,
  RefreshCw,
  Save,
} from 'lucide-react';
import { Avatar } from '../components/ui/Avatar';
import { Badge, type BadgeTone } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { EmptyState } from '../components/ui/EmptyState';
import { Field, Input, Select } from '../components/ui/Field';
import { PageHeader } from '../components/ui/PageHeader';
import { Skeleton } from '../components/ui/Skeleton';
import { useAppNavigate } from '../components/ui/AppLink';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { usersApi } from '../lib/api';
import { formatDate } from '../lib/format';
import type {
  TravelPreference,
  TravelPreferenceInput,
  UserProfile,
} from '../lib/types';
import '../styles/profile.css';

type LoadStatus = 'loading' | 'ready' | 'error';

interface ProfileFormState {
  fullName: string;
  phoneNumber: string;
  profileImageUrl: string;
}

type ProfileField = keyof ProfileFormState;
type ProfileErrors = Partial<Record<ProfileField, string>>;

interface PreferenceFormState {
  preferredSeatType: string;
  preferredBusType: string;
  budgetRange: string;
  travelStyle: string;
  preferredDepartureTime: string;
  destination: string;
  receivePromotions: boolean;
}

interface PreferenceErrors {
  destination?: string;
}

interface PasswordFormState {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

type PasswordField = keyof PasswordFormState;
type PasswordErrors = Partial<Record<PasswordField, string>>;

interface PreferenceOption {
  value: string;
  label: string;
}

const EMPTY_PROFILE_FORM: ProfileFormState = {
  fullName: '',
  phoneNumber: '',
  profileImageUrl: '',
};

const EMPTY_PREFERENCE_FORM: PreferenceFormState = {
  preferredSeatType: '',
  preferredBusType: '',
  budgetRange: '',
  travelStyle: '',
  preferredDepartureTime: '',
  destination: '',
  receivePromotions: false,
};

const EMPTY_PASSWORD_FORM: PasswordFormState = {
  currentPassword: '',
  newPassword: '',
  confirmPassword: '',
};

const SEAT_TYPE_OPTIONS: readonly PreferenceOption[] = [
  { value: 'Window', label: 'Window' },
  { value: 'Aisle', label: 'Aisle' },
  { value: 'Middle', label: 'Middle' },
];

const BUS_TYPE_OPTIONS: readonly PreferenceOption[] = [
  { value: 'AC', label: 'AC' },
  { value: 'Non-AC', label: 'Non-AC' },
  { value: 'Luxury', label: 'Luxury' },
  { value: 'Sleeper', label: 'Sleeper' },
];

const BUDGET_RANGE_OPTIONS: readonly PreferenceOption[] = [
  { value: 'Budget', label: 'Budget' },
  { value: 'MidRange', label: 'Mid-range' },
  { value: 'Premium', label: 'Premium' },
  { value: 'Luxury', label: 'Luxury' },
];

const TRAVEL_STYLE_OPTIONS: readonly PreferenceOption[] = [
  { value: 'Solo', label: 'Solo' },
  { value: 'Couple', label: 'Couple' },
  { value: 'Family', label: 'Family' },
  { value: 'Friends', label: 'Friends' },
  { value: 'Business', label: 'Business' },
];

const DEPARTURE_TIME_OPTIONS: readonly PreferenceOption[] = [
  { value: 'Morning', label: 'Morning' },
  { value: 'Afternoon', label: 'Afternoon' },
  { value: 'Evening', label: 'Evening' },
  { value: 'Night', label: 'Night' },
];

function errorText(error: unknown, fallback: string): string {
  return error instanceof Error && error.message.trim() ? error.message : fallback;
}

function focusField(id: string): void {
  document.getElementById(id)?.focus();
}

function roleTone(role: string): BadgeTone {
  const key = role.trim().toLowerCase();
  if (key === 'admin') return 'accent';
  if (key === 'transport operator') return 'sky';
  if (key === 'traveler') return 'sage';
  return 'neutral';
}

function sameProfile(current: UserProfile | null, next: UserProfile): boolean {
  if (!current) return false;
  return (
    current.id === next.id &&
    current.fullName === next.fullName &&
    current.email === next.email &&
    current.phoneNumber === next.phoneNumber &&
    current.profileImageUrl === next.profileImageUrl &&
    current.isActive === next.isActive &&
    current.createdAt === next.createdAt &&
    current.roles.length === next.roles.length &&
    current.roles.every((role, index) => role === next.roles[index])
  );
}

function toProfileForm(profile: UserProfile): ProfileFormState {
  return {
    fullName: profile.fullName,
    phoneNumber: profile.phoneNumber ?? '',
    profileImageUrl: profile.profileImageUrl ?? '',
  };
}

function toPreferenceForm(preference: TravelPreference): PreferenceFormState {
  return {
    preferredSeatType: preference.preferredSeatType ?? '',
    preferredBusType: preference.preferredBusType ?? '',
    budgetRange: preference.budgetRange ?? '',
    travelStyle: preference.travelStyle ?? '',
    preferredDepartureTime: preference.preferredDepartureTime ?? '',
    destination: preference.destination ?? '',
    receivePromotions: preference.receivePromotions,
  };
}

function validateProfile(form: ProfileFormState): ProfileErrors {
  const errors: ProfileErrors = {};
  const fullName = form.fullName.trim();

  if (!fullName) errors.fullName = 'Enter your full name.';
  else if (fullName.length < 2) errors.fullName = 'Full name must be at least 2 characters.';
  else if (fullName.length > 100) errors.fullName = 'Full name must be 100 characters or fewer.';

  if (form.phoneNumber.trim().length > 20) {
    errors.phoneNumber = 'Phone number must be 20 characters or fewer.';
  }

  if (form.profileImageUrl.trim().length > 500) {
    errors.profileImageUrl = 'Image URL must be 500 characters or fewer.';
  }

  return errors;
}

function validatePreferences(form: PreferenceFormState): PreferenceErrors {
  const errors: PreferenceErrors = {};
  if (form.destination.trim().length > 100) {
    errors.destination = 'Destination must be 100 characters or fewer.';
  }
  return errors;
}

function validatePassword(form: PasswordFormState): PasswordErrors {
  const errors: PasswordErrors = {};

  if (!form.currentPassword) {
    errors.currentPassword = 'Enter your current password.';
  }

  if (!form.newPassword) {
    errors.newPassword = 'Enter a new password.';
  } else if (form.newPassword.length < 8) {
    errors.newPassword = 'Use at least 8 characters.';
  } else if (form.newPassword.length > 128) {
    errors.newPassword = 'Use 128 characters or fewer.';
  } else if (!/[\p{L}]/u.test(form.newPassword) || !/\p{Nd}/u.test(form.newPassword)) {
    errors.newPassword = 'Include at least one letter and one digit.';
  }

  if (!form.confirmPassword) {
    errors.confirmPassword = 'Confirm your new password.';
  } else if (form.confirmPassword !== form.newPassword) {
    errors.confirmPassword = 'Passwords do not match.';
  }

  return errors;
}

function hasErrors(errors: object): boolean {
  return Object.values(errors).some(Boolean);
}

interface PreferenceSelectProps {
  id: string;
  label: string;
  value: string;
  options: readonly PreferenceOption[];
  disabled?: boolean;
  onChange: (value: string) => void;
}

function PreferenceSelect({
  id,
  label,
  value,
  options,
  disabled = false,
  onChange,
}: PreferenceSelectProps) {
  const known = options.some((option) => option.value === value);
  const current = value && !known ? [{ value, label: value }] : [];
  const choices = [...current, ...options];

  return (
    <Field label={label} htmlFor={id}>
      <Select
        id={id}
        name={id}
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
      >
        <option value="">No preference</option>
        {choices.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </Select>
    </Field>
  );
}

function ProfileLoadingState() {
  return (
    <div className="profile-loading" aria-busy="true">
      <p className="sr-only" role="status">
        Loading your profile…
      </p>
      <div className="surface profile-hero profile-skeleton-hero" aria-hidden="true">
        <Skeleton variant="circle" width="5.5rem" height="5.5rem" />
        <div className="profile-skeleton-copy">
          <Skeleton width="10rem" height="2.1rem" />
          <Skeleton width="13rem" height="0.95rem" />
          <Skeleton width="8rem" height="1.65rem" />
        </div>
      </div>
      <div className="profile-grid" aria-hidden="true">
        {[0, 1, 2].map((slot) => (
          <div key={slot} className="surface profile-card profile-skeleton-card">
            <Skeleton width="38%" height="1.55rem" />
            <Skeleton width="68%" height="0.85rem" />
            <div className="profile-skeleton-fields">
              <Skeleton width="100%" height="2.875rem" />
              <Skeleton width="100%" height="2.875rem" />
              <Skeleton width="100%" height="2.875rem" />
            </div>
            <Skeleton width="7.5rem" height="2.75rem" className="profile-skeleton-button" />
          </div>
        ))}
      </div>
    </div>
  );
}

export default function ProfilePage() {
  const { user: authUser, updateUser, logout } = useAuth();
  const toast = useToast();
  const navigate = useAppNavigate();

  const [status, setStatus] = useState<LoadStatus>('loading');
  const [error, setError] = useState('');
  const [loadKey, setLoadKey] = useState(0);
  const [profile, setProfile] = useState<UserProfile | null>(null);

  const [details, setDetails] = useState<ProfileFormState>(EMPTY_PROFILE_FORM);
  const [detailErrors, setDetailErrors] = useState<ProfileErrors>({});
  const [savingDetails, setSavingDetails] = useState(false);

  const [preferences, setPreferences] = useState<PreferenceFormState>(EMPTY_PREFERENCE_FORM);
  const [preferenceErrors, setPreferenceErrors] = useState<PreferenceErrors>({});
  const [savingPreferences, setSavingPreferences] = useState(false);

  const [password, setPassword] = useState<PasswordFormState>(EMPTY_PASSWORD_FORM);
  const [passwordErrors, setPasswordErrors] = useState<PasswordErrors>({});
  const [savingPassword, setSavingPassword] = useState(false);

  const [signingOut, setSigningOut] = useState(false);

  const aliveRef = useRef(true);
  useEffect(() => {
    aliveRef.current = true;
    return () => {
      aliveRef.current = false;
    };
  }, []);

  const authUserRef = useRef(authUser);
  useEffect(() => {
    authUserRef.current = authUser;
  }, [authUser]);

  // Fetch profile and preferences together; keep auth context in sync with the fresh profile.
  useEffect(() => {
    let cancelled = false;
    setStatus('loading');
    setError('');

    (async () => {
      const [meResult, preferenceResult] = await Promise.allSettled([
        usersApi.me(),
        usersApi.getPreferences(),
      ]);
      if (cancelled) return;

      if (meResult.status === 'fulfilled') {
        const me = meResult.value;
        if (!sameProfile(authUserRef.current, me)) updateUser(me);
        setProfile(me);
        setDetails(toProfileForm(me));
        setDetailErrors({});
      }

      if (meResult.status === 'rejected' || preferenceResult.status === 'rejected') {
        const reason =
          meResult.status === 'rejected'
            ? meResult.reason
            : preferenceResult.status === 'rejected'
              ? preferenceResult.reason
              : null;
        setError(errorText(reason, 'We could not load your profile. Please try again.'));
        setStatus('error');
        return;
      }

      setPreferences(toPreferenceForm(preferenceResult.value));
      setPreferenceErrors({});
      setStatus('ready');
    })().catch((err) => {
      if (cancelled) return;
      setError(errorText(err, 'We could not load your profile. Please try again.'));
      setStatus('error');
    });

    return () => {
      cancelled = true;
    };
  }, [loadKey, updateUser]);

  const handleRetry = () => setLoadKey((key) => key + 1);

  function updateDetail(field: ProfileField, value: string) {
    setDetails((prev) => ({ ...prev, [field]: value }));
    setDetailErrors((prev) => (prev[field] ? { ...prev, [field]: undefined } : prev));
  }

  async function handleDetailsSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (savingDetails) return;

    const errors = validateProfile(details);
    if (hasErrors(errors)) {
      setDetailErrors(errors);
      if (errors.fullName) focusField('profile-full-name');
      else if (errors.phoneNumber) focusField('profile-phone');
      else if (errors.profileImageUrl) focusField('profile-image-url');
      return;
    }

    setDetailErrors({});
    setSavingDetails(true);
    try {
      const updated = await usersApi.updateMe({
        fullName: details.fullName.trim(),
        phoneNumber: details.phoneNumber.trim() || null,
        profileImageUrl: details.profileImageUrl.trim() || null,
      });
      updateUser(updated);
      if (!aliveRef.current) return;
      setProfile(updated);
      setDetails(toProfileForm(updated));
      toast.success('Profile details saved.');
    } catch (err) {
      if (aliveRef.current) {
        toast.error(errorText(err, 'We could not save your details. Please try again.'));
      }
    } finally {
      if (aliveRef.current) setSavingDetails(false);
    }
  }

  function updatePreference<K extends keyof PreferenceFormState>(
    field: K,
    value: PreferenceFormState[K],
  ) {
    setPreferences((prev) => ({ ...prev, [field]: value }));
    if (field === 'destination') {
      setPreferenceErrors((prev) => (prev.destination ? { ...prev, destination: undefined } : prev));
    }
  }

  async function handlePreferencesSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (savingPreferences) return;

    const errors = validatePreferences(preferences);
    if (hasErrors(errors)) {
      setPreferenceErrors(errors);
      if (errors.destination) focusField('pref-destination');
      return;
    }

    setPreferenceErrors({});
    setSavingPreferences(true);
    const payload: TravelPreferenceInput = {
      preferredSeatType: preferences.preferredSeatType || null,
      preferredBusType: preferences.preferredBusType || null,
      budgetRange: preferences.budgetRange || null,
      travelStyle: preferences.travelStyle || null,
      preferredDepartureTime: preferences.preferredDepartureTime || null,
      destination: preferences.destination.trim() || null,
      receivePromotions: preferences.receivePromotions,
    };

    try {
      const saved = await usersApi.updatePreferences(payload);
      if (!aliveRef.current) return;
      setPreferences(toPreferenceForm(saved));
      toast.success('Travel preferences saved.');
    } catch (err) {
      if (aliveRef.current) {
        toast.error(errorText(err, 'We could not save your preferences. Please try again.'));
      }
    } finally {
      if (aliveRef.current) setSavingPreferences(false);
    }
  }

  function updatePassword(field: PasswordField, value: string) {
    setPassword((prev) => ({ ...prev, [field]: value }));
    setPasswordErrors((prev) => (prev[field] ? { ...prev, [field]: undefined } : prev));
  }

  async function handlePasswordSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (savingPassword) return;

    const errors = validatePassword(password);
    if (hasErrors(errors)) {
      setPasswordErrors(errors);
      if (errors.currentPassword) focusField('password-current');
      else if (errors.newPassword) focusField('password-new');
      else if (errors.confirmPassword) focusField('password-confirm');
      return;
    }

    setPasswordErrors({});
    setSavingPassword(true);
    try {
      const result = await usersApi.changePassword({
        currentPassword: password.currentPassword,
        newPassword: password.newPassword,
        confirmPassword: password.confirmPassword,
      });
      if (!aliveRef.current) return;
      setPassword(EMPTY_PASSWORD_FORM);
      toast.success(result?.message?.trim() || 'Password changed successfully.');
    } catch (err) {
      if (!aliveRef.current) return;
      const message = errorText(err, 'We could not change your password. Please try again.');
      if (/current password/i.test(message)) {
        setPasswordErrors((prev) => ({ ...prev, currentPassword: message }));
        focusField('password-current');
      }
      toast.error(message);
    } finally {
      if (aliveRef.current) setSavingPassword(false);
    }
  }

  async function handleSignOut() {
    if (signingOut) return;
    setSigningOut(true);
    try {
      await logout();
      toast.info('You have been signed out.');
      navigate('/login', { replace: true });
    } catch (err) {
      if (aliveRef.current) {
        setSigningOut(false);
        toast.error(errorText(err, 'We could not sign you out. Please try again.'));
      }
    }
  }

  const roles = profile && profile.roles.length > 0 ? profile.roles : ['Traveler'];

  return (
    <div className="page profile-page">
      <div className="container">
        <PageHeader
          eyebrow="Your account"
          title="Your travel profile."
          description="Keep your details current and tell TravelMate how you like to go, so every ticket, tour and recommendation fits a little better."
        />

        {status === 'loading' ? <ProfileLoadingState /> : null}

        {status === 'error' ? (
          <EmptyState
            headingLevel={2}
            icon={CircleAlert}
            title="We couldn't load your profile"
            description={error}
            action={
              <Button
                variant="primary"
                icon={<RefreshCw size={16} strokeWidth={2.2} aria-hidden="true" />}
                onClick={handleRetry}
              >
                Try again
              </Button>
            }
          />
        ) : null}

        {status === 'ready' && profile ? (
          <div className="profile-content">
            <section className="surface profile-hero" aria-labelledby="profile-hero-name">
              <Avatar
                name={profile.fullName}
                src={profile.profileImageUrl}
                size="lg"
                className="profile-hero-avatar"
              />
              <div className="profile-hero-copy">
                <h2 id="profile-hero-name" className="display-md profile-hero-name">
                  {profile.fullName}
                </h2>
                <p className="profile-hero-email">{profile.email}</p>
                <div className="profile-hero-badges">
                  {roles.map((role) => (
                    <Badge key={role} tone={roleTone(role)}>
                      {role}
                    </Badge>
                  ))}
                </div>
                <p className="profile-hero-meta">
                  <CalendarDays size={15} strokeWidth={2} aria-hidden="true" />
                  <span>Member since {formatDate(profile.createdAt)}</span>
                </p>
              </div>
              <div className="profile-hero-actions">
                <Button
                  variant="secondary"
                  icon={<LogOut size={17} strokeWidth={2.1} aria-hidden="true" />}
                  loading={signingOut}
                  onClick={handleSignOut}
                >
                  Sign out
                </Button>
              </div>
            </section>

            <div className="profile-grid">
              <section
                className="surface profile-card profile-card-details"
                aria-labelledby="profile-details-title"
              >
                <header className="profile-card-head">
                  <p className="eyebrow eyebrow-plain">Personal details</p>
                  <h2 id="profile-details-title" className="profile-card-title">
                    The essentials.
                  </h2>
                  <p className="profile-card-desc">
                    Your name, phone number and the photo we show beside your bookings.
                  </p>
                </header>
                <form
                  className="profile-form"
                  onSubmit={handleDetailsSubmit}
                  noValidate
                  aria-busy={savingDetails || undefined}
                >
                  <div className="form-grid">
                    <Field
                      label="Full name"
                      htmlFor="profile-full-name"
                      required
                      error={detailErrors.fullName}
                      className="field-span"
                    >
                      <Input
                        id="profile-full-name"
                        name="fullName"
                        type="text"
                        autoComplete="name"
                        placeholder="Your full name"
                        value={details.fullName}
                        onChange={(event) => updateDetail('fullName', event.target.value)}
                        disabled={savingDetails}
                        maxLength={100}
                      />
                    </Field>
                    <Field
                      label="Phone number"
                      htmlFor="profile-phone"
                      hint="Optional"
                      error={detailErrors.phoneNumber}
                    >
                      <Input
                        id="profile-phone"
                        name="phoneNumber"
                        type="tel"
                        autoComplete="tel"
                        inputMode="tel"
                        placeholder="+880 1XXX XXXXXX"
                        value={details.phoneNumber}
                        onChange={(event) => updateDetail('phoneNumber', event.target.value)}
                        disabled={savingDetails}
                        maxLength={20}
                      />
                    </Field>
                    <Field
                      label="Profile image URL"
                      htmlFor="profile-image-url"
                      hint="Optional"
                      error={detailErrors.profileImageUrl}
                    >
                      <Input
                        id="profile-image-url"
                        name="profileImageUrl"
                        type="url"
                        inputMode="url"
                        autoComplete="off"
                        spellCheck={false}
                        placeholder="https://example.com/photo.jpg"
                        value={details.profileImageUrl}
                        onChange={(event) => updateDetail('profileImageUrl', event.target.value)}
                        disabled={savingDetails}
                        maxLength={500}
                      />
                    </Field>
                  </div>
                  <div className="form-actions">
                    <Button
                      type="submit"
                      variant="primary"
                      loading={savingDetails}
                      icon={<Save size={16} strokeWidth={2.1} aria-hidden="true" />}
                    >
                      Save details
                    </Button>
                  </div>
                </form>
              </section>

              <section
                className="surface profile-card profile-card-preferences"
                aria-labelledby="profile-prefs-title"
              >
                <header className="profile-card-head">
                  <p className="eyebrow eyebrow-plain">Travel preferences</p>
                  <h2 id="profile-prefs-title" className="profile-card-title">
                    How you like to go.
                  </h2>
                  <p className="profile-card-desc">
                    Defaults we keep in mind for seats, budgets and departure times.
                  </p>
                </header>
                <form
                  className="profile-form"
                  onSubmit={handlePreferencesSubmit}
                  noValidate
                  aria-busy={savingPreferences || undefined}
                >
                  <div className="form-grid">
                    <PreferenceSelect
                      id="pref-seat-type"
                      label="Preferred seat type"
                      value={preferences.preferredSeatType}
                      options={SEAT_TYPE_OPTIONS}
                      disabled={savingPreferences}
                      onChange={(value) => updatePreference('preferredSeatType', value)}
                    />
                    <PreferenceSelect
                      id="pref-bus-type"
                      label="Preferred bus type"
                      value={preferences.preferredBusType}
                      options={BUS_TYPE_OPTIONS}
                      disabled={savingPreferences}
                      onChange={(value) => updatePreference('preferredBusType', value)}
                    />
                    <PreferenceSelect
                      id="pref-budget-range"
                      label="Budget range"
                      value={preferences.budgetRange}
                      options={BUDGET_RANGE_OPTIONS}
                      disabled={savingPreferences}
                      onChange={(value) => updatePreference('budgetRange', value)}
                    />
                    <PreferenceSelect
                      id="pref-travel-style"
                      label="Travel style"
                      value={preferences.travelStyle}
                      options={TRAVEL_STYLE_OPTIONS}
                      disabled={savingPreferences}
                      onChange={(value) => updatePreference('travelStyle', value)}
                    />
                    <PreferenceSelect
                      id="pref-departure-time"
                      label="Preferred departure time"
                      value={preferences.preferredDepartureTime}
                      options={DEPARTURE_TIME_OPTIONS}
                      disabled={savingPreferences}
                      onChange={(value) => updatePreference('preferredDepartureTime', value)}
                    />
                    <Field
                      label="Destination"
                      htmlFor="pref-destination"
                      error={preferenceErrors.destination}
                    >
                      <Input
                        id="pref-destination"
                        name="destination"
                        type="text"
                        autoComplete="off"
                        placeholder="e.g. Sylhet"
                        value={preferences.destination}
                        onChange={(event) => updatePreference('destination', event.target.value)}
                        disabled={savingPreferences}
                        maxLength={100}
                      />
                    </Field>
                    <label className="checkbox-row field-span" htmlFor="pref-promotions">
                      <input
                        id="pref-promotions"
                        name="receivePromotions"
                        type="checkbox"
                        checked={preferences.receivePromotions}
                        onChange={(event) =>
                          updatePreference('receivePromotions', event.target.checked)
                        }
                        disabled={savingPreferences}
                      />
                      <span>
                        <strong className="profile-checkbox-title">Receive promotions</strong>
                        <span className="field-hint profile-checkbox-hint">
                          Occasional offers, seasonal ideas and fare drops.
                        </span>
                      </span>
                    </label>
                  </div>
                  <div className="form-actions">
                    <Button
                      type="submit"
                      variant="primary"
                      loading={savingPreferences}
                      icon={<Save size={16} strokeWidth={2.1} aria-hidden="true" />}
                    >
                      Save preferences
                    </Button>
                  </div>
                </form>
              </section>

              <section
                className="surface profile-card profile-card-password"
                aria-labelledby="profile-password-title"
              >
                <header className="profile-card-head">
                  <p className="eyebrow eyebrow-plain">Security</p>
                  <h2 id="profile-password-title" className="profile-card-title">
                    Change your password.
                  </h2>
                  <p className="profile-card-desc">
                    Update the password you use to sign in to TravelMate.
                  </p>
                </header>
                <form
                  className="profile-form"
                  onSubmit={handlePasswordSubmit}
                  noValidate
                  aria-busy={savingPassword || undefined}
                >
                  <div className="form-grid">
                    <Field
                      label="Current password"
                      htmlFor="password-current"
                      required
                      error={passwordErrors.currentPassword}
                      className="field-span"
                    >
                      <Input
                        id="password-current"
                        name="currentPassword"
                        type="password"
                        autoComplete="current-password"
                        value={password.currentPassword}
                        onChange={(event) => updatePassword('currentPassword', event.target.value)}
                        disabled={savingPassword}
                      />
                    </Field>
                    <Field
                      label="New password"
                      htmlFor="password-new"
                      required
                      hint="At least 8 characters, including one letter and one digit."
                      error={passwordErrors.newPassword}
                    >
                      <Input
                        id="password-new"
                        name="newPassword"
                        type="password"
                        autoComplete="new-password"
                        value={password.newPassword}
                        onChange={(event) => updatePassword('newPassword', event.target.value)}
                        disabled={savingPassword}
                      />
                    </Field>
                    <Field
                      label="Confirm new password"
                      htmlFor="password-confirm"
                      required
                      error={passwordErrors.confirmPassword}
                    >
                      <Input
                        id="password-confirm"
                        name="confirmPassword"
                        type="password"
                        autoComplete="new-password"
                        value={password.confirmPassword}
                        onChange={(event) => updatePassword('confirmPassword', event.target.value)}
                        disabled={savingPassword}
                      />
                    </Field>
                  </div>
                  <div className="form-actions">
                    <Button
                      type="submit"
                      variant="primary"
                      loading={savingPassword}
                      icon={<KeyRound size={16} strokeWidth={2.1} aria-hidden="true" />}
                    >
                      Update password
                    </Button>
                  </div>
                </form>
              </section>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
