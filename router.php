<?php
declare(strict_types=1);

// Development router for PHP's built-in server:
//   php -S localhost:8000 router.php
// Protects internal database files and delegates static/PHP files properly.

$uriPath = parse_url($_SERVER['REQUEST_URI'] ?? '/', PHP_URL_PATH) ?: '/';

if (preg_match('#^/(database|tools)(/|$)#i', $uriPath)) {
    http_response_code(403);
    exit('Forbidden');
}

$fullPath = __DIR__ . $uriPath;
if ($uriPath !== '/' && is_file($fullPath)) {
    return false;
}

if ($uriPath === '/') {
    readfile(__DIR__ . '/index.html');
    return true;
}

http_response_code(404);
echo 'Not Found';
