<?php
declare(strict_types=1);

define('APP_INIT', true);
require_once __DIR__ . '/db.php';
require_once __DIR__ . '/helpers.php';

try {
    $pdo = db();
    $method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

    if ($method === 'GET') {
        $authUser = require_auth($pdo);
        if ($authUser['role'] === 'admin') {
            $rows = $pdo->query(
                'SELECT id, user_code, full_name, username, email, role, status, last_login_at, created_at, updated_at
                 FROM users ORDER BY id ASC'
            )->fetchAll();
            $users = array_map('safe_user_row', $rows);
        } else {
            $users = [$authUser];
        }
        json_response(['ok' => true, 'users' => $users]);
    }

    if ($method === 'POST') {
        $authUser = require_auth($pdo, ['admin']);
        require_csrf();
        $body = read_json_body();

        $fullName = trim((string) ($body['full_name'] ?? ''));
        $username = trim((string) ($body['username'] ?? ''));
        $email = strtolower(trim((string) ($body['email'] ?? '')));
        $password = (string) ($body['password'] ?? '');
        $role = trim((string) ($body['role'] ?? 'editor'));
        $status = trim((string) ($body['status'] ?? 'Active'));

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
        if (!in_array($role, ['admin', 'editor'], true)) {
            json_response(['ok' => false, 'error' => 'Role must be admin or editor.'], 422);
        }
        if (!in_array($status, ['Active', 'Disabled'], true)) {
            json_response(['ok' => false, 'error' => 'Status must be Active or Disabled.'], 422);
        }

        $dup = $pdo->prepare('SELECT id FROM users WHERE LOWER(username) = LOWER(?) OR LOWER(email) = LOWER(?) LIMIT 1');
        $dup->execute([$username, $email]);
        if ($dup->fetchColumn() !== false) {
            json_response(['ok' => false, 'error' => 'A user with that username or email already exists.'], 409);
        }

        $userCode = next_record_code($pdo, 'users', 'user_code', 'USR', 1);
        $hash = password_hash($password, PASSWORD_DEFAULT);

        $stmt = $pdo->prepare(
            'INSERT INTO users (user_code, full_name, username, email, password_hash, role, status)
             VALUES (?, ?, ?, ?, ?, ?, ?)'
        );
        $stmt->execute([$userCode, $fullName, $username, $email, $hash, $role, $status]);

        $newId = (int) $pdo->lastInsertId();
        $fetch = $pdo->prepare(
            'SELECT id, user_code, full_name, username, email, role, status, last_login_at, created_at, updated_at
             FROM users WHERE id = ?'
        );
        $fetch->execute([$newId]);
        $created = safe_user_row($fetch->fetch());

        log_activity($pdo, $authUser['id'], $authUser['username'], 'Added credentials for user @' . $username, 'users', $userCode);
        json_response(['ok' => true, 'user' => $created], 201);
    }

    if ($method === 'PUT' || $method === 'PATCH') {
        $authUser = require_auth($pdo, ['admin']);
        require_csrf();
        $body = read_json_body();
        $id = (int) ($body['id'] ?? $_GET['id'] ?? 0);
        if ($id <= 0) {
            json_response(['ok' => false, 'error' => 'Valid user id is required.'], 422);
        }

        $existingStmt = $pdo->prepare('SELECT * FROM users WHERE id = ? LIMIT 1');
        $existingStmt->execute([$id]);
        $existing = $existingStmt->fetch();
        if (!$existing) {
            json_response(['ok' => false, 'error' => 'User not found.'], 404);
        }

        $fullName = trim((string) ($body['full_name'] ?? $existing['full_name']));
        $username = trim((string) ($body['username'] ?? $existing['username']));
        $email = strtolower(trim((string) ($body['email'] ?? $existing['email'])));
        $role = trim((string) ($body['role'] ?? $existing['role']));
        $status = trim((string) ($body['status'] ?? $existing['status']));
        $newPassword = (string) ($body['password'] ?? '');

        if ($fullName === '' || str_len($fullName) > 100) {
            json_response(['ok' => false, 'error' => 'Full name is required (max 100 characters).'], 422);
        }
        if (!preg_match('/^[a-zA-Z0-9._-]{3,40}$/', $username)) {
            json_response(['ok' => false, 'error' => 'Username must be 3-40 characters (letters, numbers, ., _, -).'], 422);
        }
        if (!filter_var($email, FILTER_VALIDATE_EMAIL) || str_len($email) > 150) {
            json_response(['ok' => false, 'error' => 'Please enter a valid email address.'], 422);
        }
        if (!in_array($role, ['admin', 'editor'], true)) {
            json_response(['ok' => false, 'error' => 'Role must be admin or editor.'], 422);
        }
        if (!in_array($status, ['Active', 'Disabled'], true)) {
            json_response(['ok' => false, 'error' => 'Status must be Active or Disabled.'], 422);
        }
        if ($newPassword !== '' && strlen($newPassword) < 8) {
            json_response(['ok' => false, 'error' => 'New password must be at least 8 characters long.'], 422);
        }

        $dup = $pdo->prepare('SELECT id FROM users WHERE (LOWER(username) = LOWER(?) OR LOWER(email) = LOWER(?)) AND id != ? LIMIT 1');
        $dup->execute([$username, $email, $id]);
        if ($dup->fetchColumn() !== false) {
            json_response(['ok' => false, 'error' => 'Another user already uses that username or email.'], 409);
        }

        if ($existing['role'] === 'admin' && $existing['status'] === 'Active' && ($role !== 'admin' || $status !== 'Active')) {
            $otherAdmins = $pdo->prepare('SELECT COUNT(*) FROM users WHERE role = ? AND status = ? AND id != ?');
            $otherAdmins->execute(['admin', 'Active', $id]);
            if ((int) $otherAdmins->fetchColumn() === 0) {
                json_response(['ok' => false, 'error' => 'Cannot demote or disable the last active administrator.'], 400);
            }
        }

        if ($newPassword !== '') {
            $hash = password_hash($newPassword, PASSWORD_DEFAULT);
            $stmt = $pdo->prepare(
                'UPDATE users
                 SET full_name = ?, username = ?, email = ?, role = ?, status = ?, password_hash = ?, updated_at = CURRENT_TIMESTAMP
                 WHERE id = ?'
            );
            $stmt->execute([$fullName, $username, $email, $role, $status, $hash, $id]);
            $actionText = 'Updated user & password for @' . $username;
        } else {
            $stmt = $pdo->prepare(
                'UPDATE users
                 SET full_name = ?, username = ?, email = ?, role = ?, status = ?, updated_at = CURRENT_TIMESTAMP
                 WHERE id = ?'
            );
            $stmt->execute([$fullName, $username, $email, $role, $status, $id]);
            $actionText = 'Updated user profile @' . $username;
        }

        $fetch = $pdo->prepare(
            'SELECT id, user_code, full_name, username, email, role, status, last_login_at, created_at, updated_at
             FROM users WHERE id = ?'
        );
        $fetch->execute([$id]);
        $updated = safe_user_row($fetch->fetch());

        log_activity($pdo, $authUser['id'], $authUser['username'], $actionText, 'users', $existing['user_code']);
        json_response(['ok' => true, 'user' => $updated]);
    }

    if ($method === 'DELETE') {
        $authUser = require_auth($pdo, ['admin']);
        require_csrf();
        $body = read_json_body();
        $id = (int) ($_GET['id'] ?? $body['id'] ?? 0);
        if ($id <= 0) {
            json_response(['ok' => false, 'error' => 'Valid user id is required.'], 422);
        }
        if ($id === $authUser['id']) {
            json_response(['ok' => false, 'error' => 'You cannot delete your own signed-in account.'], 400);
        }

        $existingStmt = $pdo->prepare('SELECT * FROM users WHERE id = ? LIMIT 1');
        $existingStmt->execute([$id]);
        $existing = $existingStmt->fetch();
        if (!$existing) {
            json_response(['ok' => false, 'error' => 'User not found.'], 404);
        }

        if ($existing['role'] === 'admin' && $existing['status'] === 'Active') {
            $otherAdmins = $pdo->prepare('SELECT COUNT(*) FROM users WHERE role = ? AND status = ? AND id != ?');
            $otherAdmins->execute(['admin', 'Active', $id]);
            if ((int) $otherAdmins->fetchColumn() === 0) {
                json_response(['ok' => false, 'error' => 'Cannot delete the last active administrator.'], 400);
            }
        }

        $pdo->prepare('DELETE FROM users WHERE id = ?')->execute([$id]);
        log_activity($pdo, $authUser['id'], $authUser['username'], 'Deleted user @' . $existing['username'], 'users', $existing['user_code']);
        json_response(['ok' => true]);
    }

    json_response(['ok' => false, 'error' => 'Method not allowed.'], 405);
} catch (Throwable $e) {
    json_response(['ok' => false, 'error' => 'Users database error: ' . $e->getMessage()], 500);
}
