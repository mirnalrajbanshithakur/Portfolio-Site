<?php
declare(strict_types=1);

if (!defined('APP_INIT')) {
    http_response_code(403);
    exit('Forbidden');
}

require_once __DIR__ . '/config.php';

function db(): PDO
{
    static $pdo = null;
    if ($pdo instanceof PDO) {
        return $pdo;
    }

    $options = [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
    ];

    if (DB_DRIVER === 'mysql') {
        $dsn = sprintf(
            'mysql:host=%s;port=%s;dbname=%s;charset=%s',
            DB_HOST,
            DB_PORT,
            DB_NAME,
            DB_CHARSET
        );
        $pdo = new PDO($dsn, DB_USER, DB_PASS, $options);
        ensure_mysql_seeded($pdo);
        return $pdo;
    }

    $dbDir = dirname(DB_SQLITE_PATH);
    if (!is_dir($dbDir)) {
        mkdir($dbDir, 0750, true);
    }

    $pdo = new PDO('sqlite:' . DB_SQLITE_PATH, null, null, $options);
    $pdo->exec('PRAGMA foreign_keys = ON');
    $pdo->exec('PRAGMA busy_timeout = 5000');
    init_sqlite_schema($pdo);
    return $pdo;
}

function init_sqlite_schema(PDO $pdo): void
{
    $pdo->exec(<<<'SQL'
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_code TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  username TEXT NOT NULL UNIQUE,
  email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'editor' CHECK(role IN ('admin', 'editor')),
  status TEXT NOT NULL DEFAULT 'Active' CHECK(status IN ('Active', 'Disabled')),
  last_login_at TEXT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS project_records (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  record_code TEXT NOT NULL UNIQUE,
  category TEXT NOT NULL DEFAULT 'detection',
  type_label TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  tags TEXT NOT NULL DEFAULT '[]',
  project_url TEXT NULL,
  status TEXT NOT NULL DEFAULT 'Active' CHECK(status IN ('Active', 'Draft', 'Archived')),
  created_by INTEGER NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
);

CREATE INDEX IF NOT EXISTS idx_projects_status_cat ON project_records (status, category);

CREATE TABLE IF NOT EXISTS contact_messages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  record_code TEXT NOT NULL UNIQUE,
  sender_name TEXT NOT NULL,
  sender_email TEXT NOT NULL,
  message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'Pending' CHECK(status IN ('Pending', 'Reviewed', 'Archived')),
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS activity_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NULL,
  actor_name TEXT NOT NULL,
  action TEXT NOT NULL,
  target_table TEXT NOT NULL,
  target_code TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS app_meta (
  meta_key TEXT PRIMARY KEY,
  meta_value TEXT NOT NULL
);
SQL);

    seed_initial_projects($pdo);
}

function ensure_mysql_seeded(PDO $pdo): void
{
    try {
        seed_initial_projects($pdo);
    } catch (Throwable $e) {
        // Leave schema errors to bubble on actual queries if schema.sql was not imported yet.
    }
}

function seed_energie_project(PDO $pdo): void
{
    $check = $pdo->prepare('SELECT id FROM project_records WHERE record_code = ? OR title = ? LIMIT 1');
    $check->execute(['PRJ-1005', 'Energie']);
    if ($check->fetchColumn() !== false) {
        return;
    }

    $insert = $pdo->prepare(
        'INSERT INTO project_records (record_code, category, type_label, title, description, tags, project_url, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    );
    $insert->execute([
        'PRJ-1005',
        'design',
        'Design · Interactive Web',
        'Energie',
        'An interactive clean-energy concept site combining a rooftop solar estimator with 3D solar, wind and battery scenes.',
        json_encode(['WebGL2', 'Interactive 3D', 'Solar estimator'], JSON_UNESCAPED_UNICODE),
        'Projects/Energie/index.html',
        'Active',
    ]);
}

function seed_initial_projects(PDO $pdo): void
{
    $stmt = $pdo->prepare('SELECT meta_value FROM app_meta WHERE meta_key = ?');
    $stmt->execute(['projects_seeded']);
    $seeded = $stmt->fetchColumn() !== false;
    if ($seeded) {
        seed_energie_project($pdo);
        return;
    }

    $count = (int) $pdo->query('SELECT COUNT(*) FROM project_records')->fetchColumn();
    if ($count === 0) {
        $defaults = [
            [
                'PRJ-1001',
                'detection',
                'Detection · Lab',
                'Home SOC Lab',
                'A virtual network with a SIEM collecting logs from Windows and Linux hosts, with alert rules written for brute-force logins and suspicious PowerShell.',
                json_encode(['SIEM', 'Sysmon', 'Alert rules'], JSON_UNESCAPED_UNICODE),
                'Projects/Home%20SOC%20Lab/index.html',
            ],
            [
                'PRJ-1002',
                'testing',
                'Testing · Web',
                'Web App Vulnerability Assessment',
                'A structured test of a deliberately vulnerable web app against the OWASP Top 10, ending in a ranked report with fixes a developer can act on.',
                json_encode(['OWASP', 'Burp Suite', 'Reporting'], JSON_UNESCAPED_UNICODE),
                'Projects/Web%20App%20Vulnerability%20Assessment/index.html',
            ],
            [
                'PRJ-1003',
                'awareness',
                'Awareness · People',
                'Phishing Awareness Campaign',
                'A safe simulated phishing exercise with a short training session afterwards, so staff learn the warning signs from a harmless example.',
                json_encode(['Social engineering', 'Training'], JSON_UNESCAPED_UNICODE),
                'Projects/Phishing%20Awareness%20Campaign/index.html',
            ],
            [
                'PRJ-1004',
                'defence',
                'Defence · Network',
                'Network Hardening Audit',
                'A review of firewall rules, open ports and default settings on a small office network, with a checklist to keep it secure over time.',
                json_encode(['Nmap', 'Firewall', 'CIS controls'], JSON_UNESCAPED_UNICODE),
                'Projects/Network%20Hardening%20Audit/index.html',
            ],
        ];

        $insert = $pdo->prepare(
            'INSERT INTO project_records (record_code, category, type_label, title, description, tags, project_url, status)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
        );
        foreach ($defaults as $row) {
            $insert->execute([$row[0], $row[1], $row[2], $row[3], $row[4], $row[5], $row[6], 'Active']);
        }
    }

    seed_energie_project($pdo);

    $meta = $pdo->prepare('INSERT INTO app_meta (meta_key, meta_value) VALUES (?, ?)');
    try {
        $meta->execute(['projects_seeded', '1']);
    } catch (Throwable $e) {
        // Ignore race condition on concurrent first request
    }
}
