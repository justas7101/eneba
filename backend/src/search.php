<?php
declare(strict_types=1);

// Splits text into lowercase words: "Elden Ring!" -> ["elden", "ring"]
function splitWords(string $text): array
{
    $text = mb_strtolower($text);
    // Split on anything that is not a letter or digit.
    return preg_split('/[^\p{L}\p{N}]+/u', $text, -1, PREG_SPLIT_NO_EMPTY);
}

// How many typos we forgive for a search word of this length.
// Short words get less tolerance, otherwise they would match too much.
function allowedTypos(int $length): int
{
    if ($length <= 3) return 0;
    if ($length === 4) return 1;
    return 2;
}

// Compares ONE search word with ONE word from a product name.
// Returns the number of typos (0 = exact or partial match), or null = no match.
function wordDistance(string $searchWord, string $nameWord): ?int
{
    // Partial match: "witch" is inside "witcher".
    if (str_contains($nameWord, $searchWord)) {
        return 0;
    }

    // Typo match: compare the search word with the START of the name word,
    // cut to the same length, so a half-typed word with a typo still works.
    // (levenshtein works on bytes, which is fine for English game names.)
    $start    = mb_substr($nameWord, 0, mb_strlen($searchWord));
    $distance = levenshtein($searchWord, $start);

    return $distance <= allowedTypos(mb_strlen($searchWord)) ? $distance : null;
}

// Score for one product name. Lower is better, null = not a match.
// EVERY search word must match some word of the name.
function scoreName(array $searchWords, string $name): ?int
{
    $nameWords = splitWords($name);
    $total = 0;

    foreach ($searchWords as $searchWord) {
        $best = null; // best (smallest) distance to any word in the name
        foreach ($nameWords as $nameWord) {
            $d = wordDistance($searchWord, $nameWord);
            if ($d !== null && ($best === null || $d < $best)) {
                $best = $d;
            }
        }
        if ($best === null) {
            return null; // this search word matched nothing -> product is out
        }
        $total += $best;
    }

    return $total;
}

// Returns the ids of matching products, best match first.
function findProductIds(string $query): array
{
    $searchWords = splitWords($query);
    if (!$searchWords) {
        return [];
    }

    $scored = [];
    foreach (db()->query('SELECT id, name FROM products')->fetchAll() as $row) {
        $score = scoreName($searchWords, $row['name']);
        if ($score !== null) {
            $scored[] = ['id' => (int)$row['id'], 'name' => $row['name'], 'score' => $score];
        }
    }

    // Sort by score, then by name when scores tie.
    usort($scored, fn($a, $b) => [$a['score'], $a['name']] <=> [$b['score'], $b['name']]);

    return array_column($scored, 'id');
}

// GET /api/search?q=...  (for the header search box: top 8 matches)
function searchProducts(): array
{
    $ids = array_slice(findProductIds($_GET['q'] ?? ''), 0, 8);
    if (!$ids) {
        return ['items' => []];
    }

    $idList = implode(',', $ids); // safe to paste into SQL: they are all ints

    // FIELD() orders the rows in the same order as our id list (best match first).
    $stmt = db()->query(
        "SELECT p.id, p.name, p.image_url, MIN(o.price_cents) AS price_cents
         FROM products p
         JOIN offers o ON o.product_id = p.id
         WHERE p.id IN ($idList)
           AND EXISTS (SELECT 1 FROM game_keys k WHERE k.offer_id = o.id AND k.order_id IS NULL)
         GROUP BY p.id
         ORDER BY FIELD(p.id, $idList)"
    );

    return ['items' => $stmt->fetchAll()];
}