// ============================================================
// FILE: src/pages/account/register.tsx
// Sign-up by phone (default) or email. Both confirm the phone and
// the email with a code before the account is created.
// ============================================================

import React, { useState, useEffect, useRef, useCallback } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import {
  Mail, User, Phone, Eye, EyeOff, Loader, Check,
  XCircle, ArrowLeft, Flame, MapPin, Truck, Wallet,
} from 'lucide-react';
import { useAuth } from '@/lib/context/AuthContext';
import toast from 'react-hot-toast';

// ── API ─────────────────────────────────────────────────────────────
const API_BASE =
  (process.env.NEXT_PUBLIC_API_URL || 'https://aquagas-backend.onrender.com/api/v1')
    .replace(/\/$/, '') + '/auth';

async function apiPost<T = any>(path: string, body: object): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(body),
  });
  const ct = res.headers.get('content-type') ?? '';
  if (!ct.includes('application/json'))
    throw new Error(`Server error (${res.status}) — check NEXT_PUBLIC_API_URL`);
  const data = await res.json();
  if (!res.ok) throw new Error(data.error ?? `Request failed (${res.status})`);
  return data as T;
}

// Saves the session from an OTP sign-in
function storeTokens(token: string, refreshToken?: string) {
  localStorage.setItem('authToken', token);
  localStorage.setItem('lastActiveAt', Date.now().toString());
  if (refreshToken) localStorage.setItem('refreshToken', refreshToken);
  else localStorage.removeItem('refreshToken');
}

// ── Validators ───────────────────────────────────────────────────────
const isValidEmail   = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
const isValidPhone   = (v: string) => /^(\+254|0)[17]\d{8}$/.test(v);
const formatPhone    = (v: string) => v.startsWith('0') ? '+254' + v.slice(1) : v;
const normalizeEmail = (v: string) => v.trim().toLowerCase();

const PASSWORD_RULES: [string, (pw: string) => boolean][] = [
  ['8+ characters', pw => pw.length >= 8],
  ['Uppercase', pw => /[A-Z]/.test(pw)],
  ['Lowercase', pw => /[a-z]/.test(pw)],
  ['Number', pw => /\d/.test(pw)],
];

type Step =
  | 'method'
  | 'phone-entry'
  | 'phone-otp'
  | 'phone-login-otp'      // 2FA: existing account, email code to finish login
  | 'phone-profile'
  | 'phone-verify-email'   // new-user phone flow: final email OTP before account is created
  | 'email-form'
  | 'email-verify-email'   // email-first flow: step 2 — verify emailed code
  | 'email-verify-phone';  // email-first flow: step 3 — verify phone code, then account is created

// ── Building blocks ──────────────────────────────────────────────────
const inputBase =
  'w-full rounded-xl border bg-white py-3 pl-11 text-base text-slate-900 placeholder:text-slate-400 outline-none transition focus:ring-2 focus:ring-emerald-500 focus:border-transparent';

const Field: React.FC<
  React.InputHTMLAttributes<HTMLInputElement> & {
    label: string; error?: string; hint?: string; icon: React.ReactNode; suffix?: React.ReactNode;
  }
> = ({ label, error, hint, icon, suffix, id, ...props }) => (
  <div>
    <label htmlFor={id} className="mb-1.5 block text-sm font-semibold text-slate-700">{label}</label>
    <div className="relative">
      <span className="pointer-events-none absolute left-3.5 top-1/2 flex -translate-y-1/2 text-slate-400">{icon}</span>
      <input
        id={id}
        aria-invalid={!!error}
        {...props}
        className={`${inputBase} ${suffix ? 'pr-12' : 'pr-4'} ${error ? 'border-red-400 bg-red-50' : 'border-slate-200'}`}
      />
      {suffix && <span className="absolute right-2 top-1/2 flex -translate-y-1/2">{suffix}</span>}
    </div>
    {error ? (
      <p className="mt-1.5 flex items-center gap-1 text-xs font-medium text-red-600"><XCircle size={12} />{error}</p>
    ) : hint ? (
      <p className="mt-1.5 text-xs text-slate-500">{hint}</p>
    ) : null}
  </div>
);

