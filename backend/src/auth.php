<?php
declare(strict_types=1);

const TOKEN_DAYS = 7; // how long a login stays valid

// Creates a login token for a user. Returns the token itself (sent to the
// browser once); only its hash is stored in the database.
function createToken(int $userId): string
{
    $token = bin2hex(random_bytes(32)); // 32 random bytes = 64 hex characters

    $stmt = db()->prepare(
        'INSERT INTO auth_tokens (user_id, token_hash, expires_at)
         VALUES (:user_id, :hash, DATE_ADD(NOW(), INTERVAL ' . TOKEN_DAYS . ' DAY))'
    );
    $stmt->execute(['user_id' => $userId, 'hash' => hash('sha256', $token)]);

    return $token;
}

// POST /api/register  body: {"email": "...", "password": "..."}
function register(): array
{
    $body     = readJsonBody();
    $email    = mb_strtolower(trim((string)($body['email'] ?? '')));
    $password = (string)($body['password'] ?? '');

    if (!filter_var($email, FILTER_VALIDATE_EMAIL) || mb_strlen($email) > 255) {
        jsonError(422, 'Please enter a valid email address');
    }
    if (mb_strlen($password) < 8) {
        jsonError(422, 'Password must be at least 8 characters');
    }
    if (strlen($password) > 72) { // bcrypt ignores everything after 72 bytes
        jsonError(422, 'Password must be at most 72 characters');
    }

    try {
        $stmt = db()->prepare('INSERT INTO users (email, password_hash) VALUES (:email, :hash)');
        $stmt->execute([
            'email' => $email,
            'hash'  => password_hash($password, PASSWORD_DEFAULT), // bcrypt, salt included
        ]);
    } catch (PDOException $e) {
        // MySQL error 1062 = "duplicate entry": the email column is UNIQUE.
        if ((int)($e->errorInfo[1] ?? 0) === 1062) {
            jsonError(409, 'An account with this email already exists');
        }
        throw $e; // some other database problem: let the catch-all in index.php handle it
    }

    $userId = (int)db()->lastInsertId();

    // Sign the new user in straight away.
    http_response_code(201); // 201 = Created
    return ['token' => createToken($userId), 'user' => ['id' => $userId, 'email' => $email]];
}

// POST /api/login  body: {"email": "...", "password": "..."}
function login(): array
{
    $body     = readJsonBody();
    $email    = mb_strtolower(trim((string)($body['email'] ?? '')));
    $password = (string)($body['password'] ?? '');

    $stmt = db()->prepare('SELECT id, email, password_hash FROM users WHERE email = :email');
    $stmt->execute(['email' => $email]);
    $user = $stmt->fetch(); // false if no such email

    // Same message for "no such email" and "wrong password" on purpose.
    if (!$user || !password_verify($password, $user['password_hash'])) {
        jsonError(401, 'Invalid email or password');
    }

    return [
        'token' => createToken((int)$user['id']),
        'user'  => ['id' => (int)$user['id'], 'email' => $user['email']],
    ];
}

// Reads the token from the header "Authorization: Bearer <token>".
// Returns null if the header is missing or has a different shape.
function bearerToken(): ?string
{
    $header = $_SERVER['HTTP_AUTHORIZATION'] ?? '';
    if (preg_match('/^Bearer (\S+)$/', $header, $matches)) {
        return $matches[1];
    }
    return null;
}

// Returns the signed-in user ['id' => ..., 'email' => ...], or null if not signed in.
function currentUser(): ?array
{
    $token = bearerToken();
    if ($token === null) {
        return null;
    }

    // Hash the token we received and look for it. Expired tokens don't count.
    $stmt = db()->prepare(
        'SELECT u.id, u.email
         FROM auth_tokens t
         JOIN users u ON u.id = t.user_id
         WHERE t.token_hash = :hash AND t.expires_at > NOW()'
    );
    $stmt->execute(['hash' => hash('sha256', $token)]);
    $user = $stmt->fetch();

    return $user ? ['id' => (int)$user['id'], 'email' => $user['email']] : null;
}

// For endpoints that need a signed-in user (checkout, order history).
// Returns the user, or answers 401 and stops the script.
function requireUser(): array
{
    $user = currentUser();
    if ($user === null) {
        jsonError(401, 'Please sign in');
    }
    return $user;
}

// POST /api/logout: deletes the token that was used for this request.
function logout(): void
{
    $token = bearerToken();
    if ($token !== null) {
        $stmt = db()->prepare('DELETE FROM auth_tokens WHERE token_hash = :hash');
        $stmt->execute(['hash' => hash('sha256', $token)]);
    }
}