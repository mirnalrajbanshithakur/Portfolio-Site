<?php
declare(strict_types=1);

define('APP_INIT', true);
require_once __DIR__ . '/db.php';
require_once __DIR__ . '/helpers.php';

try {
    $pdo = db();
    $method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

    if ($method === 'GET') {
        require_auth($pdo);
        $rows = $pdo->query('SELECT * FROM contact_messages ORDER BY id DESC')->fetchAll();
        json_response(['ok' => true, 'messages' => $rows]);
    }

    if ($method === 'PUT' || $method === 'PATCH') {
        $authUser = require_auth($pdo);
        require_csrf();
        $body = read_json_body();
        $id = (int) ($body['id'] ?? $_GET['id'] ?? 0);
        $status = trim((string) ($body['status'] ?? ''));
        if ($id <= 0 || !in_array($status, ['Pending', 'Reviewed', 'Archived'], true)) {
            json_response(['ok' => false, 'error' => 'Valid message id and status are required.'], 422);
        }

        $existing = $pdo->prepare('SELECT record_code FROM contact_messages WHERE id = ? LIMIT 1');
        $existing->execute([$id]);
        $code = $existing->fetchColumn();
        if (!$code) {
            json_response(['ok' => false, 'error' => 'Message not found.'], 404);
        }

        $pdo->prepare('UPDATE contact_messages SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
            ->execute([$status, $id]);

        log_activity($pdo, $authUser['id'], $authUser['username'], 'Marked message as ' . $status, 'contact_messages', (string) $code);
        json_response(['ok' => true]);
    }

    if ($method === 'DELETE') {
        $authUser = require_auth($pdo);
        require_csrf();
        $body = read_json_body();
        $id = (int) ($_GET['id'] ?? $body['id'] ?? 0);
        if ($id <= 0) {
            json_response(['ok' => false, 'error' => 'Valid message id is required.'], 422);
        }

        $existing = $pdo->prepare('SELECT record_code FROM contact_messages WHERE id = ? LIMIT 1');
        $existing->execute([$id]);
        $code = $existing->fetchColumn();
        if (!$code) {
            json_response(['ok' => false, 'error' => 'Message not found.'], 404);
        }

        $pdo->prepare('DELETE FROM contact_messages WHERE id = ?')->execute([$id]);
        log_activity($pdo, $authUser['id'], $authUser['username'], 'Deleted contact message', 'contact_messages', (string) $code);
        json_response(['ok' => true]);
    }

    json_response(['ok' => false, 'error' => 'Method not allowed.'], 405);
} catch (Throwable $e) {
    json_response(['ok' => false, 'error' => 'Messages database error: ' . $e->getMessage()], 500);
}
