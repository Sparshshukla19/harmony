import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { errorMessage } from '../api/client.js';
import { useSlowHint } from '../hooks/useSlowHint.js';

const ROLE_OPTIONS = [
  { value: 'user', title: 'Listener', blurb: 'Stream, search YouTube, build playlists' },
  { value: 'creator', title: 'Creator', blurb: 'Everything a listener can do, plus upload your own tracks' },
];

export default function Signup() {
  const { signup } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ username: '', email: '', password: '', role: 'user', inviteCode: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const slow = useSlowHint(busy);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await signup(form);
      navigate('/', { replace: true });
    } catch (err) {
      setError(errorMessage(err, 'Could not create account'));
    } finally {
      setBusy(false);
    }
  };

  const field =
    'mt-1 w-full rounded-lg bg-surface-raised px-3 py-3 outline-none ring-1 ring-white/10 focus:ring-brand';

  return (
    <div className="safe-top mx-auto flex min-h-full max-w-sm flex-col justify-center px-6 py-10">
      <h1 className="mb-1 text-3xl font-extrabold">Create your account</h1>
      <p className="mb-6 text-sm text-muted">Pick how you want to use Harmony.</p>

      <form onSubmit={submit} className="space-y-4">
        <fieldset className="grid grid-cols-2 gap-3">
          <legend className="sr-only">Account type</legend>
          {ROLE_OPTIONS.map((opt) => (
            <label
              key={opt.value}
              className={`cursor-pointer rounded-xl p-3 ring-1 transition ${
                form.role === opt.value ? 'bg-brand/15 ring-brand' : 'bg-surface-raised ring-white/10'
              }`}
            >
              <input
                type="radio"
                name="role"
                value={opt.value}
                checked={form.role === opt.value}
                onChange={set('role')}
                className="sr-only"
              />
              <span className="block font-bold">{opt.title}</span>
              <span className="mt-1 block text-xs text-muted">{opt.blurb}</span>
            </label>
          ))}
        </fieldset>

        <label className="block text-sm font-medium">
          Username
          <input required minLength={2} maxLength={40} autoComplete="username" value={form.username} onChange={set('username')} className={field} />
        </label>
        <label className="block text-sm font-medium">
          Email
          <input type="email" required autoComplete="email" value={form.email} onChange={set('email')} className={field} />
        </label>
        <label className="block text-sm font-medium">
          Password
          <input
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            value={form.password}
            onChange={set('password')}
            className={field}
          />
          <span className="mt-1 block text-xs text-muted">At least 8 characters</span>
        </label>

        {form.role === 'creator' && (
          <label className="block text-sm font-medium">
            Creator invite code
            <input
              value={form.inviteCode}
              onChange={set('inviteCode')}
              autoComplete="off"
              placeholder="Ask the site owner (leave blank if none is required)"
              className={field}
            />
          </label>
        )}

        {error && <p className="rounded-lg bg-red-500/15 px-3 py-2 text-sm text-red-300">{error}</p>}
        {slow && <p className="text-xs text-muted">Waking up the server… the first request on free hosting can take up to a minute.</p>}
        <button disabled={busy} className="w-full rounded-full bg-brand py-3 font-bold text-black disabled:opacity-60">
          {busy ? 'Creating account…' : 'Sign up'}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-muted">
        Already have an account?{' '}
        <Link to="/login" className="font-semibold text-white underline">
          Log in
        </Link>
      </p>
    </div>
  );
}