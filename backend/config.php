<?php
// Central place for settings. Values come from environment variables
// (used in production), with local defaults for development.
return [
    'db_host' => getenv('DB_HOST') ?: '127.0.0.1',
    'db_port' => getenv('DB_PORT') ?: '3306',
    'db_name' => getenv('DB_NAME') ?: 'eneba',
    'db_user' => getenv('DB_USER') ?: 'eneba',
    'db_pass' => getenv('DB_PASS') ?: 'eneba',
];