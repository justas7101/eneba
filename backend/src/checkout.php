<?php
declare(strict_types=1);

const MAX_CART_LINES = 20; // different offers in one order
const MAX_PER_LINE   = 10; // copies of one offer (same limit as the cart page)

// ---- Simulated payment provider ---------------------------------------------
// Mimics a payment provider's "test mode": no real money moves.
//   4000 0000 0000 0002 -> declined
//   any other card      -> succeeds (4242 4242 4242 4242 is the classic test card)
// The card is checked and then thrown away. We never store card details.
function simulatePayment(string $cardNumber): bool
{
    return $cardNumber !== '4000000000000002';
}

// Checks the card form fields. Returns the card number (digits only).
function validateCard(array $card): string
{
    $number = preg_replace('/[\s-]+/', '', (string)($card['number'] ?? ''));
    if (!preg_match('/^\d{13,19}$/', $number)) {
        jsonError(422, 'Please enter a valid card number');
    }

    // Expiry must look like MM/YY and must not be in the past.
    if (!preg_match('#^(0[1-9]|1[0-2])/(\d{2})$#', (string)($card['expiry'] ?? ''), $m)) {
        jsonError(422, 'Expiry date must look like MM/YY');
    }
    $expires = (2000 + (int)$m[2]) * 100 + (int)$m[1]; // 12/30 -> 203012
    if ($expires < (int)date('Ym')) {                   // date('Ym') -> e.g. 202612
        jsonError(422, 'This card has expired');
    }

    if (!preg_match('/^\d{3,4}$/', (string)($card['cvc'] ?? ''))) {
        jsonError(422, 'Security code must be 3 or 4 digits');
    }

    return $number;
}

// Turns the request's "items" into [offer_id => quantity], sorted by offer id.
function validateItems(mixed $items): array
{
    if (!is_array($items) || !$items) {
        jsonError(422, 'Your cart is empty');
    }

    $wanted = [];
    foreach ($items as $item) {
        $offerId  = (int)($item['offer_id'] ?? 0);
        $quantity = (int)($item['quantity'] ?? 0);
        if ($offerId < 1 || $quantity < 1) {
            jsonError(422, 'Invalid cart item');
        }
        $wanted[$offerId] = ($wanted[$offerId] ?? 0) + $quantity; // merge duplicate lines
    }

    if (count($wanted) > MAX_CART_LINES) {
        jsonError(422, 'Too many different items in one order');
    }
    foreach ($wanted as $quantity) {
        if ($quantity > MAX_PER_LINE) {
            jsonError(422, 'You can buy at most ' . MAX_PER_LINE . ' copies of one offer');
        }
    }

    // Sorted order matters: checkout() locks offers one by one in this order.
    // If two buyers locked the same offers in different orders, each could end up
    // waiting for the other forever (a deadlock). Same order for everyone = no deadlock.
    ksort($wanted);

    return $wanted;
}

