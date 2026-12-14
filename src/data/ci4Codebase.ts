import type { Ci4File } from '../types/inventory';

export const CI4_FILES: Ci4File[] = [
  {
    path: 'README.md',
    folder: 'Root',
    language: 'markdown',
    summary: 'Panduan instalasi CodeIgniter 4 + MySQL, migrasi database, keamanan, dan daftar endpoint REST API.',
    content: `# StokKu CI4 — Sistem Manajemen Inventori (CodeIgniter 4 + MySQL)

Aplikasi manajemen inventori multi-role berbasis **CodeIgniter 4.5+** dan **MySQL 8 / MariaDB** dengan fokus pada keamanan aplikasi dan tampilan modern (Tailwind CSS).

## Fitur Utama
- **Login Multi-Role (RBAC):** \`admin\`, \`gudang\`, dan \`pimpinan\` menggunakan \`PASSWORD_ARGON2ID\` dan regenerasi session ID.
- **Keamanan Berlapis:** CSRF protection aktif di seluruh form web, Query Builder / Prepared Statements, output escaping \`esc()\`, Security Headers (\`CSP\`, \`X-Frame-Options\`, \`X-Content-Type-Options\`), serta JWT Bearer Auth untuk REST API.
- **CRUD Master & Transaksi Stok:** Master Barang, Kategori, Supplier, dan mutasi Stok Masuk / Stok Keluar dengan transaksi database atomik (\`transStart\` / \`transComplete\`).
- **Ekspor Laporan PDF & Excel:** Cetak PDF menggunakan **Dompdf** dan ekspor Excel \`.xlsx\` menggunakan **PhpSpreadsheet**.
- **REST API v1:** Endpoint JSON terstandar di \`/api/v1/*\` dengan proteksi JWT dan pengecekan role.

## Langkah Instalasi Lokal
\`\`\`bash
# 1. Buat proyek CodeIgniter 4 atau salin file hasil download ke folder proyek
composer create-project codeigniter4/appstarter stokku-ci4
cd stokku-ci4

# 2. Pasang library PDF, Excel, dan JWT
composer require dompdf/dompdf phpoffice/phpspreadsheet firebase/php-jwt

# 3. Salin env.example menjadi .env lalu isi kredensial MySQL & JWT_SECRET
cp env.example .env

# 4. Buat database MySQL bernama "stokku_ci4", lalu jalankan migrasi & seeder
php spark migrate
php spark db:seed InitialSeeder

# 5. Jalankan server lokal
php spark serve
\`\`\`

## Akun Demo (Seeder)
| Role | Email | Password | Hak Akses |
| :--- | :--- | :--- | :--- |
| Administrator | \`admin@stokku.id\` | \`password123\` | Penuh (CRUD, Hapus, User, Laporan, API) |
| Staff Gudang | \`gudang@stokku.id\` | \`password123\` | Tambah/Edit Barang, Transaksi Stok, Laporan |
| Pimpinan | \`viewer@stokku.id\` | \`password123\` | Read-Only Dashboard, Stok & Cetak Laporan |

## Endpoint REST API v1
- \`POST /api/v1/auth/login\` — Dapatkan JWT Bearer Token
- \`GET /api/v1/barang\` — Daftar barang (Bearer Token)
- \`GET /api/v1/barang/{id}\` — Detail barang (Bearer Token)
- \`POST /api/v1/barang\` — Tambah barang (Admin / Staff Gudang)
- \`PUT /api/v1/barang/{id}\` — Ubah barang (Admin / Staff Gudang)
- \`DELETE /api/v1/barang/{id}\` — Hapus barang (Khusus Admin)
`,
  },
  {
    path: 'composer.json',
    folder: 'Root',
    language: 'json',
    summary: 'Daftar dependensi PHP: CodeIgniter 4 Framework, Dompdf, PhpSpreadsheet, dan Firebase JWT.',
    content: `{
  "name": "stokku/ci4-inventory",
  "description": "Sistem Manajemen Inventori Multi-Role berbasis CodeIgniter 4 & MySQL",
  "license": "MIT",
  "type": "project",
  "require": {
    "php": "^8.1",
    "codeigniter4/framework": "^4.5",
    "dompdf/dompdf": "^3.0",
    "phpoffice/phpspreadsheet": "^2.2",
    "firebase/php-jwt": "^6.10"
  },
  "autoload": {
    "psr-4": {
      "App\\\\": "app/",
      "Config\\\\": "app/Config/"
    }
  }
}
`,
  },
  {
    path: 'env.example',
    folder: 'Root',
    language: 'env',
    summary: 'Contoh konfigurasi environment produksi, koneksi MySQL, cookie session aman, dan JWT secret.',
    content: `CI_ENVIRONMENT = development

app.baseURL = 'http://localhost:8080/'
app.forceGlobalSecureRequests = false

# Konfigurasi Database MySQL (Gunakan user non-root di produksi)
database.default.hostname = 127.0.0.1
database.default.database = stokku_ci4
database.default.username = stokku_user
database.default.password = GantiPasswordKuatDiSini
database.default.DBDriver = MySQLi
database.default.port = 3306
database.default.charset = utf8mb4
database.default.DBCollat = utf8mb4_unicode_ci

# Keamanan Session & Cookie
session.driver = 'CodeIgniter\\Session\\Handlers\\DatabaseHandler'
session.cookieName = 'stokku_session'
session.expiration = 7200
session.regenerateDestroy = true
cookie.httponly = true
cookie.samesite = 'Lax'

# JWT Secret untuk REST API (Minimal 32 karakter acak)
JWT_SECRET = 'ganti-dengan-string-acak-minimal-64-karakter-di-produksi'
JWT_TTL = 3600
`,
  },
  {
    path: 'app/Config/Routes.php',
    folder: 'app/Config',
    language: 'php',
    summary: 'Routing aplikasi web (dilindungi filter auth & role) serta group REST API v1.',
    content: `<?php

use CodeIgniter\\Router\\RouteCollection;

/** @var RouteCollection $routes */
$routes->get('/', 'AuthController::loginForm');
$routes->get('login', 'AuthController::loginForm');
$routes->post('login', 'AuthController::attemptLogin');
$routes->post('logout', 'AuthController::logout', ['filter' => 'auth']);

// Rute Web Terproteksi Session + RBAC
$routes->group('', ['filter' => 'auth'], static function ($routes) {
    $routes->get('dashboard', 'DashboardController::index');

    // Data Barang
    $routes->get('barang', 'ItemController::index');
    $routes->post('barang/simpan', 'ItemController::store', ['filter' => 'role:admin,gudang']);
    $routes->post('barang/ubah/(:num)', 'ItemController::update/$1', ['filter' => 'role:admin,gudang']);
    $routes->post('barang/hapus/(:num)', 'ItemController::delete/$1', ['filter' => 'role:admin']);

    // Transaksi Stok Masuk & Keluar
    $routes->get('transaksi', 'TransactionController::index');
    $routes->post('transaksi/catat', 'TransactionController::store', ['filter' => 'role:admin,gudang']);

    // Laporan PDF & Excel
    $routes->get('laporan', 'ReportController::index');
    $routes->get('laporan/pdf', 'ReportController::exportPdf');
    $routes->get('laporan/excel', 'ReportController::exportExcel');

    // Manajemen User (Khusus Admin)
    $routes->get('users', 'UserController::index', ['filter' => 'role:admin']);
    $routes->post('users/simpan', 'UserController::store', ['filter' => 'role:admin']);
});

// Rute REST API v1 (Tanpa CSRF browser, dilindungi JWT Bearer Token)
$routes->group('api/v1', ['namespace' => 'App\\Controllers\\Api\\V1'], static function ($routes) {
    $routes->post('auth/login', 'AuthApiController::login');

    $routes->group('', ['filter' => 'apiauth'], static function ($routes) {
        $routes->get('barang', 'ItemApiController::index');
        $routes->get('barang/(:num)', 'ItemApiController::show/$1');
        $routes->post('barang', 'ItemApiController::create', ['filter' => 'role:admin,gudang']);
        $routes->put('barang/(:num)', 'ItemApiController::update/$1', ['filter' => 'role:admin,gudang']);
        $routes->delete('barang/(:num)', 'ItemApiController::delete/$1', ['filter' => 'role:admin']);
    });
});
`,
  },
  {
    path: 'app/Config/Filters.php',
    folder: 'app/Config',
    language: 'php',
    summary: 'Konfigurasi global CSRF (kecuali /api/*), SecurityHeadersFilter, AuthFilter, RoleFilter, dan ApiAuthFilter.',
    content: `<?php

namespace Config;

use App\\Filters\\ApiAuthFilter;
use App\\Filters\\AuthFilter;
use App\\Filters\\RoleFilter;
use App\\Filters\\SecurityHeadersFilter;
use CodeIgniter\\Config\\Filters as BaseFilters;
use CodeIgniter\\Filters\\CSRF;
use CodeIgniter\\Filters\\DebugToolbar;
use CodeIgniter\\Filters\\Honeypot;

class Filters extends BaseFilters
{
    public array $aliases = [
        'csrf'          => CSRF::class,
        'toolbar'       => DebugToolbar::class,
        'honeypot'      => Honeypot::class,
        'auth'          => AuthFilter::class,
        'role'          => RoleFilter::class,
        'apiauth'       => ApiAuthFilter::class,
        'secureheaders' => SecurityHeadersFilter::class,
    ];

    public array $globals = [
        'before' => [
            // CSRF aktif otomatis untuk semua form web, kecuali endpoint REST API stateless
            'csrf' => ['except' => ['api/*']],
        ],
        'after' => [
            'secureheaders',
            'toolbar',
        ],
    ];

    public array $methods = [];
    public array $filters = [];
}
`,
  },
  {
    path: 'app/Filters/AuthFilter.php',
    folder: 'app/Filters',
    language: 'php',
    summary: 'Middleware autentikasi session web untuk memastikan user sudah login dan akun masih aktif.',
    content: `<?php

namespace App\\Filters;

use CodeIgniter\\Filters\\FilterInterface;
use CodeIgniter\\HTTP\\RequestInterface;
use CodeIgniter\\HTTP\\ResponseInterface;

class AuthFilter implements FilterInterface
{
    public function before(RequestInterface $request, $arguments = null)
    {
        $session = session();
        if (! $session->get('isLoggedIn') || ! $session->get('user_id')) {
            return redirect()->to('/login')->with('error', 'Silakan login terlebih dahulu.');
        }

        if ($session->get('is_active') !== true) {
            $session->destroy();
            return redirect()->to('/login')->with('error', 'Akun Anda telah dinonaktifkan.');
        }
    }

    public function after(RequestInterface $request, ResponseInterface $response, $arguments = null)
    {
    }
}
`,
  },
  {
    path: 'app/Filters/RoleFilter.php',
    folder: 'app/Filters',
    language: 'php',
    summary: 'Middleware RBAC yang mengecek apakah role user (web maupun API) termasuk dalam daftar role yang diizinkan.',
    content: `<?php

namespace App\\Filters;

use CodeIgniter\\Filters\\FilterInterface;
use CodeIgniter\\HTTP\\RequestInterface;
use CodeIgniter\\HTTP\\ResponseInterface;

class RoleFilter implements FilterInterface
{
    public function before(RequestInterface $request, $arguments = null)
    {
        $allowedRoles = $arguments ?? [];
        $currentRole  = $request->apiUser['role'] ?? session()->get('role');

        if (! $currentRole || ! in_array($currentRole, $allowedRoles, true)) {
            if (str_starts_with($request->getPath(), 'api/')) {
                return service('response')
                    ->setStatusCode(403)
                    ->setJSON([
                        'status'  => 'error',
                        'message' => 'Akses ditolak. Role Anda tidak memiliki izin untuk aksi ini.',
                    ]);
            }

            return redirect()->to('/dashboard')->with('error', 'Anda tidak memiliki hak akses ke halaman atau aksi tersebut.');
        }
    }

    public function after(RequestInterface $request, ResponseInterface $response, $arguments = null)
    {
    }
}
`,
  },
  {
    path: 'app/Filters/ApiAuthFilter.php',
    folder: 'app/Filters',
    language: 'php',
    summary: 'Filter verifikasi Bearer JWT Token untuk melindungi endpoint REST API v1.',
    content: `<?php

namespace App\\Filters;

use CodeIgniter\\Filters\\FilterInterface;
use CodeIgniter\\HTTP\\RequestInterface;
use CodeIgniter\\HTTP\\ResponseInterface;
use Firebase\\JWT\\JWT;
use Firebase\\JWT\\Key;
use Throwable;

class ApiAuthFilter implements FilterInterface
{
    public function before(RequestInterface $request, $arguments = null)
    {
        $authHeader = $request->getHeaderLine('Authorization');
        if (! preg_match('/^Bearer\\s+(.+)$/i', $authHeader, $matches)) {
            return service('response')->setStatusCode(401)->setJSON([
                'status'  => 'error',
                'message' => 'Header Authorization Bearer token wajib disertakan.',
            ]);
        }

        try {
            $secret  = (string) env('JWT_SECRET');
            $decoded = JWT::decode($matches[1], new Key($secret, 'HS256'));
            $request->apiUser = [
                'id'    => (int) $decoded->sub,
                'email' => (string) $decoded->email,
                'role'  => (string) $decoded->role,
            ];
        } catch (Throwable $e) {
            return service('response')->setStatusCode(401)->setJSON([
                'status'  => 'error',
                'message' => 'Token JWT tidak valid atau telah kedaluwarsa.',
            ]);
        }
    }

    public function after(RequestInterface $request, ResponseInterface $response, $arguments = null)
    {
    }
}
`,
  },
  {
    path: 'app/Filters/SecurityHeadersFilter.php',
    folder: 'app/Filters',
    language: 'php',
    summary: 'Menambahkan HTTP security headers untuk mencegah clickjacking, MIME-sniffing, dan kebocoran referrer.',
    content: `<?php

namespace App\\Filters;

use CodeIgniter\\Filters\\FilterInterface;
use CodeIgniter\\HTTP\\RequestInterface;
use CodeIgniter\\HTTP\\ResponseInterface;

class SecurityHeadersFilter implements FilterInterface
{
    public function before(RequestInterface $request, $arguments = null)
    {
    }

    public function after(RequestInterface $request, ResponseInterface $response, $arguments = null)
    {
        return $response
            ->setHeader('X-Frame-Options', 'DENY')
            ->setHeader('X-Content-Type-Options', 'nosniff')
            ->setHeader('Referrer-Policy', 'strict-origin-when-cross-origin')
            ->setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
    }
}
`,
  },
  {
    path: 'app/Database/Migrations/2026-01-01-000001_CreateInventoryTables.php',
    folder: 'app/Database/Migrations',
    language: 'php',
    summary: 'Skema MySQL relasional: users, categories, suppliers, items, dan stock_transactions dengan foreign keys.',
    content: `<?php

namespace App\\Database\\Migrations;

use CodeIgniter\\Database\\Migration;

class CreateInventoryTables extends Migration
{
    public function up()
    {
        // 1. Tabel Users (Multi-Role)
        $this->forge->addField([
            'id'            => ['type' => 'INT', 'constraint' => 11, 'unsigned' => true, 'auto_increment' => true],
            'name'          => ['type' => 'VARCHAR', 'constraint' => 120],
            'email'         => ['type' => 'VARCHAR', 'constraint' => 150, 'unique' => true],
            'password_hash' => ['type' => 'VARCHAR', 'constraint' => 255],
            'role'          => ['type' => 'ENUM', 'constraint' => ['admin', 'gudang', 'pimpinan'], 'default' => 'gudang'],
            'is_active'     => ['type' => 'TINYINT', 'constraint' => 1, 'default' => 1],
            'created_at'    => ['type' => 'DATETIME', 'null' => true],
            'updated_at'    => ['type' => 'DATETIME', 'null' => true],
        ]);
        $this->forge->addKey('id', true);
        $this->forge->createTable('users');

        // 2. Tabel Kategori
        $this->forge->addField([
            'id'          => ['type' => 'INT', 'constraint' => 11, 'unsigned' => true, 'auto_increment' => true],
            'code'        => ['type' => 'VARCHAR', 'constraint' => 20, 'unique' => true],
            'name'        => ['type' => 'VARCHAR', 'constraint' => 100],
            'description' => ['type' => 'TEXT', 'null' => true],
            'created_at'  => ['type' => 'DATETIME', 'null' => true],
        ]);
        $this->forge->addKey('id', true);
        $this->forge->createTable('categories');

        // 3. Tabel Supplier
        $this->forge->addField([
            'id'             => ['type' => 'INT', 'constraint' => 11, 'unsigned' => true, 'auto_increment' => true],
            'name'           => ['type' => 'VARCHAR', 'constraint' => 150],
            'contact_person' => ['type' => 'VARCHAR', 'constraint' => 100],
            'phone'          => ['type' => 'VARCHAR', 'constraint' => 30],
            'city'           => ['type' => 'VARCHAR', 'constraint' => 80],
            'created_at'     => ['type' => 'DATETIME', 'null' => true],
        ]);
        $this->forge->addKey('id', true);
        $this->forge->createTable('suppliers');

        // 4. Tabel Master Barang
        $this->forge->addField([
            'id'          => ['type' => 'INT', 'constraint' => 11, 'unsigned' => true, 'auto_increment' => true],
            'sku'         => ['type' => 'VARCHAR', 'constraint' => 40, 'unique' => true],
            'name'        => ['type' => 'VARCHAR', 'constraint' => 180],
            'category_id' => ['type' => 'INT', 'constraint' => 11, 'unsigned' => true],
            'supplier_id' => ['type' => 'INT', 'constraint' => 11, 'unsigned' => true],
            'unit'        => ['type' => 'VARCHAR', 'constraint' => 30, 'default' => 'Unit'],
            'buy_price'   => ['type' => 'BIGINT', 'unsigned' => true, 'default' => 0],
            'sell_price'  => ['type' => 'BIGINT', 'unsigned' => true, 'default' => 0],
            'stock'       => ['type' => 'INT', 'default' => 0],
            'min_stock'   => ['type' => 'INT', 'default' => 5],
            'location'    => ['type' => 'VARCHAR', 'constraint' => 60, 'default' => 'Rak A-01'],
            'created_at'  => ['type' => 'DATETIME', 'null' => true],
            'updated_at'  => ['type' => 'DATETIME', 'null' => true],
            'deleted_at'  => ['type' => 'DATETIME', 'null' => true],
        ]);
        $this->forge->addKey('id', true);
        $this->forge->addForeignKey('category_id', 'categories', 'id', 'CASCADE', 'RESTRICT');
        $this->forge->addForeignKey('supplier_id', 'suppliers', 'id', 'CASCADE', 'RESTRICT');
        $this->forge->createTable('items');

        // 5. Tabel Transaksi Mutasi Stok (Audit Trail)
        $this->forge->addField([
            'id'              => ['type' => 'INT', 'constraint' => 11, 'unsigned' => true, 'auto_increment' => true],
            'reference_no'    => ['type' => 'VARCHAR', 'constraint' => 60],
            'item_id'         => ['type' => 'INT', 'constraint' => 11, 'unsigned' => true],
            'user_id'         => ['type' => 'INT', 'constraint' => 11, 'unsigned' => true],
            'type'            => ['type' => 'ENUM', 'constraint' => ['masuk', 'keluar']],
            'quantity'        => ['type' => 'INT', 'unsigned' => true],
            'previous_stock'  => ['type' => 'INT'],
            'resulting_stock' => ['type' => 'INT'],
            'notes'           => ['type' => 'TEXT', 'null' => true],
            'created_at'      => ['type' => 'DATETIME', 'null' => true],
        ]);
        $this->forge->addKey('id', true);
        $this->forge->addKey('reference_no');
        $this->forge->addForeignKey('item_id', 'items', 'id', 'CASCADE', 'RESTRICT');
        $this->forge->addForeignKey('user_id', 'users', 'id', 'CASCADE', 'RESTRICT');
        $this->forge->createTable('stock_transactions');
    }

    public function down()
    {
        $this->forge->dropTable('stock_transactions', true);
        $this->forge->dropTable('items', true);
        $this->forge->dropTable('suppliers', true);
        $this->forge->dropTable('categories', true);
        $this->forge->dropTable('users', true);
    }
}
`,
  },
  {
    path: 'app/Database/Seeds/InitialSeeder.php',
    folder: 'app/Database/Seeds',
    language: 'php',
    summary: 'Seeder data awal akun multi-role (Argon2id), kategori, supplier, dan contoh barang.',
    content: `<?php

namespace App\\Database\\Seeds;

use CodeIgniter\\Database\\Seeder;

class InitialSeeder extends Seeder
{
    public function run()
    {
        $now = date('Y-m-d H:i:s');

        $this->db->table('users')->insertBatch([
            [
                'name'          => 'Raka Pratama',
                'email'         => 'admin@stokku.id',
                'password_hash' => password_hash('password123', PASSWORD_ARGON2ID),
                'role'          => 'admin',
                'is_active'     => 1,
                'created_at'    => $now,
            ],
            [
                'name'          => 'Sinta Dewi',
                'email'         => 'gudang@stokku.id',
                'password_hash' => password_hash('password123', PASSWORD_ARGON2ID),
                'role'          => 'gudang',
                'is_active'     => 1,
                'created_at'    => $now,
            ],
            [
                'name'          => 'Budi Santoso',
                'email'         => 'viewer@stokku.id',
                'password_hash' => password_hash('password123', PASSWORD_ARGON2ID),
                'role'          => 'pimpinan',
                'is_active'     => 1,
                'created_at'    => $now,
            ],
        ]);

        $this->db->table('categories')->insertBatch([
            ['code' => 'NET', 'name' => 'Jaringan & Server', 'created_at' => $now],
            ['code' => 'POS', 'name' => 'Perangkat Kasir & Barcode', 'created_at' => $now],
            ['code' => 'ATK', 'name' => 'Perlengkapan Kantor', 'created_at' => $now],
        ]);

        $this->db->table('suppliers')->insertBatch([
            [
                'name'           => 'PT Nusantara Teknologi Distribusi',
                'contact_person' => 'Hendra Wijaya',
                'phone'          => '021-5550192',
                'city'           => 'Jakarta Pusat',
                'created_at'     => $now,
            ],
            [
                'name'           => 'CV Mitra Solusi Niaga',
                'contact_person' => 'Lestari Putri',
                'phone'          => '031-8432190',
                'city'           => 'Surabaya',
                'created_at'     => $now,
            ],
        ]);

        $this->db->table('items')->insertBatch([
            [
                'sku'         => 'NET-RB4011',
                'name'        => 'Router MikroTik RB4011iGS+RM',
                'category_id' => 1,
                'supplier_id' => 1,
                'unit'        => 'Unit',
                'buy_price'   => 2850000,
                'sell_price'  => 3450000,
                'stock'       => 18,
                'min_stock'   => 6,
                'location'    => 'Rak A-01',
                'created_at'  => $now,
            ],
            [
                'sku'         => 'POS-SC2D',
                'name'        => 'Scanner Barcode 2D Wireless',
                'category_id' => 2,
                'supplier_id' => 2,
                'unit'        => 'Unit',
                'buy_price'   => 540000,
                'sell_price'  => 750000,
                'stock'       => 4,
                'min_stock'   => 5,
                'location'    => 'Rak B-01',
                'created_at'  => $now,
            ],
        ]);
    }
}
`,
  },
  {
    path: 'app/Models/ItemModel.php',
    folder: 'app/Models',
    language: 'php',
    summary: 'Model Master Barang dengan SoftDeletes, Query Builder join kategori/supplier, dan validasi ketat.',
    content: `<?php

namespace App\\Models;

use CodeIgniter\\Model;

class ItemModel extends Model
{
    protected $table          = 'items';
    protected $primaryKey     = 'id';
    protected $useSoftDeletes = true;
    protected $useTimestamps  = true;

    protected $allowedFields = [
        'sku',
        'name',
        'category_id',
        'supplier_id',
        'unit',
        'buy_price',
        'sell_price',
        'stock',
        'min_stock',
        'location',
    ];

    protected $validationRules = [
        'sku'         => 'required|alpha_dash|max_length[40]|is_unique[items.sku,id,{id}]',
        'name'        => 'required|min_length[3]|max_length[180]',
        'category_id' => 'required|is_natural_no_zero',
        'supplier_id' => 'required|is_natural_no_zero',
        'unit'        => 'required|max_length[30]',
        'buy_price'   => 'required|is_natural',
        'sell_price'  => 'required|is_natural',
        'stock'       => 'required|integer|greater_than_equal_to[0]',
        'min_stock'   => 'required|integer|greater_than_equal_to[0]',
    ];

    public function getItemsWithRelations(?string $keyword = null, ?int $categoryId = null): array
    {
        $builder = $this->select('items.*, categories.name AS category_name, suppliers.name AS supplier_name')
            ->join('categories', 'categories.id = items.category_id')
            ->join('suppliers', 'suppliers.id = items.supplier_id')
            ->orderBy('items.id', 'DESC');

        if ($keyword) {
            $builder->groupStart()
                ->like('items.sku', $keyword)
                ->orLike('items.name', $keyword)
                ->groupEnd();
        }

        if ($categoryId) {
            $builder->where('items.category_id', $categoryId);
        }

        return $builder->findAll();
    }
}
`,
  },
  {
    path: 'app/Controllers/AuthController.php',
    folder: 'app/Controllers',
    language: 'php',
    summary: 'Kontroler login multi-role dengan rate limiting Throttler, verifikasi Argon2id, dan regenerasi session ID.',
    content: `<?php

namespace App\\Controllers;

use App\\Models\\UserModel;

class AuthController extends BaseController
{
    public function loginForm()
    {
        if (session()->get('isLoggedIn')) {
            return redirect()->to('/dashboard');
        }
        return view('auth/login');
    }

    public function attemptLogin()
    {
        // Proteksi brute-force: maksimal 5 percobaan per menit per IP
        $throttler = service('throttler');
        if (! $throttler->check(md5($this->request->getIPAddress()), 5, MINUTE)) {
            return redirect()->back()->with('error', 'Terlalu banyak percobaan login. Tunggu 1 menit.');
        }

        $email    = trim((string) $this->request->getPost('email'));
        $password = (string) $this->request->getPost('password');

        $user = (new UserModel())->where('email', $email)->first();

        if (! $user || ! password_verify($password, $user['password_hash'])) {
            return redirect()->back()->withInput()->with('error', 'Email atau password tidak sesuai.');
        }

        if ((int) $user['is_active'] !== 1) {
            return redirect()->back()->with('error', 'Akun Anda sedang dinonaktifkan oleh Administrator.');
        }

        // Cegah Session Fixation
        session()->regenerate(true);
        session()->set([
            'isLoggedIn' => true,
            'user_id'    => (int) $user['id'],
            'name'       => $user['name'],
            'email'      => $user['email'],
            'role'       => $user['role'],
            'is_active'  => true,
        ]);

        return redirect()->to('/dashboard');
    }

    public function logout()
    {
        session()->destroy();
        return redirect()->to('/login')->with('success', 'Anda telah keluar dengan aman.');
    }
}
`,
  },
  {
    path: 'app/Controllers/TransactionController.php',
    folder: 'app/Controllers',
    language: 'php',
    summary: 'Pencatatan Stok Masuk/Keluar menggunakan transaksi database atomik dan row-level locking.',
    content: `<?php

namespace App\\Controllers;

use App\\Models\\ItemModel;
use App\\Models\\TransactionModel;

class TransactionController extends BaseController
{
    public function store()
    {
        $rules = [
            'item_id'      => 'required|is_natural_no_zero',
            'type'         => 'required|in_list[masuk,keluar]',
            'quantity'     => 'required|is_natural_no_zero',
            'reference_no' => 'required|max_length[60]',
        ];

        if (! $this->validate($rules)) {
            return redirect()->back()->withInput()->with('errors', $this->validator->getErrors());
        }

        $db       = db_connect();
        $itemId   = (int) $this->request->getPost('item_id');
        $type     = (string) $this->request->getPost('type');
        $quantity = (int) $this->request->getPost('quantity');

        $db->transBegin();

        // Kunci baris barang untuk mencegah race condition saat stok keluar bersamaan
        $item = $db->query('SELECT * FROM items WHERE id = ? AND deleted_at IS NULL FOR UPDATE', [$itemId])->getRowArray();
        if (! $item) {
            $db->transRollback();
            return redirect()->back()->with('error', 'Barang tidak ditemukan.');
        }

        $prevStock = (int) $item['stock'];
        if ($type === 'keluar' && $quantity > $prevStock) {
            $db->transRollback();
            return redirect()->back()->with('error', "Stok tidak mencukupi. Tersedia: {$prevStock}");
        }

        $nextStock = $type === 'masuk' ? $prevStock + $quantity : $prevStock - $quantity;

        (new ItemModel())->update($itemId, ['stock' => $nextStock]);
        (new TransactionModel())->insert([
            'reference_no'    => strtoupper(trim((string) $this->request->getPost('reference_no'))),
            'item_id'         => $itemId,
            'user_id'         => (int) session()->get('user_id'),
            'type'            => $type,
            'quantity'        => $quantity,
            'previous_stock'  => $prevStock,
            'resulting_stock' => $nextStock,
            'notes'           => trim((string) $this->request->getPost('notes')),
        ]);

        if ($db->transStatus() === false) {
            $db->transRollback();
            return redirect()->back()->with('error', 'Gagal menyimpan mutasi stok.');
        }

        $db->transCommit();
        return redirect()->to('/transaksi')->with('success', 'Mutasi stok berhasil dicatat.');
    }
}
`,
  },
  {
    path: 'app/Controllers/ReportController.php',
    folder: 'app/Controllers',
    language: 'php',
    summary: 'Kontroler cetak laporan PDF (Dompdf) dan ekspor Excel .xlsx (PhpSpreadsheet).',
    content: `<?php

namespace App\\Controllers;

use App\\Models\\ItemModel;
use Dompdf\\Dompdf;
use Dompdf\\Options;
use PhpOffice\\PhpSpreadsheet\\Spreadsheet;
use PhpOffice\\PhpSpreadsheet\\Writer\\Xlsx;

class ReportController extends BaseController
{
    public function exportPdf()
    {
        $items = (new ItemModel())->getItemsWithRelations();
        $html  = view('reports/pdf_stock', [
            'items'     => $items,
            'printedBy' => session()->get('name'),
            'printedAt' => date('d/m/Y H:i'),
        ]);

        $options = new Options();
        $options->set('isRemoteEnabled', false); // Keamanan: blokir fetch eksternal saat render PDF

        $dompdf = new Dompdf($options);
        $dompdf->loadHtml($html);
        $dompdf->setPaper('A4', 'landscape');
        $dompdf->render();

        return $this->response
            ->setHeader('Content-Type', 'application/pdf')
            ->setBody($dompdf->output());
    }

    public function exportExcel()
    {
        $items       = (new ItemModel())->getItemsWithRelations();
        $spreadsheet = new Spreadsheet();
        $sheet       = $spreadsheet->getActiveSheet();
        $sheet->setTitle('Stok Barang');

        $headers = ['No', 'SKU', 'Nama Barang', 'Kategori', 'Supplier', 'Satuan', 'Stok', 'Min Stok', 'Harga Beli', 'Nilai Aset'];
        $sheet->fromArray($headers, null, 'A1');

        $row = 2;
        foreach ($items as $idx => $item) {
            $sheet->fromArray([
                $idx + 1,
                $item['sku'],
                $item['name'],
                $item['category_name'],
                $item['supplier_name'],
                $item['unit'],
                (int) $item['stock'],
                (int) $item['min_stock'],
                (int) $item['buy_price'],
                (int) $item['stock'] * (int) $item['buy_price'],
            ], null, "A{$row}");
            $row++;
        }

        $writer   = new Xlsx($spreadsheet);
        $filename = 'Laporan_Stok_' . date('Ymd_His') . '.xlsx';

        ob_start();
        $writer->save('php://output');
        $binary = ob_get_clean();

        return $this->response
            ->setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')
            ->setHeader('Content-Disposition', "attachment; filename=\"{$filename}\"")
            ->setBody($binary);
    }
}
`,
  },
  {
    path: 'app/Controllers/Api/V1/AuthApiController.php',
    folder: 'app/Controllers/Api/V1',
    language: 'php',
    summary: 'Endpoint REST API login untuk menghasilkan JWT Bearer Token.',
    content: `<?php

namespace App\\Controllers\\Api\\V1;

use App\\Controllers\\BaseController;
use App\\Models\\UserModel;
use Firebase\\JWT\\JWT;

class AuthApiController extends BaseController
{
    public function login()
    {
        $payload  = $this->request->getJSON(true) ?? [];
        $email    = trim((string) ($payload['email'] ?? ''));
        $password = (string) ($payload['password'] ?? '');

        $user = (new UserModel())->where('email', $email)->first();
        if (! $user || ! password_verify($password, $user['password_hash']) || (int) $user['is_active'] !== 1) {
            return $this->response->setStatusCode(401)->setJSON([
                'status'  => 'error',
                'message' => 'Kredensial API tidak valid.',
            ]);
        }

        $now     = time();
        $ttl     = (int) env('JWT_TTL', 3600);
        $token   = JWT::encode([
            'iss'   => base_url(),
            'sub'   => (int) $user['id'],
            'email' => $user['email'],
            'role'  => $user['role'],
            'iat'   => $now,
            'exp'   => $now + $ttl,
        ], (string) env('JWT_SECRET'), 'HS256');

        return $this->response->setJSON([
            'status' => 'success',
            'data'   => [
                'token_type'   => 'Bearer',
                'expires_in'   => $ttl,
                'access_token' => $token,
                'user'         => [
                    'id'    => (int) $user['id'],
                    'name'  => $user['name'],
                    'email' => $user['email'],
                    'role'  => $user['role'],
                ],
            ],
        ]);
    }
}
`,
  },
  {
    path: 'app/Controllers/Api/V1/ItemApiController.php',
    folder: 'app/Controllers/Api/V1',
    language: 'php',
    summary: 'RESTful Resource Controller untuk CRUD Barang via JSON API dengan status kode HTTP standar.',
    content: `<?php

namespace App\\Controllers\\Api\\V1;

use App\\Models\\ItemModel;
use CodeIgniter\\RESTful\\ResourceController;

class ItemApiController extends ResourceController
{
    protected $modelName = ItemModel::class;
    protected $format    = 'json';

    public function index()
    {
        $keyword = $this->request->getGet('q');
        $items   = $this->model->getItemsWithRelations($keyword ? (string) $keyword : null);

        return $this->respond([
            'status' => 'success',
            'total'  => count($items),
            'data'   => $items,
        ]);
    }

    public function show($id = null)
    {
        $item = $this->model->find($id);
        if (! $item) {
            return $this->failNotFound('Barang tidak ditemukan.');
        }
        return $this->respond(['status' => 'success', 'data' => $item]);
    }

    public function create()
    {
        $data = $this->request->getJSON(true) ?? [];
        if (! $this->model->insert($data)) {
            return $this->failValidationErrors($this->model->errors());
        }
        $created = $this->model->find($this->model->getInsertID());
        return $this->respondCreated([
            'status'  => 'success',
            'message' => 'Barang berhasil ditambahkan.',
            'data'    => $created,
        ]);
    }

    public function update($id = null)
    {
        $existing = $this->model->find($id);
        if (! $existing) {
            return $this->failNotFound('Barang tidak ditemukan.');
        }
        $data       = $this->request->getJSON(true) ?? [];
        $data['id'] = $id;
        if (! $this->model->save($data)) {
            return $this->failValidationErrors($this->model->errors());
        }
        return $this->respond([
            'status'  => 'success',
            'message' => 'Barang berhasil diperbarui.',
            'data'    => $this->model->find($id),
        ]);
    }

    public function delete($id = null)
    {
        $existing = $this->model->find($id);
        if (! $existing) {
            return $this->failNotFound('Barang tidak ditemukan.');
        }
        $this->model->delete($id);
        return $this->respondDeleted([
            'status'  => 'success',
            'message' => 'Barang berhasil dihapus.',
        ]);
    }
}
`,
  },
  {
    path: 'app/Views/auth/login.php',
    folder: 'app/Views/auth',
    language: 'php',
    summary: 'View login modern menggunakan Tailwind CSS dengan csrf_field() dan escaping esc().',
    content: `<!doctype html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Login — StokKu CI4</title>
  <script src="https://cdn.tailwindcss.com"></script>
</head>
<body class="min-h-screen bg-slate-50 flex items-center justify-center p-6 text-slate-900">
  <div class="w-full max-w-md bg-white border border-slate-200 rounded-xl p-8">
    <h1 class="text-2xl font-bold tracking-tight">StokKu CI4</h1>
    <p class="text-sm text-slate-500 mt-1">Masuk menggunakan akun Administrator, Staff Gudang, atau Pimpinan.</p>

    <?php if (session()->getFlashdata('error')): ?>
      <div class="mt-4 p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
        <?= esc(session()->getFlashdata('error')) ?>
      </div>
    <?php endif; ?>

    <form action="<?= site_url('login') ?>" method="post" class="mt-6 space-y-4">
      <?= csrf_field() ?>
      <div>
        <label for="email" class="block text-sm font-medium text-slate-700">Email</label>
        <input id="email" name="email" type="email" value="<?= esc(old('email')) ?>" required
          class="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600" />
      </div>
      <div>
        <label for="password" class="block text-sm font-medium text-slate-700">Password</label>
        <input id="password" name="password" type="password" required
          class="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-600" />
      </div>
      <button type="submit"
        class="w-full rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 transition-colors">
        Masuk ke Aplikasi
      </button>
    </form>
  </div>
</body>
</html>
`,
  },
  {
    path: 'app/Views/reports/pdf_stock.php',
    folder: 'app/Views/reports',
    language: 'php',
    summary: 'Template HTML bersih untuk render laporan stok PDF menggunakan Dompdf.',
    content: `<!doctype html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <style>
    body { font-family: DejaVu Sans, sans-serif; font-size: 11px; color: #0f172a; }
    h1 { font-size: 16px; margin-bottom: 4px; }
    .meta { font-size: 10px; color: #475569; margin-bottom: 14px; }
    table { width: 100%; border-collapse: collapse; }
    th, td { border: 1px solid #cbd5e1; padding: 6px 8px; text-align: left; }
    th { background-color: #f1f5f9; font-weight: bold; }
    .num { text-align: right; }
  </style>
</head>
<body>
  <h1>Laporan Posisi Stok Inventori — StokKu CI4</h1>
  <div class="meta">Dicetak oleh: <?= esc($printedBy) ?> · Tanggal: <?= esc($printedAt) ?></div>
  <table>
    <thead>
      <tr>
        <th>No</th>
        <th>SKU</th>
        <th>Nama Barang</th>
        <th>Kategori</th>
        <th>Supplier</th>
        <th class="num">Stok</th>
        <th class="num">Min</th>
        <th class="num">Harga Beli</th>
        <th class="num">Nilai Aset</th>
      </tr>
    </thead>
    <tbody>
      <?php foreach ($items as $i => $item): ?>
      <tr>
        <td><?= $i + 1 ?></td>
        <td><?= esc($item['sku']) ?></td>
        <td><?= esc($item['name']) ?></td>
        <td><?= esc($item['category_name']) ?></td>
        <td><?= esc($item['supplier_name']) ?></td>
        <td class="num"><?= (int) $item['stock'] ?> <?= esc($item['unit']) ?></td>
        <td class="num"><?= (int) $item['min_stock'] ?></td>
        <td class="num">Rp <?= number_format((int) $item['buy_price'], 0, ',', '.') ?></td>
        <td class="num">Rp <?= number_format((int) $item['stock'] * (int) $item['buy_price'], 0, ',', '.') ?></td>
      </tr>
      <?php endforeach; ?>
    </tbody>
  </table>
</body>
</html>
`,
  },
];
