<?php
declare(strict_types=1);

define('APP_INIT', true);
require_once __DIR__ . '/db.php';
require_once __DIR__ . '/helpers.php';

try {
    $pdo = db();
    start_app_session();
    $method = $_SERVER['REQUEST_METHOD'] ?? 'GET';
    $action = $_GET['action'] ?? '';

    if ($method === 'GET' && ($action === '' || $action === 'session')) {
        $userCount = (int) $pdo->query('SELECT COUNT(*) FROM users')->fetchColumn();
        $user = current_user($pdo);
        json_response([
            'ok' => true,
            'needsSetup' => $userCount === 0,
            'authenticated' => $user !== null,
            'user' => $user,
            'csrfToken' => csrf_token(),
            'dbDriver' => DB_DRIVER,
        ]);
    }

    if ($method === 'POST' && $action === 'setup') {
        $userCount = (int) $pdo->query('SELECT COUNT(*) FROM users')->fetchColumn();
        if ($userCount > 0) {
            json_response(['ok' => false, 'error' => 'Initial admin account already exists. Please sign in.'], 409);
        }

        $body = read_json_body();
        $fullName = trim((string) ($body['full_name'] ?? ''));
        $username = trim((string) ($body['username'] ?? ''));
        $email = trim((string) ($body['email'] ?? ''));
        $password = (string) ($body['password'] ?? '');

        if ($fullName === '' || str_len($fullName) > 100) {
            json_response(['ok' => false, 'error' => 'Full name is required (max 100 characters).'], 422);
        }
        if (!preg_match('/^[a-zA-Z0-9._-]{3,40}$/', $username)) {
            json_response(['ok' => false, 'error' => 'Username must be 3-40 characters (letters, numbers, ., _, -).'], 422);
        }
        if (!filter_var($email, FILTER_VALIDATE_EMAIL) || str_len($email) > 150) {
            json_response(['ok' => false, 'error' => 'Please enter a valid email address.'], 422);
        }
        if (strlen($password) < 8) {
            json_response(['ok' => false, 'error' => 'Password must be at least 8 characters long.'], 422);
        }

        $hash = password_hash($password, PASSWORD_DEFAULT);
        $userCode = 'USR-0001';
        $stmt = $pdo->prepare(
            'INSERT INTO users (user_code, full_name, username, email, password_hash, role, status, last_login_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)'
        );
        $stmt->execute([$userCode, $fullName, $username, strtolower($email), $hash, 'admin', 'Active']);
        $userId = (int) $pdo->lastInsertId();

        session_regenerate_id(true);
        $_SESSION['user_id'] = $userId;
        $_SESSION['csrf_token'] = bin2hex(random_bytes(32));

        log_activity($pdo, $userId, $username, 'Created initial admin account', 'users', $userCode);
        $user = current_user($pdo);

        json_response([
            'ok' => true,
            'user' => $user,
            'csrfToken' => $_SESSION['csrf_token'],
        ], 201);
    }

    if ($method === 'POST' && $action === 'login') {
        $body = read_json_body();
        $identifier = trim((string) ($body['identifier'] ?? $body['email'] ?? ''));
        $password = (string) ($body['password'] ?? '');

        if ($identifier === '' || $password === '') {
            json_response(['ok' => false, 'error' => 'Username/email and password are required.'], 422);
        }

        $stmt = $pdo->prepare(
            'SELECT * FROM users WHERE LOWER(email) = LOWER(?) OR LOWER(username) = LOWER(?) LIMIT 1'
        );
        $stmt->execute([$identifier, $identifier]);
        $row = $stmt->fetch();

        if (!$row || !password_verify($password, $row['password_hash'])) {
            json_response(['ok' => false, 'error' => 'Invalid credentials. Check your username/email and password.'], 401);
        }

        if ($row['status'] !== 'Active') {
            json_response(['ok' => false, 'error' => 'This account is disabled. Contact an administrator.'], 403);
        }

        if (password_needs_rehash($row['password_hash'], PASSWORD_DEFAULT)) {
            $newHash = password_hash($password, PASSWORD_DEFAULT);
            $pdo->prepare('UPDATE users SET password_hash = ? WHERE id = ?')->execute([$newHash, (int) $row['id']]);
        }

        $pdo->prepare('UPDATE users SET last_login_at = CURRENT_TIMESTAMP WHERE id = ?')->execute([(int) $row['id']]);

        session_regenerate_id(true);
        $_SESSION['user_id'] = (int) $row['id'];
        $_SESSION['csrf_token'] = bin2hex(random_bytes(32));

        log_activity($pdo, (int) $row['id'], $row['username'], 'Signed in to admin panel', 'users', $row['user_code']);
        $user = current_user($pdo);

        json_response([
            'ok' => true,
            'user' => $user,
            'csrfToken' => $_SESSION['csrf_token'],
        ]);
    }

    if ($method === 'POST' && $action === 'logout') {
        if (!empty($_SESSION['user_id'])) {
            require_csrf();
        }
        $_SESSION = [];
        if (ini_get('session.use_cookies')) {
            $params = session_get_cookie_params();
            setcookie(session_name(), '', time() - 42000, $params['path'], $params['domain'], $params['secure'], $params['httponly']);
        }
        session_destroy();
        json_response(['ok' => true]);
    }

    if ($method === 'POST' && $action === 'change-password') {
        $authUser = require_auth($pdo);
        require_csrf();
        $body = read_json_body();
        $currentPassword = (string) ($body['current_password'] ?? '');
        $newPassword = (string) ($body['new_password'] ?? '');

        if ($currentPassword === '' || strlen($newPassword) < 8) {
            json_response(['ok' => false, 'error' => 'Current password and a new password (min 8 chars) are required.'], 422);
        }

        $stmt = $pdo->prepare('SELECT password_hash FROM users WHERE id = ? LIMIT 1');
        $stmt->execute([$authUser['id']]);
        $hash = $stmt->fetchColumn();

        if (!is_string($hash) || !password_verify($currentPassword, $hash)) {
            json_response(['ok' => false, 'error' => 'Current password is incorrect.'], 401);
        }

        $newHash = password_hash($newPassword, PASSWORD_DEFAULT);
        $pdo->prepare('UPDATE users SET password_hash = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
            ->execute([$newHash, $authUser['id']]);

        log_activity($pdo, $authUser['id'], $authUser['username'], 'Changed own password', 'users', $authUser['user_code']);
        json_response(['ok' => true, 'message' => 'Password updated successfully.']);
    }

    json_response(['ok' => false, 'error' => 'Unsupported auth request.'], 400);
} catch (Throwable $e) {
    json_response(['ok' => false, 'error' => 'Authentication service error: ' . $e->getMessage()], 500);
}
