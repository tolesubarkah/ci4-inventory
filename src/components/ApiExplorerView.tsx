import { useState } from 'react';
import { Play, Shield } from 'lucide-react';
import type { Item, StockTransaction, UserAccount } from '../types/inventory';
import {
  makeDemoToken,
  simulateCi4RestApi,
  type ApiSimulationResponse,
} from '../utils/inventoryRules';

interface ApiExplorerViewProps {
  items: Item[];
  transactions: StockTransaction[];
  users: UserAccount[];
  currentUser: UserAccount;
  onUpdateItems: (items: Item[]) => void;
}

interface PresetRequest {
  label: string;
  method: 'GET' | 'POST' | 'DELETE';
  endpoint: string;
  body: string;
}

export function ApiExplorerView({
  items,
  transactions,
  users,
  currentUser,
  onUpdateItems,
}: ApiExplorerViewProps) {
  const [method, setMethod] = useState<'GET' | 'POST' | 'PUT' | 'DELETE'>('GET');
  const [endpoint, setEndpoint] = useState('/api/v1/barang');
  const [authToken, setAuthToken] = useState(`Bearer ${makeDemoToken(currentUser)}`);
  const [bodyText, setBodyText] = useState('');
  const [response, setResponse] = useState<ApiSimulationResponse | null>(null);

  const presets: PresetRequest[] = [
    {
      label: 'POST Login (Dapatkan JWT)',
      method: 'POST',
      endpoint: '/api/v1/auth/login',
      body: JSON.stringify(
        { email: currentUser.email, password: currentUser.password },
        null,
        2
      ),
    },
    {
      label: 'GET Daftar Barang',
      method: 'GET',
      endpoint: '/api/v1/barang',
      body: '',
    },
    {
      label: 'POST Tambah Barang',
      method: 'POST',
      endpoint: '/api/v1/barang',
      body: JSON.stringify(
        {
          sku: 'NET-AP6PRO',
          name: 'Access Point UniFi 6 Pro',
          categoryId: 'cat-1',
          supplierId: 'sup-1',
          unit: 'Unit',
          buyPrice: 2100000,
          sellPrice: 2650000,
          stock: 10,
          minStock: 4,
          location: 'Rak A-04',
        },
        null,
        2
      ),
    },
    {
      label: 'GET Riwayat Transaksi',
      method: 'GET',
      endpoint: '/api/v1/transaksi',
      body: '',
    },
    {
      label: 'DELETE Barang Pertama',
      method: 'DELETE',
      endpoint: `/api/v1/barang/${items[0]?.id ?? 'item-1'}`,
      body: '',
    },
  ];

  const handleSend = () => {
    const res = simulateCi4RestApi({
      method,
      endpoint,
      authHeader: authToken,
      bodyText,
      items,
      transactions,
      users,
    });
    setResponse(res);
    if (res.issuedToken) {
      setAuthToken(`Bearer ${res.issuedToken}`);
    }
    if (res.updatedItems) {
      onUpdateItems(res.updatedItems);
    }
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
      {/* Request Builder */}
      <section className="xl:col-span-6 bg-white border border-slate-200 rounded-xl p-5 space-y-5">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            REST API v1 Explorer (Simulasi Live)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Uji endpoint <code className="font-mono">/api/v1/*</code> lengkap dengan validasi JWT
            Bearer Token & RoleFilter RBAC. Permintaan POST/DELETE langsung memperbarui data inventori.
          </p>
        </div>

        <div>
          <div className="text-xs font-semibold text-slate-600 mb-2">Contoh Request Cepat</div>
          <div className="flex flex-wrap gap-2">
            {presets.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => {
                  setMethod(p.method);
                  setEndpoint(p.endpoint);
                  setBodyText(p.body);
                }}
                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-blue-600 hover:text-blue-700 transition-colors"
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <select
            aria-label="Metode HTTP"
            value={method}
            onChange={(e) => setMethod(e.target.value as 'GET' | 'POST' | 'PUT' | 'DELETE')}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-mono font-semibold text-slate-900 focus:border-blue-600 focus:outline-none"
          >
            <option value="GET">GET</option>
            <option value="POST">POST</option>
            <option value="PUT">PUT</option>
            <option value="DELETE">DELETE</option>
          </select>

          <input
            type="text"
            aria-label="Endpoint API"
            value={endpoint}
            onChange={(e) => setEndpoint(e.target.value)}
            className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono text-slate-900 focus:border-blue-600 focus:outline-none"
          />

          <button
            type="button"
            onClick={handleSend}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-800 whitespace-nowrap"
          >
            <Play className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Kirim Request</span>
          </button>
        </div>

        <div>
          <label htmlFor="api-auth" className="block text-xs font-semibold text-slate-700">
            Header Authorization
          </label>
          <div className="mt-1 flex gap-2">
            <input
              id="api-auth"
              type="text"
              value={authToken}
              onChange={(e) => setAuthToken(e.target.value)}
              className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-xs font-mono text-slate-800 focus:border-blue-600 focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setAuthToken('')}
              className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50 whitespace-nowrap"
            >
              Kosongkan (Uji 401)
            </button>
          </div>
          <div className="mt-2 flex items-center gap-2 flex-wrap text-xs text-slate-500">
            <Shield className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
            <span>Token cepat per role:</span>
            {users.slice(0, 3).map((u) => (
              <button
                key={u.id}
                type="button"
                onClick={() => setAuthToken(`Bearer ${makeDemoToken(u)}`)}
                className="font-mono text-blue-700 hover:underline"
              >
                {u.role}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label htmlFor="api-body" className="block text-xs font-semibold text-slate-700">
            JSON Request Body
          </label>
          <textarea
            id="api-body"
            rows={9}
            value={bodyText}
            onChange={(e) => setBodyText(e.target.value)}
            placeholder='{ "sku": "NET-001", "name": "..." }'
            className="mt-1 w-full rounded-lg border border-slate-300 bg-slate-950 p-3 text-xs font-mono text-slate-100 focus:border-blue-600 focus:outline-none"
          />
        </div>
      </section>

      {/* Response Inspector */}
      <section className="xl:col-span-6 bg-white border border-slate-200 rounded-xl p-5 flex flex-col">
        <div className="flex items-center justify-between gap-2 pb-4 border-b border-slate-200">
          <h2 className="text-base font-bold text-slate-900">Response JSON</h2>
          {response && (
            <span
              className={`font-mono text-xs font-semibold ${
                response.status >= 200 && response.status < 300
                  ? 'text-emerald-700'
                  : 'text-red-700'
              }`}
            >
              HTTP {response.statusText}
            </span>
          )}
        </div>

        {!response ? (
          <div className="flex-1 flex items-center justify-center py-16 text-center text-sm text-slate-500">
            Klik <strong>Kirim Request</strong> untuk melihat output JSON dari controller REST API
            CodeIgniter 4.
          </div>
        ) : (
          <pre className="mt-4 flex-1 overflow-auto rounded-lg bg-slate-950 p-4 text-xs font-mono text-slate-100 leading-relaxed max-h-[540px]">
            {JSON.stringify(response.body, null, 2)}
          </pre>
        )}
      </section>
    </div>
  );
}