const PasswordField: React.FC<{
  id: string; value: string; error?: string; show: boolean; onToggle: () => void; onChange: (v: string) => void;
}> = ({ id, value, error, show, onToggle, onChange }) => (
  <div>
    <Field
      id={id} label="Password" error={error} icon={<ShieldIcon />}
      type={show ? 'text' : 'password'} autoComplete="new-password" placeholder="Create a password"
      value={value} onChange={e => onChange(e.target.value)}
      suffix={
        <button type="button" onClick={onToggle} aria-label={show ? 'Hide password' : 'Show password'}
          className="rounded-lg p-2 text-slate-400 hover:text-slate-700">
          {show ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      }
    />
    <ul className="mt-2 flex flex-wrap gap-x-3 gap-y-1">
      {PASSWORD_RULES.map(([rule, passes]) => (
        <li key={rule} className={`flex items-center gap-1 text-xs ${passes(value) ? 'font-semibold text-emerald-700' : 'text-slate-400'}`}>
          <Check size={12} />{rule}
        </li>
      ))}
    </ul>
  </div>
);

const ShieldIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <rect x="4" y="11" width="16" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" />
  </svg>
);

// One real input behind six boxes, so SMS autofill and paste work.
const CodeInput: React.FC<{ value: string; error: boolean; onChange: (v: string) => void; onComplete: (v: string) => void }> = ({
  value, error, onChange, onComplete,
}) => (
  <div className="relative">
    <input
      autoFocus
      aria-label="6-digit code"
      inputMode="numeric"
      autoComplete="one-time-code"
      value={value}
      onChange={e => {
        const next = e.target.value.replace(/\D/g, '').slice(0, 6);
        onChange(next);
        if (next.length === 6 && next !== value) onComplete(next);
      }}
      className="peer absolute inset-0 z-10 h-full w-full cursor-text opacity-0"
    />
    <div className="grid grid-cols-6 gap-2 rounded-xl peer-focus:[&>div[data-active=true]]:border-emerald-500 peer-focus:[&>div[data-active=true]]:ring-2 peer-focus:[&>div[data-active=true]]:ring-emerald-200">
      {Array.from({ length: 6 }, (_, i) => (
        <div key={i} data-active={i === Math.min(value.length, 5)}
          className={`flex h-14 items-center justify-center rounded-xl border-2 text-2xl font-bold ${
            error ? 'border-red-300 bg-red-50 text-red-700' : value[i] ? 'border-emerald-500 bg-emerald-50 text-emerald-900' : 'border-slate-200 bg-white'
          }`}>
          {value[i]}
        </div>
      ))}
    </div>
  </div>
);

const Submit: React.FC<{ busy: boolean; disabled?: boolean; busyText: string; children: React.ReactNode }> = ({
  busy, disabled, busyText, children,
}) => (
  <button type="submit" disabled={busy || disabled}
    className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3.5 text-base font-bold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50">
    {busy ? <><Loader size={18} className="animate-spin" />{busyText}</> : children}
  </button>
);

const Heading: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <div className="mb-6">
    <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 md:text-3xl">{title}</h1>
    <p className="mt-1.5 text-sm text-slate-500">{children}</p>
  </div>
);

const Terms = () => (
  <p className="text-center text-xs leading-relaxed text-slate-500">
    By continuing you agree to our{' '}
    <Link href="/terms" className="font-semibold text-emerald-700 underline">Terms</Link> and{' '}
    <Link href="/privacy" className="font-semibold text-emerald-700 underline">Privacy Policy</Link>.
  </p>
);

const CodeStep: React.FC<{
  title: string; sentTo: React.ReactNode; value: string; error: boolean; busy: boolean;
  submitText: string; countdown: number;
  onChange: (v: string) => void; onVerify: (code?: string) => void; onResend?: () => void;
}> = ({ title, sentTo, value, error, busy, submitText, countdown, onChange, onVerify, onResend }) => (
  <form onSubmit={e => { e.preventDefault(); onVerify(); }} className="space-y-5">
    <Heading title={title}>{sentTo}</Heading>
    <CodeInput value={value} error={error} onChange={onChange} onComplete={code => { if (!busy) onVerify(code); }} />
    {error && (
      <p role="alert" className="flex items-center justify-center gap-1.5 text-sm font-medium text-red-600">
        <XCircle size={14} />Incorrect or expired code
      </p>
    )}
    <Submit busy={busy} busyText="Checking…" disabled={value.length !== 6}>{submitText}</Submit>
    {onResend && (
      <p className="text-center text-sm text-slate-500">
        {countdown > 0 ? <>Resend code in {countdown}s</> : (
          <button type="button" onClick={onResend} disabled={busy} className="font-semibold text-emerald-700">Resend code</button>
        )}
      </p>
    )}
  </form>
);

