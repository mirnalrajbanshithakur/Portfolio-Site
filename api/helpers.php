<?php
declare(strict_types=1);

if (!defined('APP_INIT')) {
    http_response_code(403);
    exit('Forbidden');
}

function start_app_session(): void
{
    if (session_status() === PHP_SESSION_ACTIVE) {
        return;
    }
    $isHttps = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off')
        || (($_SERVER['SERVER_PORT'] ?? null) == 443);

    session_name('MIRNAL_ADMIN_SESS');
    session_set_cookie_params([
        'lifetime' => 0,
        'path' => '/',
        'secure' => $isHttps,
        'httponly' => true,
        'samesite' => 'Lax',
    ]);
    ini_set('session.use_strict_mode', '1');
    session_start();
}

function json_response(array $payload, int $status = 200): void
{
    http_response_code($status);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store, no-cache, must-revalidate, max-age=0');
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function read_json_body(): array
{
    $raw = file_get_contents('php://input');
    if ($raw === false || trim($raw) === '') {
        return $_POST ?: [];
    }
    $data = json_decode($raw, true);
    if (!is_array($data)) {
        json_response(['ok' => false, 'error' => 'Invalid JSON request body.'], 400);
    }
    return $data;
}

function csrf_token(): string
{
    start_app_session();
    if (empty($_SESSION['csrf_token']) || !is_string($_SESSION['csrf_token'])) {
        $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
    }
    return $_SESSION['csrf_token'];
}

function require_csrf(): void
{
    $expected = csrf_token();
    $provided = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? '';
    if (!is_string($provided) || $provided === '' || !hash_equals($expected, $provided)) {
        json_response(['ok' => false, 'error' => 'Invalid or missing CSRF token. Reload and try again.'], 403);
    }
}

function safe_user_row(array $row): array
{
    return [
        'id' => (int) $row['id'],
        'user_code' => $row['user_code'],
        'full_name' => $row['full_name'],
        'username' => $row['username'],
        'email' => $row['email'],
        'role' => $row['role'],
        'status' => $row['status'],
        'last_login_at' => $row['last_login_at'],
        'created_at' => $row['created_at'],
        'updated_at' => $row['updated_at'],
    ];
}

function current_user(PDO $pdo): ?array
{
    start_app_session();
    $userId = $_SESSION['user_id'] ?? null;
    if (!$userId) {
        return null;
    }

    $stmt = $pdo->prepare(
        'SELECT id, user_code, full_name, username, email, role, status, last_login_at, created_at, updated_at
         FROM users WHERE id = ? LIMIT 1'
    );
    $stmt->execute([(int) $userId]);
    $user = $stmt->fetch();

    if (!$user || $user['status'] !== 'Active') {
        unset($_SESSION['user_id']);
        return null;
    }

    return safe_user_row($user);
}

function require_auth(PDO $pdo, array $allowedRoles = ['admin', 'editor']): array
{
    $user = current_user($pdo);
    if (!$user) {
        json_response(['ok' => false, 'error' => 'Authentication required. Please sign in.'], 401);
    }
    if (!in_array($user['role'], $allowedRoles, true)) {
        json_response(['ok' => false, 'error' => 'Insufficient permissions for this action.'], 403);
    }
    return $user;
}

function str_len(string $value): int
{
    return function_exists('mb_strlen') ? mb_strlen($value, 'UTF-8') : strlen($value);
}

function str_sub(string $value, int $start, int $length): string
{
    return function_exists('mb_substr') ? mb_substr($value, $start, $length, 'UTF-8') : substr($value, $start, $length);
}

function log_activity(PDO $pdo, ?int $userId, string $actorName, string $action, string $targetTable, string $targetCode): void
{
    $stmt = $pdo->prepare(
        'INSERT INTO activity_logs (user_id, actor_name, action, target_table, target_code)
         VALUES (?, ?, ?, ?, ?)'
    );
    $stmt->execute([
        $userId,
        str_sub($actorName, 0, 100),
        str_sub($action, 0, 200),
        str_sub($targetTable, 0, 60),
        str_sub($targetCode, 0, 40),
    ]);
}

function next_record_code(PDO $pdo, string $table, string $column, string $prefix, int $startNumber = 1001): string
{
    $allowedTables = [
        'project_records' => 'record_code',
        'users' => 'user_code',
        'contact_messages' => 'record_code',
    ];
    if (!isset($allowedTables[$table]) || $allowedTables[$table] !== $column) {
        throw new InvalidArgumentException('Invalid table for record code.');
    }

    $rows = $pdo->query("SELECT {$column} FROM {$table}")->fetchAll(PDO::FETCH_COLUMN);
    $maxNum = $startNumber - 1;
    foreach ($rows as $code) {
        if (is_string($code) && preg_match('/^' . preg_quote($prefix, '/') . '-(\d+)$/', $code, $m)) {
            $val = (int) $m[1];
            if ($val > $maxNum) {
                $maxNum = $val;
            }
        }
    }
    $pad = $prefix === 'PRJ' ? 4 : 4;
    return $prefix . '-' . str_pad((string) ($maxNum + 1), $pad, '0', STR_PAD_LEFT);
}

function decode_project_row(array $row): array
{
    $tags = json_decode((string) ($row['tags'] ?? '[]'), true);
    if (!is_array($tags)) {
        $tags = [];
    }
    $cleanTags = [];
    foreach ($tags as $tag) {
        $t = trim((string) $tag);
        if ($t !== '') {
            $cleanTags[] = $t;
        }
    }

    return [
        'id' => (int) $row['id'],
        'record_code' => $row['record_code'],
        'category' => $row['category'],
        'type_label' => $row['type_label'],
        'type' => $row['type_label'],
        'title' => $row['title'],
        'description' => $row['description'],
        'tags' => $cleanTags,
        'project_url' => $row['project_url'] ?: null,
        'status' => $row['status'],
        'created_at' => $row['created_at'],
        'updated_at' => $row['updated_at'],
    ];
}

function normalize_tags($rawTags): array
{
    if (is_string($rawTags)) {
        $rawTags = explode(',', $rawTags);
    }
    if (!is_array($rawTags)) {
        return [];
    }
    $out = [];
    foreach ($rawTags as $tag) {
        $clean = trim((string) $tag);
        if ($clean !== '' && !in_array($clean, $out, true)) {
            $out[] = str_sub($clean, 0, 40);
        }
        if (count($out) >= 12) {
            break;
        }
    }
    return $out;
}
