<?php
declare(strict_types=1);

// Returns one shared PDO connection (created on first use).
function db(): PDO
{
    static $pdo = null; // "static" keeps the value between calls

    if ($pdo === null) {
        $config = require __DIR__ . '/../config.php';

        $dsn = "mysql:host={$config['db_host']};port={$config['db_port']};"
             . "dbname={$config['db_name']};charset=utf8mb4";

        $pdo = new PDO($dsn, $config['db_user'], $config['db_pass'], [
            PDO::ATTR_ERRMODE            => PDO::ERRMODE_EXCEPTION,   // errors throw exceptions
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,         // rows come back as arrays
            PDO::ATTR_EMULATE_PREPARES   => false,                    // real prepared statements (safer)
        ]);
    }

    return $pdo;
}