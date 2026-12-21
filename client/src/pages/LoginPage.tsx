import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { KeyRound, Lock, ShieldCheck, User } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const user = await login(username, password);
      if (user.role === 'ADMIN') {
        navigate('/admin');
      } else {
        navigate('/captain');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setSubmitting(false);
    }
  };

  const quickFill = (u: string, p: string) => {
    setUsername(u);
    setPassword(p);
    setError('');
  };

  return (
    <div className="min-h-[82vh] flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md rounded-3xl border border-slate-800 bg-[#0F1629]/95 p-7 shadow-2xl">
        <div className="text-center mb-6">
          <div className="mx-auto w-12 h-12 rounded-2xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center mb-3">
            <ShieldCheck className="w-6 h-6 text-amber-400" />
          </div>
          <h1 className="font-display text-3xl font-bold text-white">Arena Authentication</h1>
          <p className="text-sm text-slate-400 mt-1">
            Sign in as a Team Captain or Auctioneer Admin
          </p>
        </div>

        {error && (
          <div className="mb-4 rounded-xl border border-red-500/40 bg-red-500/10 px-3.5 py-2.5 text-sm text-red-300">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
              Username
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                placeholder="e.g. phani, mahesh, or admin"
                className="w-full rounded-xl border border-slate-700 bg-slate-900/90 pl-10 pr-4 py-2.5 text-sm text-white placeholder-slate-500 focus:border-amber-400 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-1.5">
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-3" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                placeholder="Enter your password"
                className="w-full rounded-xl border border-slate-700 bg-slate-900/90 pl-10 pr-4 py-2.5 text-sm text-white placeholder-slate-500 focus:border-amber-400 focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 py-2.5 text-sm font-bold text-slate-950 transition-colors"
          >
            {submitting ? 'Signing In...' : 'Sign In to Console'}
          </button>
        </form>

        {/* Demo Credentials Helper */}
        <div className="mt-6 pt-5 border-t border-slate-800">
          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-slate-400 mb-3">
            <KeyRound className="w-3.5 h-3.5 text-amber-400" />
            Demo Credentials (Click to fill)
          </p>
          <div className="grid grid-cols-1 gap-2 text-xs">
            <button
              type="button"
              onClick={() => quickFill('phani', 'phani123')}
              className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900/80 hover:border-blue-500/50 px-3 py-2 text-left transition-colors"
            >
              <span className="font-semibold text-blue-300">Captain Phani (Phani Phantom)</span>
              <span className="font-mono text-slate-400">phani / phani123</span>
            </button>
            <button
              type="button"
              onClick={() => quickFill('mahesh', 'mahesh123')}
              className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900/80 hover:border-amber-500/50 px-3 py-2 text-left transition-colors"
            >
              <span className="font-semibold text-amber-300">Captain Mahesh (Mahesh Maverics)</span>
              <span className="font-mono text-slate-400">mahesh / mahesh123</span>
            </button>
            <button
              type="button"
              onClick={() => quickFill('admin', 'admin123')}
              className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-900/80 hover:border-emerald-500/50 px-3 py-2 text-left transition-colors"
            >
              <span className="font-semibold text-emerald-300">Auctioneer Admin</span>
              <span className="font-mono text-slate-400">admin / admin123</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
