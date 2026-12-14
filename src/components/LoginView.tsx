import { useState, type FormEvent } from 'react';
import { ArrowLeft, Eye, EyeOff, Lock, Mail, ShieldCheck } from 'lucide-react';
import type { UserAccount } from '../types/inventory';
import { getRoleLabel } from '../utils/inventoryRules';

interface LoginViewProps {
  users: UserAccount[];
  onLoginSuccess: (user: UserAccount) => void;
  onCancelBack?: () => void;
}

export function LoginView({ users, onLoginSuccess, onCancelBack }: LoginViewProps) {
  const [email, setEmail] = useState('admin@stokku.id');
  const [password, setPassword] = useState('password123');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError('');
    const matched = users.find(
      (u) => u.email.toLowerCase() === email.trim().toLowerCase() && u.password === password
    );
    if (!matched) {
      setError('Email atau password tidak sesuai. Periksa kembali kredensial Anda.');
      return;
    }
    if (!matched.active) {
      setError('Akun ini sedang dinonaktifkan oleh Administrator.');
      return;
    }
    onLoginSuccess(matched);
  };

  const quickSelectUser = (user: UserAccount) => {
    setEmail(user.email);
    setPassword(user.password);
    setError('');
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-4xl grid grid-cols-1 md:grid-cols-12 bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="md:col-span-5 bg-slate-900 text-white p-8 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-600 text-white">
                <ShieldCheck className="h-5 w-5" aria-hidden="true" />
              </div>
              <span className="text-lg font-bold tracking-tight">StokKu CI4</span>
            </div>
            <h2 className="mt-8 text-2xl font-bold leading-snug text-balance">
              Autentikasi Multi-Role & Kontrol Akses Gudang
            </h2>
            <p className="mt-3 text-sm text-slate-300 leading-relaxed">
              Simulasi alur AuthFilter & RoleFilter CodeIgniter 4. Pilih akun demo di samping atau
              masukkan kredensial secara manual untuk menguji pembatasan hak akses.
            </p>
          </div>

          <div className="mt-8 pt-6 border-t border-slate-800 space-y-2 text-xs text-slate-300">
            <div className="font-semibold text-white">Ringkasan Hak Akses (RBAC)</div>
            <div>Administrator · Akses penuh CRUD, hapus data, user, & API write</div>
            <div>Staff Gudang · Tambah/ubah barang & catat mutasi stok</div>
            <div>Pimpinan · Read-only dashboard & cetak laporan PDF/Excel</div>
          </div>
        </div>

        <div className="md:col-span-7 p-6 sm:p-8">
          <div className="flex items-center justify-between gap-4">
            <h1 className="text-xl font-bold text-slate-900">Masuk ke Sistem</h1>
            {onCancelBack && (
              <button
                type="button"
                onClick={onCancelBack}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900 whitespace-nowrap"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Kembali ke Workspace</span>
              </button>
            )}
          </div>

          {error && (
            <div
              role="alert"
              className="mt-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
            >
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label htmlFor="login-email" className="block text-sm font-medium text-slate-700">
                Email Akun
              </label>
              <div className="relative mt-1.5">
                <Mail
                  className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  id="login-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                  placeholder="nama@stokku.id"
                />
              </div>
            </div>

            <div>
              <label htmlFor="login-password" className="block text-sm font-medium text-slate-700">
                Password
              </label>
              <div className="relative mt-1.5">
                <Lock
                  className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-10 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Sembunyikan password' : 'Lihat password'}
                  className="absolute right-2.5 top-2 p-0.5 text-slate-400 hover:text-slate-700"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              className="w-full rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 transition-colors"
            >
              Masuk Sekarang
            </button>
          </form>

          <div className="mt-6 pt-6 border-t border-slate-200">
            <div className="text-xs font-semibold text-slate-500 mb-3">
              Isi Cepat Kredensial Demo Multi-Role
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {users.slice(0, 3).map((u) => (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => quickSelectUser(u)}
                  className="text-left rounded-lg border border-slate-200 px-3 py-2.5 hover:border-blue-600 hover:bg-blue-50/40 transition-colors"
                >
                  <div className="text-xs font-semibold text-slate-900 truncate">
                    {getRoleLabel(u.role)}
                  </div>
                  <div className="text-xs text-slate-500 font-mono truncate mt-0.5">
                    {u.email}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