const SidePanel = () => (
  <aside className="relative hidden overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-700 via-emerald-800 to-slate-900 p-10 text-white lg:flex lg:flex-col lg:justify-center">
    <div aria-hidden="true" className="absolute -right-20 -top-20 h-64 w-64 rounded-full bg-emerald-400/20 blur-3xl" />
    <div className="relative">
      <p className="text-3xl font-extrabold leading-tight tracking-tight">Cooking gas,<br />delivered to your door.</p>
      <ul className="mt-8 space-y-4">
        {[
          [<MapPin key="m" size={18} />, 'Order from gas shops near you'],
          [<Truck key="t" size={18} />, 'Follow your delivery as it comes'],
          [<Wallet key="w" size={18} />, 'Pay by M-Pesa, card or cash'],
        ].map(([icon, text]) => (
          <li key={text as string} className="flex items-center gap-3 text-emerald-50">
            <span className="flex h-10 w-10 flex-none items-center justify-center rounded-xl bg-white/10">{icon}</span>
            {text}
          </li>
        ))}
      </ul>
    </div>
  </aside>
);

// Where each step sits in its sign-up path: [current, total]
const PROGRESS: Partial<Record<Step, [number, number]>> = {
  'phone-entry': [1, 4], 'phone-otp': [2, 4], 'phone-profile': [3, 4], 'phone-verify-email': [4, 4],
  'email-form': [1, 3], 'email-verify-email': [2, 3], 'email-verify-phone': [3, 3],
};

