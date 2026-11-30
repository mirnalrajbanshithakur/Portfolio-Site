<?php
declare(strict_types=1);

define('APP_INIT', true);
require_once __DIR__ . '/db.php';
require_once __DIR__ . '/helpers.php';

function validate_project_payload(array $body): array
{
    $title = trim((string) ($body['title'] ?? ''));
    $category = strtolower(trim((string) ($body['category'] ?? 'detection')));
    $typeLabel = trim((string) ($body['type_label'] ?? $body['type'] ?? ''));
    $description = trim((string) ($body['description'] ?? ''));
    $tags = normalize_tags($body['tags'] ?? []);
    $projectUrl = trim((string) ($body['project_url'] ?? ''));
    $status = trim((string) ($body['status'] ?? 'Active'));

    if ($title === '' || str_len($title) > 120) {
        json_response(['ok' => false, 'error' => 'Project title is required (max 120 characters).'], 422);
    }
    if (!preg_match('/^[a-z0-9_-]{2,40}$/', $category)) {
        json_response(['ok' => false, 'error' => 'Category must be 2-40 lowercase letters, numbers, - or _.'], 422);
    }
    if ($typeLabel === '') {
        $typeLabel = ucfirst($category) . ' · Project';
    }
    if (str_len($typeLabel) > 80) {
        json_response(['ok' => false, 'error' => 'Type label must be 80 characters or fewer.'], 422);
    }
    if ($description === '') {
        json_response(['ok' => false, 'error' => 'Project description is required.'], 422);
    }
    if ($projectUrl !== '') {
        $validScheme = preg_match('#^(https?://|/)#i', $projectUrl) === 1
            || preg_match('#^[a-z0-9][a-z0-9._%/-]*$#i', $projectUrl) === 1;
        if (!$validScheme || str_len($projectUrl) > 255) {
            json_response(['ok' => false, 'error' => 'Project URL must be an http:// or https:// URL, or a site-relative path.'], 422);
        }
    } else {
        $projectUrl = null;
    }
    if (!in_array($status, ['Active', 'Draft', 'Archived'], true)) {
        json_response(['ok' => false, 'error' => 'Status must be Active, Draft, or Archived.'], 422);
    }

    return [
        'category' => $category,
        'type_label' => $typeLabel,
        'title' => $title,
        'description' => $description,
        'tags' => json_encode($tags, JSON_UNESCAPED_UNICODE),
        'project_url' => $projectUrl,
        'status' => $status,
    ];
}

try {
    $pdo = db();
    $method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

    if ($method === 'GET') {
        $scope = $_GET['scope'] ?? 'public';
        if ($scope === 'admin') {
            require_auth($pdo);
            $stmt = $pdo->query('SELECT * FROM project_records ORDER BY id DESC');
        } else {
            $stmt = $pdo->prepare('SELECT * FROM project_records WHERE status = ? ORDER BY id DESC');
            $stmt->execute(['Active']);
        }

        $rows = $stmt->fetchAll();
        $projects = array_map('decode_project_row', $rows);
        json_response([
            'ok' => true,
            'dbDriver' => DB_DRIVER,
            'total' => count($projects),
            'projects' => $projects,
        ]);
    }

    if ($method === 'POST') {
        $authUser = require_auth($pdo);
        require_csrf();
        $data = validate_project_payload(read_json_body());
        $recordCode = next_record_code($pdo, 'project_records', 'record_code', 'PRJ', 1001);

        $stmt = $pdo->prepare(
            'INSERT INTO project_records (record_code, category, type_label, title, description, tags, project_url, status, created_by)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)'
        );
        $stmt->execute([
            $recordCode,
            $data['category'],
            $data['type_label'],
            $data['title'],
            $data['description'],
            $data['tags'],
            $data['project_url'],
            $data['status'],
            $authUser['id'],
        ]);

        $newId = (int) $pdo->lastInsertId();
        $fetch = $pdo->prepare('SELECT * FROM project_records WHERE id = ?');
        $fetch->execute([$newId]);
        $project = decode_project_row($fetch->fetch());

        log_activity($pdo, $authUser['id'], $authUser['username'], 'Added project "' . $data['title'] . '"', 'project_records', $recordCode);
        json_response(['ok' => true, 'project' => $project], 201);
    }

    if ($method === 'PUT' || $method === 'PATCH') {
        $authUser = require_auth($pdo);
        require_csrf();
        $body = read_json_body();
        $id = (int) ($body['id'] ?? $_GET['id'] ?? 0);
        if ($id <= 0) {
            json_response(['ok' => false, 'error' => 'Valid project id is required.'], 422);
        }

        $existingStmt = $pdo->prepare('SELECT * FROM project_records WHERE id = ? LIMIT 1');
        $existingStmt->execute([$id]);
        $existing = $existingStmt->fetch();
        if (!$existing) {
            json_response(['ok' => false, 'error' => 'Project not found.'], 404);
        }

        $data = validate_project_payload($body);
        $stmt = $pdo->prepare(
            'UPDATE project_records
             SET category = ?, type_label = ?, title = ?, description = ?, tags = ?, project_url = ?, status = ?, updated_at = CURRENT_TIMESTAMP
             WHERE id = ?'
        );
        $stmt->execute([
            $data['category'],
            $data['type_label'],
            $data['title'],
            $data['description'],
            $data['tags'],
            $data['project_url'],
            $data['status'],
            $id,
        ]);

        $fetch = $pdo->prepare('SELECT * FROM project_records WHERE id = ?');
        $fetch->execute([$id]);
        $project = decode_project_row($fetch->fetch());

        log_activity($pdo, $authUser['id'], $authUser['username'], 'Updated project "' . $data['title'] . '"', 'project_records', $existing['record_code']);
        json_response(['ok' => true, 'project' => $project]);
    }

    if ($method === 'DELETE') {
        $authUser = require_auth($pdo);
        require_csrf();
        $body = read_json_body();
        $id = (int) ($_GET['id'] ?? $body['id'] ?? 0);
        if ($id <= 0) {
            json_response(['ok' => false, 'error' => 'Valid project id is required.'], 422);
        }

        $existingStmt = $pdo->prepare('SELECT * FROM project_records WHERE id = ? LIMIT 1');
        $existingStmt->execute([$id]);
        $existing = $existingStmt->fetch();
        if (!$existing) {
            json_response(['ok' => false, 'error' => 'Project not found.'], 404);
        }

        $pdo->prepare('DELETE FROM project_records WHERE id = ?')->execute([$id]);
        log_activity($pdo, $authUser['id'], $authUser['username'], 'Deleted project "' . $existing['title'] . '"', 'project_records', $existing['record_code']);
        json_response(['ok' => true]);
    }

    json_response(['ok' => false, 'error' => 'Method not allowed.'], 405);
} catch (Throwable $e) {
    json_response(['ok' => false, 'error' => 'Projects database error: ' . $e->getMessage()], 500);
}
