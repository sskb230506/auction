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
      <div className="w-full max-w-md rounded-3xl border border-[#325A48] bg-[#244536] p-7 shadow-2xl">
        <div className="text-center mb-6">
          <div className="mx-auto w-12 h-12 rounded-2xl bg-[#142D24] border border-[#C8A96B]/50 flex items-center justify-center mb-3">
            <ShieldCheck className="w-6 h-6 text-[#C8A96B]" />
          </div>
          <h1 className="font-display text-3xl font-bold text-[#F2EFE5]">Arena Authentication</h1>
          <p className="text-sm text-[#A5B3A7] mt-1">
            Sign in as a Team Captain or Auctioneer Admin
          </p>
        </div>

        {error && (
          <div className="mb-4 rounded-xl border border-red-400/50 bg-red-950/50 px-3.5 py-2.5 text-sm text-red-200">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#A5B3A7] mb-1.5">
              Username
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-[#A5B3A7] absolute left-3.5 top-3" />
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                placeholder="e.g. phani, mahesh, or admin"
                className="w-full rounded-xl border border-[#325A48] bg-[#142D24] pl-10 pr-4 py-2.5 text-sm text-[#F2EFE5] placeholder-[#A5B3A7]/60 focus:border-[#C8A96B] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-[#A5B3A7] mb-1.5">
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#A5B3A7] absolute left-3.5 top-3" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                placeholder="Enter your password"
                className="w-full rounded-xl border border-[#325A48] bg-[#142D24] pl-10 pr-4 py-2.5 text-sm text-[#F2EFE5] placeholder-[#A5B3A7]/60 focus:border-[#C8A96B] focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-[#C8A96B] hover:bg-[#D8BC82] disabled:opacity-50 py-2.5 text-sm font-bold text-[#142D24] transition-colors shadow-md"
          >
            {submitting ? 'Signing In...' : 'Sign In to Console'}
          </button>
        </form>

        {/* Demo Credentials Helper */}
        <div className="mt-6 pt-5 border-t border-[#325A48]">
          <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#A5B3A7] mb-3">
            <KeyRound className="w-3.5 h-3.5 text-[#C8A96B]" />
            Demo Credentials (Click to fill)
          </p>
          <div className="grid grid-cols-1 gap-2 text-xs">
            <button
              type="button"
              onClick={() => quickFill('phani', 'phani123')}
              className="flex items-center justify-between rounded-xl border border-[#325A48] bg-[#142D24]/90 hover:border-[#C8A96B]/60 px-3 py-2 text-left transition-colors"
            >
              <span className="font-semibold text-[#F2EFE5]">Captain Phani (Phani Phantom)</span>
              <span className="font-mono text-[#C8A96B]">phani / phani123</span>
            </button>
            <button
              type="button"
              onClick={() => quickFill('mahesh', 'mahesh123')}
              className="flex items-center justify-between rounded-xl border border-[#325A48] bg-[#142D24]/90 hover:border-[#C8A96B]/60 px-3 py-2 text-left transition-colors"
            >
              <span className="font-semibold text-[#F2EFE5]">
                Captain Mahesh (Mahesh Maverics)
              </span>
              <span className="font-mono text-[#C8A96B]">mahesh / mahesh123</span>
            </button>
            <button
              type="button"
              onClick={() => quickFill('admin', 'admin123')}
              className="flex items-center justify-between rounded-xl border border-[#325A48] bg-[#142D24]/90 hover:border-[#C8A96B]/60 px-3 py-2 text-left transition-colors"
            >
              <span className="font-semibold text-emerald-300">Auctioneer Admin</span>
              <span className="font-mono text-[#A5B3A7]">admin / admin123</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
