import { useState, type FormEvent } from 'react';
import { CheckCircle2, Plus, XCircle } from 'lucide-react';
import type { UserAccount, UserRole } from '../types/inventory';
import { getRoleLabel } from '../utils/inventoryRules';

interface UsersViewProps {
  users: UserAccount[];
  currentUserId: string;
  onAddUser: (user: Omit<UserAccount, 'id'>) => void;
  onToggleActive: (userId: string) => void;
}

export function UsersView({
  users,
  currentUserId,
  onAddUser,
  onToggleActive,
}: UsersViewProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('password123');
  const [role, setRole] = useState<UserRole>('gudang');
  const [error, setError] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError('');
    if (!name.trim() || !email.trim() || password.length < 6) {
      setError('Nama, email valid, dan password minimal 6 karakter wajib diisi.');
      return;
    }
    if (users.some((u) => u.email.toLowerCase() === email.trim().toLowerCase())) {
      setError('Email tersebut sudah terdaftar.');
      return;
    }
    onAddUser({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      password,
      role,
      active: true,
      lastLogin: 'Belum pernah login',
    });
    setName('');
    setEmail('');
    setPassword('password123');
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      <section className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-5 self-start">
        <h2 className="text-base font-bold text-slate-900">Tambah Akun Pengguna</h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Di CodeIgniter 4, password di-hash otomatis dengan <code className="font-mono">PASSWORD_ARGON2ID</code>.
        </p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-3.5">
          {error && <p className="text-xs text-red-600">{error}</p>}
          <div>
            <label htmlFor="usr-name" className="block text-xs font-semibold text-slate-700">
              Nama Lengkap
            </label>
            <input
              id="usr-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Dewi Lestari"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="usr-email" className="block text-xs font-semibold text-slate-700">
              Email
            </label>
            <input
              id="usr-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="dewi@stokku.id"
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="usr-pass" className="block text-xs font-semibold text-slate-700">
              Password Awal
            </label>
            <input
              id="usr-pass"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>
          <div>
            <label htmlFor="usr-role" className="block text-xs font-semibold text-slate-700">
              Role Akses
            </label>
            <select
              id="usr-role"
              value={role}
              onChange={(e) => setRole(e.target.value as UserRole)}
              className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            >
              <option value="admin">Administrator</option>
              <option value="gudang">Staff Gudang</option>
              <option value="pimpinan">Pimpinan (Read-Only)</option>
            </select>
          </div>
          <button
            type="submit"
            className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Buat Akun User</span>
          </button>
        </form>
      </section>

      <section className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-5">
        <h2 className="text-base font-bold text-slate-900">Daftar Pengguna & Status RBAC</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                <th className="py-2.5 pr-3">Nama & Email</th>
                <th className="py-2.5 pr-3">Role</th>
                <th className="py-2.5 pr-3">Status</th>
                <th className="py-2.5 pr-3">Login Terakhir</th>
                <th className="py-2.5 text-right">Kontrol</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {users.map((u) => {
                const isSelf = u.id === currentUserId;
                return (
                  <tr key={u.id} className="hover:bg-slate-50">
                    <td className="py-3 pr-3">
                      <div className="font-semibold text-slate-900">{u.name}</div>
                      <div className="font-mono text-xs text-slate-500">{u.email}</div>
                    </td>
                    <td className="py-3 pr-3 text-xs font-medium text-slate-700">
                      {getRoleLabel(u.role)}
                    </td>
                    <td className="py-3 pr-3 whitespace-nowrap">
                      {u.active ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700">
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Aktif
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-red-700">
                          <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                          Nonaktif
                        </span>
                      )}
                    </td>
                    <td className="py-3 pr-3 font-mono text-xs text-slate-500 whitespace-nowrap">
                      {u.lastLogin ?? '-'}
                    </td>
                    <td className="py-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        disabled={isSelf}
                        onClick={() => onToggleActive(u.id)}
                        className="rounded-lg border border-slate-300 px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:pointer-events-none"
                      >
                        {u.active ? 'Nonaktifkan' : 'Aktifkan'}
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
