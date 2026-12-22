<?php
declare(strict_types=1);

// GET /api/products
// Optional query params: search, platform, region, min_price, max_price (cents),
//                        sort, page, per_page
function listProducts(): array
{
    // 1) Build the WHERE conditions from whichever filters were sent.
    //    Values are never pasted into the SQL: we use :placeholders and pass
    //    them separately, which prevents SQL injection.
    // Only offers that still have at least one unsold key count. Without this,
    // a sold-out game would stay in the catalog with a price nobody can buy at.
    $where  = ['EXISTS (SELECT 1 FROM game_keys k WHERE k.offer_id = o.id AND k.order_id IS NULL)'];
    $params = [];

    $searchIds = []; // ids of products matching the search, best match first
    if (!empty($_GET['search'])) {
        $searchIds = findProductIds($_GET['search']);
        // "IN ()" with nothing inside is invalid SQL, so use 0 when nothing matched
        // (no product has id 0, so the result is correctly empty).
        $where[] = 'p.id IN (' . ($searchIds ? implode(',', $searchIds) : '0') . ')';
    }
    if (!empty($_GET['platform'])) {
        $where[] = 'o.platform_id = :platform';
        $params['platform'] = (int)$_GET['platform'];
    }
    if (!empty($_GET['region'])) {
        $where[] = 'o.region_id = :region';
        $params['region'] = (int)$_GET['region'];
    }
    if (isset($_GET['min_price']) && $_GET['min_price'] !== '') {
        $where[] = 'o.price_cents >= :min_price';
        $params['min_price'] = (int)$_GET['min_price'];
    }
    if (isset($_GET['max_price']) && $_GET['max_price'] !== '') {
        $where[] = 'o.price_cents <= :max_price';
        $params['max_price'] = (int)$_GET['max_price'];
    }

    // Join the conditions with AND, or use no WHERE at all if there are none.
    $whereSql = $where ? 'WHERE ' . implode(' AND ', $where) : '';

    // 2) Sorting. ORDER BY can't use placeholders, so we only allow values
    //    from this fixed list. Anything else falls back to sorting by name.
    $sorts = [
        'price_asc'  => 'price_cents ASC',
        'price_desc' => 'price_cents DESC',
        'name'       => 'p.name ASC',
        'newest'     => 'p.release_year DESC',
    ];
    // Default order: best search match first when searching, otherwise by name.
    $defaultOrder = $searchIds
        ? 'FIELD(p.id, ' . implode(',', $searchIds) . ')'
        : $sorts['name'];
    $orderBy = $sorts[$_GET['sort'] ?? ''] ?? $defaultOrder;

    // 3) Pagination. (int) casts make these safe to put directly into the SQL.
    $page    = max(1, (int)($_GET['page'] ?? 1));
    $perPage = min(50, max(1, (int)($_GET['per_page'] ?? 12)));
    $offset  = ($page - 1) * $perPage;

    // 4) How many products match in total (the frontend needs this for page buttons).
    $countStmt = db()->prepare(
        "SELECT COUNT(DISTINCT p.id)
         FROM products p
         JOIN offers o ON o.product_id = p.id
         $whereSql"
    );
    $countStmt->execute($params);
    $total = (int)$countStmt->fetchColumn();

    // 5) The page of products. GROUP BY p.id gives one row per product;
    //    MIN() picks its cheapest matching offer, COUNT() counts matching offers.
    //    "p.id" at the end keeps the order stable when two rows tie.
    $stmt = db()->prepare(
        "SELECT p.id, p.name, p.image_url, p.release_year,
                MIN(o.price_cents) AS price_cents,
                COUNT(o.id)        AS offer_count
         FROM products p
         JOIN offers o ON o.product_id = p.id
         $whereSql
         GROUP BY p.id
         ORDER BY $orderBy, p.id
         LIMIT $perPage OFFSET $offset"
    );
    $stmt->execute($params);

    return [
        'items'    => $stmt->fetchAll(),
        'total'    => $total,
        'page'     => $page,
        'per_page' => $perPage,
    ];
}

// GET /api/filters: the options for the filter dropdowns.
function getFilters(): array
{
    return [
        'platforms' => db()->query('SELECT id, name FROM platforms ORDER BY name')->fetchAll(),
        'regions'   => db()->query('SELECT id, name FROM regions ORDER BY name')->fetchAll(),
    ];
}

// GET /api/products/{id}: one product with all its available offers.
// Returns null if the product doesn't exist.
function getProduct(int $id): ?array
{
    $stmt = db()->prepare(
        'SELECT id, name, description, image_url, release_year, list_price_cents
         FROM products WHERE id = :id'
    );
    $stmt->execute(['id' => $id]);
    $product = $stmt->fetch(); // false when no row was found

    if (!$product) {
        return null;
    }

    // One row per offer. The LEFT JOIN to game_keys only matches UNSOLD keys,
    // so COUNT(k.id) is the offer's stock. HAVING hides sold-out offers.
    $stmt = db()->prepare(
        'SELECT o.id, o.price_cents,
                s.name   AS seller_name,
                s.rating AS seller_rating,
                pl.name  AS platform,
                r.name   AS region,
                COUNT(k.id) AS stock
         FROM offers o
         JOIN sellers   s  ON s.id  = o.seller_id
         JOIN platforms pl ON pl.id = o.platform_id
         JOIN regions   r  ON r.id  = o.region_id
         LEFT JOIN game_keys k ON k.offer_id = o.id AND k.order_id IS NULL
         WHERE o.product_id = :id
         GROUP BY o.id, o.price_cents, s.name, s.rating, pl.name, r.name
         HAVING stock > 0
         ORDER BY o.price_cents, o.id'
    );
    $stmt->execute(['id' => $id]);

    $product['offers'] = $stmt->fetchAll();

    return $product;
}

// GET /api/offers?ids=1,2,3: current price and stock of specific offers.
// The cart page uses it, so prices always come from the database.
function getOffersByIds(): array
{
    // "1,2,abc" -> [1, 2]. (int) turns junk like "abc" into 0, which we drop.
    $ids = array_filter(
        array_map('intval', explode(',', (string)($_GET['ids'] ?? ''))),
        fn($id) => $id > 0
    );
    $ids = array_slice(array_values(array_unique($ids)), 0, 50); // at most 50 offers

    if (!$ids) {
        return ['items' => []];
    }

    // One "?" per id, e.g. "?,?,?". The ids are passed separately to execute(),
    // so they can't be used for SQL injection.
    $placeholders = implode(',', array_fill(0, count($ids), '?'));

    // Same stock logic as the product page: unsold keys of the offer.
    // Offers that don't exist are simply missing from the result.
    $stmt = db()->prepare(
        "SELECT o.id, o.product_id, o.price_cents,
                p.name  AS product_name,
                s.name  AS seller_name,
                pl.name AS platform,
                r.name  AS region,
                COUNT(k.id) AS stock
         FROM offers o
         JOIN products  p  ON p.id  = o.product_id
         JOIN sellers   s  ON s.id  = o.seller_id
         JOIN platforms pl ON pl.id = o.platform_id
         JOIN regions   r  ON r.id  = o.region_id
         LEFT JOIN game_keys k ON k.offer_id = o.id AND k.order_id IS NULL
         WHERE o.id IN ($placeholders)
         GROUP BY o.id, o.product_id, o.price_cents, p.name, s.name, pl.name, r.name"
    );
    $stmt->execute($ids);

    return ['items' => $stmt->fetchAll()];
}