// POST /api/checkout
// body: {"items": [{"offer_id": 1, "quantity": 2}], "card": {"number", "expiry", "cvc"}}
function checkout(): array
{
    $user   = requireUser();
    $body   = readJsonBody();
    $wanted = validateItems($body['items'] ?? null);
    $number = validateCard((array)($body['card'] ?? []));

    $pdo = db();
    $pdo->beginTransaction(); // from here until commit(), either everything happens or nothing

    // Undo everything done so far, then answer with an error.
    $fail = function (int $status, string $message) use ($pdo): never {
        $pdo->rollBack();
        jsonError($status, $message);
    };

    try {
        $total  = 0;
        $toSell = []; // one entry per key we will sell: [key id, price in cents]

        foreach ($wanted as $offerId => $quantity) {
            // The price comes from OUR database, never from the browser.
            $stmt = $pdo->prepare(
                'SELECT o.price_cents, p.name
                 FROM offers o JOIN products p ON p.id = o.product_id
                 WHERE o.id = :id'
            );
            $stmt->execute(['id' => $offerId]);
            $offer = $stmt->fetch();
            if (!$offer) {
                $fail(409, 'An item in your cart is no longer available');
            }

            // Pick the oldest unsold keys and LOCK them (FOR UPDATE). Another buyer
            // running this same query now has to wait until we commit or roll back.
            // $quantity is a validated integer, so it is safe to put into the SQL.
            $stmt = $pdo->prepare(
                "SELECT id FROM game_keys
                 WHERE offer_id = :id AND order_id IS NULL
                 ORDER BY id
                 LIMIT $quantity
                 FOR UPDATE"
            );
            $stmt->execute(['id' => $offerId]);
            $keyIds = $stmt->fetchAll(PDO::FETCH_COLUMN);

            if (count($keyIds) < $quantity) {
                $fail(409, 'Not enough keys left for "' . $offer['name'] . '"');
            }

            foreach ($keyIds as $keyId) {
                $toSell[] = [(int)$keyId, (int)$offer['price_cents']];
            }
            $total += (int)$offer['price_cents'] * $quantity;
        }

        // "Charge" the card. Stock is already locked, so a declined card simply
        // rolls back and the keys become available again.
        if (!simulatePayment($number)) {
            $fail(402, 'Your card was declined');
        }

        // Create the order and attach the locked keys to it.
        $stmt = $pdo->prepare('INSERT INTO orders (user_id, total_cents) VALUES (:user, :total)');
        $stmt->execute(['user' => $user['id'], 'total' => $total]);
        $orderId = (int)$pdo->lastInsertId();

        $mark = $pdo->prepare(
            'UPDATE game_keys SET order_id = :order, price_cents = :price WHERE id = :key'
        );
        foreach ($toSell as [$keyId, $price]) {
            $mark->execute(['order' => $orderId, 'price' => $price, 'key' => $keyId]);
        }

        $pdo->commit(); // everything becomes permanent at once
    } catch (Throwable $e) {
        // Unexpected failure (e.g. database error): undo, then let index.php answer 500.
        if ($pdo->inTransaction()) {
            $pdo->rollBack();
        }
        throw $e;
    }

    http_response_code(201);
    return ['order_id' => $orderId];
}

// GET /api/orders/{id}: one order with its keys. Only the buyer can see it.
// Returns null if the order doesn't exist OR belongs to someone else.
function getOrder(int $orderId): ?array
{
    $user = requireUser();

    $stmt = db()->prepare(
        'SELECT id, total_cents, created_at FROM orders WHERE id = :id AND user_id = :user'
    );
    $stmt->execute(['id' => $orderId, 'user' => $user['id']]);
    $order = $stmt->fetch();
    if (!$order) {
        return null;
    }

    $stmt = db()->prepare(
        'SELECT k.key_value, k.price_cents,
                p.id   AS product_id,
                p.name AS product_name,
                pl.name AS platform,
                r.name  AS region,
                s.name  AS seller_name
         FROM game_keys k
         JOIN offers    o  ON o.id  = k.offer_id
         JOIN products  p  ON p.id  = o.product_id
         JOIN platforms pl ON pl.id = o.platform_id
         JOIN regions   r  ON r.id  = o.region_id
         JOIN sellers   s  ON s.id  = o.seller_id
         WHERE k.order_id = :id
         ORDER BY p.name, k.id'
    );
    $stmt->execute(['id' => $orderId]);
    $order['items'] = $stmt->fetchAll();

    return $order;
}

// GET /api/orders: the signed-in user's past orders, newest first.
function listOrders(): array
{
    $user = requireUser();

    // One row per order. COUNT(k.id) = number of keys bought; GROUP_CONCAT joins
    // the distinct game names, e.g. "Elden Ring||Hades" ("||" can't appear in a name).
    $stmt = db()->prepare(
        "SELECT o.id, o.total_cents, o.created_at,
                COUNT(k.id) AS item_count,
                GROUP_CONCAT(DISTINCT p.name ORDER BY p.name SEPARATOR '||') AS products
         FROM orders o
         JOIN game_keys k ON k.order_id = o.id
         JOIN offers    f ON f.id = k.offer_id
         JOIN products  p ON p.id = f.product_id
         WHERE o.user_id = :user
         GROUP BY o.id
         ORDER BY o.id DESC
         LIMIT 50"
    );
    $stmt->execute(['user' => $user['id']]);
    $orders = $stmt->fetchAll();

    // Turn "Elden Ring||Hades" into ["Elden Ring", "Hades"].
    foreach ($orders as &$order) {
        $order['products'] = explode('||', $order['products']);
    }
    unset($order); // good habit after a foreach by reference

    return ['items' => $orders];
}