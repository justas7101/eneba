<?php
declare(strict_types=1);

const HOME_BLOCK_SIZE = 4; // products shown per block

// "This offer has at least one unsold key" (same rule as the catalog).
// Written once here; used by both product blocks below.
const OFFER_IN_STOCK = 'EXISTS (SELECT 1 FROM game_keys k WHERE k.offer_id = o.id AND k.order_id IS NULL)';

// GET /api/home/banners: the active banners, in the order set in the database.
function getBanners(): array
{
    $stmt = db()->query(
        'SELECT id, title, subtitle, link_url
         FROM banners
         WHERE is_active = 1
         ORDER BY sort_order, id'
    );
    return ['items' => $stmt->fetchAll()];
}

// GET /api/home/best-sellers: most sold products first.
function getBestSellers(): array
{
    // "sold" counts the keys of this product that already belong to an order.
    // Products nobody has bought yet still appear, after the ones that sold.
    $stmt = db()->query(
        'SELECT p.id, p.name, p.image_url,
                MIN(o.price_cents) AS price_cents,
                (SELECT COUNT(*)
                   FROM game_keys sk
                   JOIN offers so ON so.id = sk.offer_id
                  WHERE so.product_id = p.id AND sk.order_id IS NOT NULL) AS sold
         FROM products p
         JOIN offers o ON o.product_id = p.id
         WHERE ' . OFFER_IN_STOCK . '
         GROUP BY p.id
         ORDER BY sold DESC, p.name
         LIMIT ' . HOME_BLOCK_SIZE
    );
    return ['items' => $stmt->fetchAll()];
}

// GET /api/home/deals: biggest discount first, compared with the list price.
function getDeals(): array
{
    // discount % = (list price - cheapest in-stock offer) / list price.
    // CAST makes MySQL return a number instead of text.
    $stmt = db()->query(
        'SELECT p.id, p.name, p.image_url, p.list_price_cents,
                MIN(o.price_cents) AS price_cents,
                CAST(ROUND(100 * (p.list_price_cents - MIN(o.price_cents)) / p.list_price_cents) AS UNSIGNED)
                    AS discount_percent
         FROM products p
         JOIN offers o ON o.product_id = p.id
         WHERE p.list_price_cents IS NOT NULL AND ' . OFFER_IN_STOCK . '
         GROUP BY p.id
         HAVING discount_percent > 0
         ORDER BY discount_percent DESC, p.name
         LIMIT ' . HOME_BLOCK_SIZE
    );
    return ['items' => $stmt->fetchAll()];
}