<?php
declare(strict_types=1);

// Sends an error as JSON and stops the script.
// The return type "never" means this function does not return.
function jsonError(int $status, string $message): never
{
    http_response_code($status);
    echo json_encode(['error' => $message]);
    exit;
}

// Reads the request body and decodes it from JSON into an array.
function readJsonBody(): array
{
    $data = json_decode(file_get_contents('php://input'), true);
    if (!is_array($data)) {
        jsonError(400, 'Request body must be JSON');
    }
    return $data;
}