import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AlertCircle, Leaf } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { DEMO_ACCOUNTS } from '../utils/constants';

export function AuthPage({ mode = 'login' }) {
  const isLogin = mode === 'login';
  const navigate = useNavigate();
  const location = useLocation();
  const { login, register } = useAuth();
  const { showToast } = useToast();

  const redirectTo = location.state?.from || '/dashboard';

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'both',
    organization: '',
    neighborhood: '',
    phone: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const updateField = (key, val) => setForm((prev) => ({ ...prev, [key]: val }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (isLogin) {
        await login({ email: form.email, password: form.password });
        showToast('Signed in successfully!', 'success');
      } else {
        await register(form);
        showToast('Welcome to SharePlate!', 'success');
      }
      navigate(redirectTo, { replace: true });
    } catch (err) {
      const detailMsg = err.details?.[0]?.message;
      setError(detailMsg || err.message || 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (account) => {
    setForm((prev) => ({ ...prev, email: account.email, password: account.password }));
    setError('');
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="grid overflow-hidden rounded-3xl border border-cream-300 bg-white shadow-lift md:grid-cols-2">
        {/* Brand Side */}
        <div className="flex flex-col justify-between bg-forest-800 p-8 text-white sm:p-10">
          <div>
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-white/15">
              <Leaf className="h-5 w-5" />
            </span>
            <h1 className="mt-6 font-display text-3xl font-bold leading-tight">
              {isLogin
                ? 'Welcome back to your food rescue hub.'
                : 'Join your neighborhood zero-waste network.'}
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-emerald-100/90">
              List surplus food in under a minute, reserve available servings atomically, and verify
              handovers cleanly with pickup codes.
            </p>
          </div>

          {isLogin ? (
            <div className="mt-8 rounded-2xl bg-white/10 p-4 ring-1 ring-white/15">
              <p className="text-xs font-bold uppercase tracking-wider text-emerald-100">
                Quick demo accounts (click to fill)
              </p>
              <div className="mt-3 flex flex-col gap-2">
                {DEMO_ACCOUNTS.map((acct) => (
                  <button
                    key={acct.email}
                    type="button"
                    onClick={() => fillDemo(acct)}
                    className="flex items-center justify-between rounded-xl bg-white/10 px-3 py-2 text-left text-xs transition hover:bg-white/20"
                  >
                    <span>
                      <strong className="text-white">{acct.label}</strong> · {acct.org}
                    </span>
                    <span className="font-mono text-emerald-100">{acct.email}</span>
                  </button>
                ))}
              </div>
              <p className="mt-2 text-[11px] text-emerald-100/75">
                Demo password: <code className="font-mono">SharePlate123</code> (available after
                running seed or <code className="font-mono">npm run dev:memory</code>).
              </p>
            </div>
          ) : (
            <ul className="mt-8 space-y-2 text-sm text-emerald-100">
              <li>• Share surplus meals with smart expiry tracking</li>
              <li>• Prevent double-booking via atomic reservations</li>
              <li>• Measure meals saved and CO₂e prevented</li>
            </ul>
          )}
        </div>

        {/* Form Side */}
        <form onSubmit={handleSubmit} className="space-y-4 p-8 sm:p-10">
          <div>
            <h2 className="font-display text-2xl font-bold text-stone-900">
              {isLogin ? 'Sign in' : 'Create account'}
            </h2>
            <p className="mt-1 text-sm text-stone-600">
              {isLogin ? 'New to SharePlate? ' : 'Already have an account? '}
              <Link
                to={isLogin ? '/register' : '/login'}
                className="font-semibold text-forest-700 hover:underline"
              >
                {isLogin ? 'Create a free account' : 'Sign in here'}
              </Link>
            </p>
          </div>

          {error ? (
            <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-900">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
              <span>{error}</span>
            </div>
          ) : null}

          {!isLogin ? (
            <>
              <div>
                <label htmlFor="name" className="label-text">
                  Full name *
                </label>
                <input
                  id="name"
                  required
                  minLength={2}
                  value={form.name}
                  onChange={(e) => updateField('name', e.target.value)}
                  placeholder="Mandava Sriram"
                  className="input-field"
                />
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="role" className="label-text">
                    Primary role
                  </label>
                  <select
                    id="role"
                    value={form.role}
                    onChange={(e) => updateField('role', e.target.value)}
                    className="input-field"
                  >
                    <option value="both">Donor & Recipient</option>
                    <option value="donor">Food Donor</option>
                    <option value="recipient">Recipient / Volunteer</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="neighborhood" className="label-text">
                    Neighborhood
                  </label>
                  <input
                    id="neighborhood"
                    value={form.neighborhood}
                    onChange={(e) => updateField('neighborhood', e.target.value)}
                    placeholder="e.g. Indiranagar"
                    className="input-field"
                  />
                </div>
              </div>
              <div>
                <label htmlFor="organization" className="label-text">
                  Organization / Hostel (optional)
                </label>
                <input
                  id="organization"
                  value={form.organization}
                  onChange={(e) => updateField('organization', e.target.value)}
                  placeholder="Kitchen, bakery, NGO, or campus club"
                  className="input-field"
                />
              </div>
            </>
          ) : null}

          <div>
            <label htmlFor="email" className="label-text">
              Email address *
            </label>
            <input
              id="email"
              type="email"
              required
              autoComplete="email"
              value={form.email}
              onChange={(e) => updateField('email', e.target.value)}
              placeholder="you@example.com"
              className="input-field"
            />
          </div>

          <div>
            <label htmlFor="password" className="label-text">
              Password *
            </label>
            <input
              id="password"
              type="password"
              required
              minLength={isLogin ? 1 : 8}
              autoComplete={isLogin ? 'current-password' : 'new-password'}
              value={form.password}
              onChange={(e) => updateField('password', e.target.value)}
              placeholder={isLogin ? 'Enter your password' : 'At least 8 chars, letter + number'}
              className="input-field"
            />
          </div>

          <button type="submit" disabled={submitting} className="btn-primary mt-2 w-full py-3">
            {submitting
              ? isLogin
                ? 'Signing in...'
                : 'Creating account...'
              : isLogin
                ? 'Sign In'
                : 'Create Account'}
          </button>
        </form>
      </div>
    </div>
  );
}
