<?php
declare(strict_types=1);

define('APP_INIT', true);
require_once __DIR__ . '/db.php';
require_once __DIR__ . '/helpers.php';

try {
    $pdo = db();
    if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'GET') {
        json_response(['ok' => false, 'error' => 'Method not allowed.'], 405);
    }

    require_auth($pdo);
    $limit = max(1, min(50, (int) ($_GET['limit'] ?? 20)));
    $stmt = $pdo->prepare('SELECT * FROM activity_logs ORDER BY id DESC LIMIT ?');
    $stmt->bindValue(1, $limit, PDO::PARAM_INT);
    $stmt->execute();

    json_response(['ok' => true, 'activity' => $stmt->fetchAll()]);
} catch (Throwable $e) {
    json_response(['ok' => false, 'error' => 'Activity log error: ' . $e->getMessage()], 500);
}
