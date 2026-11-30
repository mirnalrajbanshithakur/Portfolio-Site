<?php
declare(strict_types=1);

if (!defined('APP_INIT')) {
    http_response_code(403);
    exit('Forbidden');
}

/*
 * Database configuration.
 * Default is 'sqlite' so the site works immediately with zero database server setup.
 * To use MySQL / MariaDB (e.g., XAMPP / cPanel), import database/schema.sql and set:
 *   DB_DRIVER => 'mysql' (or override in api/config.local.php).
 */
$localConfig = __DIR__ . '/config.local.php';
if (is_file($localConfig)) {
    require_once $localConfig;
}

if (!defined('DB_DRIVER')) {
    define('DB_DRIVER', getenv('PORTFOLIO_DB_DRIVER') ?: 'sqlite'); // 'sqlite' or 'mysql'
}

if (!defined('DB_SQLITE_PATH')) {
    define('DB_SQLITE_PATH', __DIR__ . '/../database/portfolio.sqlite');
}

if (!defined('DB_HOST')) {
    define('DB_HOST', getenv('PORTFOLIO_DB_HOST') ?: '127.0.0.1');
}
if (!defined('DB_PORT')) {
    define('DB_PORT', getenv('PORTFOLIO_DB_PORT') ?: '3306');
}
if (!defined('DB_NAME')) {
    define('DB_NAME', getenv('PORTFOLIO_DB_NAME') ?: 'mirnal_portfolio');
}
if (!defined('DB_USER')) {
    define('DB_USER', getenv('PORTFOLIO_DB_USER') ?: 'root');
}
if (!defined('DB_PASS')) {
    define('DB_PASS', getenv('PORTFOLIO_DB_PASS') ?: '');
}
if (!defined('DB_CHARSET')) {
    define('DB_CHARSET', 'utf8mb4');
}