// ── Page ──────────────────────────────────────────────────────────────
export default function RegisterPage() {
  const router = useRouter();

  // ── FIX: also pull refreshUser so phone flows can hydrate context ──
  const { refreshUser, isAuthenticated, loading } = useAuth();

  const [step, setStep]           = useState<Step>('phone-entry');
  const [busy, setBusy]           = useState(false);

  const [phone, setPhone]         = useState('');
  const [otp, setOtp]             = useState('');
  const [otpErr, setOtpErr]       = useState(false);
  const [countdown, setCountdown] = useState(0);
  const timerRef                  = useRef<NodeJS.Timeout>();

  const [prof, setProf] = useState({ fn: '', ln: '', email: '', pw: '', setPw: false });
  const [showPw, setShowPw] = useState(false);

  // 2FA login (existing account found during phone-entry)
  const [loginOtp, setLoginOtp]       = useState('');
  const [loginOtpErr, setLoginOtpErr] = useState(false);
  const [maskedEmail, setMaskedEmail] = useState('');

  // Phone-first flow: final email OTP before the account is created
  const [phoneEmailOtp, setPhoneEmailOtp]       = useState('');
  const [phoneEmailOtpErr, setPhoneEmailOtpErr] = useState(false);

  const [ef, setEf]     = useState({ name: '', email: '', phone: '', pw: '' });
  const [errs, setErrs] = useState<Record<string, string>>({});
  const [showEPw, setShowEPw] = useState(false);

  // Email-first flow: step 2 (email OTP) and step 3 (phone OTP)
  const [emailStepOtp, setEmailStepOtp]       = useState('');
  const [emailStepOtpErr, setEmailStepOtpErr] = useState(false);
  const [emailPhoneOtp, setEmailPhoneOtp]       = useState('');
  const [emailPhoneOtpErr, setEmailPhoneOtpErr] = useState(false);

  useEffect(() => {
    if (!loading && isAuthenticated) router.replace('/account');
  }, [isAuthenticated, loading]);

  const startTimer = useCallback(() => {
    setCountdown(60);
    clearInterval(timerRef.current);
    timerRef.current = setInterval(() =>
      setCountdown(c => { if (c <= 1) { clearInterval(timerRef.current); return 0; } return c - 1; }), 1000);
  }, []);
  useEffect(() => () => clearInterval(timerRef.current), []);

  // ── SEND OTP ────────────────────────────────────────────────────────
  const sendOTP = async () => {
    if (!isValidPhone(phone.trim())) {
      toast.error('Enter a valid Kenyan number (07xx or +254 7xx)');
      return;
    }
    setBusy(true);
    try {
      await apiPost('/send-otp', { phone: formatPhone(phone.trim()) });
      startTimer();
      setStep('phone-otp');
      toast.success('Verification code sent!');
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  };

  // ── VERIFY OTP ──────────────────────────────────────────────────────
  // FIX: when the user already exists, the backend returns a token but
  // the old code only wrote it to localStorage — AuthContext.user was
  // never updated, so isAuthenticated stayed false on /account.
  // Now we call refreshUser() so the context is fully hydrated first.
  //
  // UPDATED: existing accounts with an email on file no longer get a
  // token from this step alone — the backend now requires a second
  // factor (a code emailed to the account's address) before granting
  // access. Only accounts with no email on file still log in directly.
  const verifyOTP = async (code: string = otp) => {
    if (code.length !== 6) { setOtpErr(true); return; }
    setBusy(true); setOtpErr(false);
    try {
      const data = await apiPost<{
        verified: boolean;
        token?: string;
        refreshToken?: string;
        isNewUser?: boolean;
        accountExists?: boolean;
        requiresEmailOtp?: boolean;
        maskedEmail?: string;
      }>('/verify-otp', { phone: formatPhone(phone.trim()), otp: code });

      if (data.requiresEmailOtp) {
        // Existing account, second factor required — a code was just
        // emailed to the address on file.
        setMaskedEmail(data.maskedEmail || '');
        startTimer();
        setStep('phone-login-otp');
        return;
      }

      if (data.token) {
        // Existing account with no email on file — phone alone is enough.
        storeTokens(data.token, data.refreshToken);
        await refreshUser();
        toast.success('Welcome back!');
        router.push('/account');
        return;
      }

      // New user — complete profile
      setStep('phone-profile');
    } catch (e: any) {
      setOtpErr(true);
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  };

  // ── VERIFY LOGIN EMAIL OTP (2FA second factor) ─────────────────────
  const verifyLoginEmailOtp = async (code: string = loginOtp) => {
    if (code.length !== 6) { setLoginOtpErr(true); return; }
    setBusy(true); setLoginOtpErr(false);
    try {
      const data = await apiPost<{ token?: string; refreshToken?: string }>('/verify-login-email-otp', {
        phone: formatPhone(phone.trim()),
        otp: code,
      });
      if (data.token) {
        storeTokens(data.token, data.refreshToken);
        await refreshUser();
      }
      toast.success('Welcome back!');
      router.push('/account');
    } catch (e: any) {
      setLoginOtpErr(true);
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  };

  // ── PHONE REGISTER — STEP 1: submit profile, triggers email OTP ────
  // UPDATED: this no longer creates the account directly. Email is now
  // required (it's the second verification factor) — the account is only
  // created once that email code is confirmed, in verifyPhoneRegEmailOtp.
  const phoneRegister = async () => {
    const e: Record<string, string> = {};
    if (prof.fn.trim().length < 2) e.fn = 'Required (min 2 chars)';
    if (prof.ln.trim().length < 2) e.ln = 'Required (min 2 chars)';
    if (!prof.email.trim()) e.email = 'Email is required to verify your account';
    else if (!isValidEmail(prof.email)) e.email = 'Invalid email';
    if (prof.setPw) {
      if (prof.pw.length < 8)
        e.pw = 'Min 8 characters';
      else if (!/[A-Z]/.test(prof.pw) || !/[a-z]/.test(prof.pw) || !/\d/.test(prof.pw))
        e.pw = 'Needs uppercase, lowercase & number';
    }
    setErrs(e);
    if (Object.keys(e).length) return;

    setBusy(true);
    try {
      const body: Record<string, any> = {
        phone:     formatPhone(phone.trim()),
        firstName: prof.fn.trim(),
        lastName:  prof.ln.trim(),
        email:     normalizeEmail(prof.email),
      };
      if (prof.setPw && prof.pw) body.password = prof.pw;

      await apiPost('/register/phone/start', body);
      startTimer();
      setStep('phone-verify-email');
      toast.success('Code sent to your email');
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  };

  // ── PHONE REGISTER — STEP 2: verify emailed code, account is created ──
  const verifyPhoneRegEmailOtp = async (code: string = phoneEmailOtp) => {
    if (code.length !== 6) { setPhoneEmailOtpErr(true); return; }
    setBusy(true); setPhoneEmailOtpErr(false);
    try {
      await apiPost('/register/phone/verify-email', {
        phone: formatPhone(phone.trim()),
        otp: code,
      });
      toast.success('Account created! Please log in.');
      router.push('/account/login');
    } catch (e: any) {
      setPhoneEmailOtpErr(true);
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  };

  const resendPhoneRegEmailOtp = async () => {
    setBusy(true);
    try {
      await apiPost('/register/phone/resend-email-otp', { phone: formatPhone(phone.trim()) });
      startTimer();
      toast.success('Code resent');
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  };

  // ── EMAIL REGISTER — STEP 1: submit form, triggers email OTP ───────
  // UPDATED: no longer creates the account or logs the user in directly.
  // The account is only created after both the email code (step 2) and
  // the phone code (step 3) are confirmed.
  const emailRegister = async (ev: React.FormEvent) => {
    ev.preventDefault();
    const e: Record<string, string> = {};
    if (ef.name.trim().length < 2)   e.name  = 'Full name required (min 2 chars)';
    if (!ef.email.trim())             e.email = 'Email is required';
    else if (!isValidEmail(ef.email)) e.email = 'Invalid email address';
    if (!ef.phone.trim())             e.phone = 'Phone number is required';
    else if (!isValidPhone(ef.phone)) e.phone = 'Use: +254712345678 or 0712345678';
    if (!ef.pw)                       e.pw    = 'Password is required';
    else if (ef.pw.length < 8)        e.pw    = 'Min 8 characters';
    else if (!/[A-Z]/.test(ef.pw) || !/[a-z]/.test(ef.pw) || !/\d/.test(ef.pw))
      e.pw = 'Needs uppercase, lowercase & number';
    setErrs(e);
    if (Object.keys(e).length) return;

    setBusy(true);
    try {
      await apiPost('/register/user/start', {
        fullName: ef.name.trim(),
        email:    normalizeEmail(ef.email),
        phone:    formatPhone(ef.phone.trim()),
        password: ef.pw,
      });
      startTimer();
      setStep('email-verify-email');
      toast.success('Code sent to your email');
    } catch (err: any) {
      toast.error(err?.message || 'Registration failed. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  // ── EMAIL REGISTER — STEP 2: verify emailed code, triggers phone OTP ──
  const verifyEmailRegOtp = async (code: string = emailStepOtp) => {
    if (code.length !== 6) { setEmailStepOtpErr(true); return; }
    setBusy(true); setEmailStepOtpErr(false);
    try {
      await apiPost('/register/user/verify-email', {
        email: normalizeEmail(ef.email),
        otp: code,
      });
      startTimer();
      setStep('email-verify-phone');
      toast.success('Email verified — code sent to your phone');
    } catch (e: any) {
      setEmailStepOtpErr(true);
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  };

  const resendEmailRegOtp = async () => {
    setBusy(true);
    try {
      await apiPost('/register/user/resend-email-otp', { email: normalizeEmail(ef.email) });
      startTimer();
      toast.success('Code resent');
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  };

  // ── EMAIL REGISTER — STEP 3: verify phone code, account is created ──
  const verifyPhoneRegOtpForEmailFlow = async (code: string = emailPhoneOtp) => {
    if (code.length !== 6) { setEmailPhoneOtpErr(true); return; }
    setBusy(true); setEmailPhoneOtpErr(false);
    try {
      await apiPost('/register/user/verify-phone', {
        email: normalizeEmail(ef.email),
        otp: code,
      });
      toast.success('Account created! Please log in.');
      router.push('/account/login');
    } catch (e: any) {
      setEmailPhoneOtpErr(true);
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  };

  const resendEmailRegPhoneOtp = async () => {
    setBusy(true);
    try {
      await apiPost('/register/user/resend-phone-otp', { email: normalizeEmail(ef.email) });
      startTimer();
      toast.success('Code resent');
    } catch (e: any) {
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  };

  if (loading) return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <Loader size={28} className="animate-spin text-emerald-600" />
    </div>
  );

  const progress = PROGRESS[step];
  const back: Partial<Record<Step, [Step, string]>> = {
    'phone-otp': ['phone-entry', 'Change number'],
    'phone-login-otp': ['phone-otp', 'Back'],
    'email-form': ['phone-entry', 'Back'],
  };
  const typedEmail = <strong className="text-slate-900">{normalizeEmail(step === 'phone-verify-email' ? prof.email : ef.email)}</strong>;

  return (
    <>
      <Head>
        <title>Create Account — AquaGas</title>
        <meta name="description" content="Create your AquaGas account and order cooking gas for delivery" />
      </Head>

      <div className="bg-[#f6f8f6] px-4 py-6 md:py-12">
        <div className="mx-auto grid max-w-5xl gap-6 lg:grid-cols-2">
          <SidePanel />

          <section className="mx-auto w-full max-w-md self-center rounded-3xl border border-slate-200/80 bg-white p-6 shadow-[0_18px_50px_rgba(16,37,31,0.08)] sm:p-8">
            <p className="mb-5 flex items-center gap-2 text-sm font-bold text-emerald-700 lg:hidden">
              <Flame size={18} />Cooking gas, delivered to your door
            </p>

            {progress && (
              <div className="mb-5 flex gap-1.5" role="progressbar" aria-label="Sign-up progress"
                aria-valuemin={1} aria-valuemax={progress[1]} aria-valuenow={progress[0]}>
                {Array.from({ length: progress[1] }, (_, i) => (
                  <span key={i} className={`h-1.5 flex-1 rounded-full ${i < progress[0] ? 'bg-emerald-500' : 'bg-slate-200'}`} />
                ))}
              </div>
            )}

            {back[step] && (
              <button type="button" onClick={() => setStep(back[step]![0])}
                className="mb-4 flex items-center gap-1.5 text-sm font-semibold text-slate-500 hover:text-slate-800">
                <ArrowLeft size={15} />{back[step]![1]}
              </button>
            )}

            {step === 'phone-entry' && (
              <form onSubmit={e => { e.preventDefault(); sendOTP(); }} noValidate className="space-y-4">
                <Heading title="Create your account">Enter your phone number and we&apos;ll text you a code.</Heading>
                <Field id="phone" label="Phone number" icon={<Phone size={18} />} type="tel" autoComplete="tel"
                  value={phone} onChange={e => setPhone(e.target.value.replace(/\s/g, ''))} placeholder="0712345678" />
                <Submit busy={busy} busyText="Sending…">Send code</Submit>
                <div className="flex items-center gap-3 text-xs text-slate-400">
                  <span className="h-px flex-1 bg-slate-200" />or<span className="h-px flex-1 bg-slate-200" />
                </div>
                <button type="button" onClick={() => setStep('email-form')}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 py-3 text-sm font-semibold text-slate-700 transition hover:border-emerald-500 hover:text-emerald-700">
                  <Mail size={17} />Sign up with email
                </button>
                <Terms />
              </form>
            )}

            {step === 'phone-otp' && (
              <CodeStep title="Enter the code"
                sentTo={<>Sent to <strong className="text-slate-900">{formatPhone(phone.trim())}</strong></>}
                value={otp} error={otpErr} busy={busy} submitText="Verify" countdown={countdown}
                onChange={v => { setOtp(v); setOtpErr(false); }} onVerify={verifyOTP} onResend={sendOTP} />
            )}

            {step === 'phone-login-otp' && (
              <CodeStep title="Welcome back"
                sentTo={<>You already have an account. Enter the code sent to <strong className="text-slate-900">{maskedEmail || 'your email'}</strong>.</>}
                value={loginOtp} error={loginOtpErr} busy={busy} submitText="Log in" countdown={countdown}
                onChange={v => { setLoginOtp(v); setLoginOtpErr(false); }} onVerify={verifyLoginEmailOtp} />
            )}

            {step === 'phone-profile' && (
              <form onSubmit={e => { e.preventDefault(); phoneRegister(); }} noValidate className="space-y-4">
                <Heading title="About you">
                  <span className="font-semibold text-emerald-700">✓ {formatPhone(phone.trim())} verified.</span>
                </Heading>
                <div className="grid grid-cols-2 gap-3">
                  <Field id="fn" label="First name" error={errs.fn} icon={<User size={18} />} autoComplete="given-name"
                    value={prof.fn} placeholder="Jane"
                    onChange={e => { setProf(p => ({ ...p, fn: e.target.value })); setErrs(r => ({ ...r, fn: '' })); }} />
                  <Field id="ln" label="Last name" error={errs.ln} icon={<User size={18} />} autoComplete="family-name"
                    value={prof.ln} placeholder="Kamau"
                    onChange={e => { setProf(p => ({ ...p, ln: e.target.value })); setErrs(r => ({ ...r, ln: '' })); }} />
                </div>
                <Field id="pemail" label="Email" error={errs.email} hint="We'll send one last code here"
                  icon={<Mail size={18} />} type="email" autoComplete="email" value={prof.email} placeholder="you@example.com"
                  onChange={e => { setProf(p => ({ ...p, email: e.target.value })); setErrs(r => ({ ...r, email: '' })); }} />
                {prof.setPw ? (
                  <PasswordField id="ppw" value={prof.pw} error={errs.pw} show={showPw} onToggle={() => setShowPw(v => !v)}
                    onChange={v => { setProf(p => ({ ...p, pw: v })); setErrs(r => ({ ...r, pw: '' })); }} />
                ) : (
                  <button type="button" onClick={() => setProf(p => ({ ...p, setPw: true }))}
                    className="text-sm font-semibold text-emerald-700">+ Add a password (optional)</button>
                )}
                <Submit busy={busy} busyText="Sending code…">Continue</Submit>
              </form>
            )}

            {step === 'phone-verify-email' && (
              <CodeStep title="Check your email" sentTo={<>Sent to {typedEmail}</>}
                value={phoneEmailOtp} error={phoneEmailOtpErr} busy={busy} submitText="Create account" countdown={countdown}
                onChange={v => { setPhoneEmailOtp(v); setPhoneEmailOtpErr(false); }}
                onVerify={verifyPhoneRegEmailOtp} onResend={resendPhoneRegEmailOtp} />
            )}

            {step === 'email-form' && (
              <form onSubmit={emailRegister} noValidate className="space-y-4">
                <Heading title="Sign up with email">We&apos;ll confirm your email and phone with a code.</Heading>
                <Field id="name" label="Full name" error={errs.name} icon={<User size={18} />} autoComplete="name"
                  placeholder="Jane Kamau" value={ef.name}
                  onChange={e => { setEf(f => ({ ...f, name: e.target.value })); setErrs(r => ({ ...r, name: '' })); }} />
                <Field id="email" label="Email" error={errs.email} icon={<Mail size={18} />} type="email" autoComplete="email"
                  placeholder="you@example.com" value={ef.email}
                  onChange={e => { setEf(f => ({ ...f, email: e.target.value })); setErrs(r => ({ ...r, email: '' })); }} />
                <Field id="ephone" label="Phone number" error={errs.phone} icon={<Phone size={18} />} type="tel" autoComplete="tel"
                  placeholder="0712345678" value={ef.phone}
                  onChange={e => { setEf(f => ({ ...f, phone: e.target.value.replace(/\s/g, '') })); setErrs(r => ({ ...r, phone: '' })); }} />
                <PasswordField id="epw" value={ef.pw} error={errs.pw} show={showEPw} onToggle={() => setShowEPw(v => !v)}
                  onChange={v => { setEf(f => ({ ...f, pw: v })); setErrs(r => ({ ...r, pw: '' })); }} />
                <Submit busy={busy} busyText="Sending code…">Continue</Submit>
                <Terms />
              </form>
            )}

            {step === 'email-verify-email' && (
              <CodeStep title="Check your email" sentTo={<>Sent to {typedEmail}</>}
                value={emailStepOtp} error={emailStepOtpErr} busy={busy} submitText="Verify email" countdown={countdown}
                onChange={v => { setEmailStepOtp(v); setEmailStepOtpErr(false); }}
                onVerify={verifyEmailRegOtp} onResend={resendEmailRegOtp} />
            )}

            {step === 'email-verify-phone' && (
              <CodeStep title="Check your phone"
                sentTo={<>Sent by SMS to <strong className="text-slate-900">{formatPhone(ef.phone.trim())}</strong></>}
                value={emailPhoneOtp} error={emailPhoneOtpErr} busy={busy} submitText="Create account" countdown={countdown}
                onChange={v => { setEmailPhoneOtp(v); setEmailPhoneOtpErr(false); }}
                onVerify={verifyPhoneRegOtpForEmailFlow} onResend={resendEmailRegPhoneOtp} />
            )}

            <p className="mt-6 border-t border-slate-100 pt-5 text-center text-sm text-slate-500">
              Already have an account?{' '}
              <Link href="/account/login" className="font-bold text-emerald-700 hover:text-emerald-800">Log in</Link>
            </p>
          </section>
        </div>
      </div>
    </>
  );
}
