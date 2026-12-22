<?php
declare(strict_types=1);

require __DIR__ . '/../src/Database.php';
require __DIR__ . '/../src/products.php';
require __DIR__ . '/../src/search.php';
require __DIR__ . '/../src/http.php';
require __DIR__ . '/../src/auth.php';
require __DIR__ . '/../src/checkout.php';
require __DIR__ . '/../src/home.php';

// Every response from this API is JSON.
header('Content-Type: application/json');

// CORS: tells browsers which website may call this API. Locally that is the React dev
// server; in production it is the deployed frontend (set through CORS_ORIGIN).
$config = require __DIR__ . '/../config.php';
header('Access-Control-Allow-Origin: ' . $config['cors_origin']);
header('Access-Control-Allow-Headers: Content-Type, Authorization');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE, OPTIONS');

// Browsers send an OPTIONS "preflight" request first; just answer OK.
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

// Which URL was requested, e.g. "/api/health" (query string removed).
$path = parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH);
$method = $_SERVER['REQUEST_METHOD']; // GET, POST, ...

try {
    // Simple router: one branch per endpoint.
    if ($path === '/api/health') {
        db()->query('SELECT 1'); // throws if MySQL is unreachable
        echo json_encode(['status' => 'ok', 'database' => 'connected']);
    } elseif ($path === '/api/products') {
        echo json_encode(listProducts());
    } elseif (preg_match('#^/api/products/(\d+)$#', $path, $matches)) {
        // The (\d+) part of the URL is the product id, captured into $matches[1].
        $product = getProduct((int)$matches[1]);
        if ($product === null) {
            http_response_code(404);
            echo json_encode(['error' => 'Product not found']);
        } else {
            echo json_encode($product);
        }
    } elseif ($path === '/api/filters') {
        echo json_encode(getFilters());
    } elseif ($path === '/api/offers') {
        echo json_encode(getOffersByIds());
    } elseif ($path === '/api/search') {
        echo json_encode(searchProducts());
    } elseif ($method === 'POST' && $path === '/api/register') {
        echo json_encode(register());
    } elseif ($method === 'POST' && $path === '/api/login') {
        echo json_encode(login());
    } elseif ($method === 'POST' && $path === '/api/logout') {
        logout();
        echo json_encode(['ok' => true]);
    } elseif ($path === '/api/me') {
        echo json_encode(['user' => requireUser()]);
    } elseif ($method === 'POST' && $path === '/api/checkout') {
        echo json_encode(checkout());
    } elseif ($path === '/api/orders') {
        echo json_encode(listOrders());
    } elseif (preg_match('#^/api/orders/(\d+)$#', $path, $matches)) {
        $order = getOrder((int)$matches[1]);
        if ($order === null) {
            http_response_code(404);
            echo json_encode(['error' => 'Order not found']);
        } else {
            echo json_encode($order);
        }
    } elseif ($path === '/api/home/banners') {
        echo json_encode(getBanners());
    } elseif ($path === '/api/home/best-sellers') {
        echo json_encode(getBestSellers());
    } elseif ($path === '/api/home/deals') {
        echo json_encode(getDeals());
    } else {
        http_response_code(404);
        echo json_encode(['error' => 'Not found']);
    }
} catch (Throwable $e) {
    // Catch-all so errors still come back as JSON, not an HTML page.
    http_response_code(500);
    echo json_encode(['error' => 'Server error', 'details' => $e->getMessage()]);
}