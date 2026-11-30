<?php
declare(strict_types=1);

define('APP_INIT', true);
require_once __DIR__ . '/db.php';
require_once __DIR__ . '/helpers.php';

try {
    $pdo = db();
    $method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

    if ($method !== 'POST') {
        json_response(['ok' => false, 'error' => 'Method not allowed.'], 405);
    }

    $body = read_json_body();
    $name = trim((string) ($body['name'] ?? ''));
    $email = trim((string) ($body['email'] ?? ''));
    $message = trim((string) ($body['message'] ?? ''));

    if ($name === '' || str_len($name) > 100) {
        json_response(['ok' => false, 'error' => 'Please enter your name (max 100 characters).'], 422);
    }
    if (!filter_var($email, FILTER_VALIDATE_EMAIL) || str_len($email) > 150) {
        json_response(['ok' => false, 'error' => 'Please enter a valid email address.'], 422);
    }
    if ($message === '' || str_len($message) > 3000) {
        json_response(['ok' => false, 'error' => 'Please enter a message (max 3000 characters).'], 422);
    }

    $recordCode = next_record_code($pdo, 'contact_messages', 'record_code', 'MSG', 1);
    $stmt = $pdo->prepare(
        'INSERT INTO contact_messages (record_code, sender_name, sender_email, message, status)
         VALUES (?, ?, ?, ?, ?)'
    );
    $stmt->execute([$recordCode, $name, strtolower($email), $message, 'Pending']);

    log_activity($pdo, null, $name, 'Submitted contact enquiry', 'contact_messages', $recordCode);
    json_response(['ok' => true, 'record_code' => $recordCode], 201);
} catch (Throwable $e) {
    json_response(['ok' => false, 'error' => 'Could not save message: ' . $e->getMessage()], 500);
}
