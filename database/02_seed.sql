-- Ids are written out on purpose: later files (and the app's tests) rely on them,
-- so they must not depend on how a particular database hands out AUTO_INCREMENT values.
INSERT INTO platforms (id, name) VALUES
  (1, 'Steam'), (2, 'Xbox'), (3, 'PlayStation'), (4, 'Nintendo'), (5, 'EA App');

INSERT INTO regions (id, name) VALUES
  (1, 'Global'), (2, 'Europe'), (3, 'United States');

INSERT INTO sellers (id, name, rating) VALUES
  (1, 'KeyMaster', 4.9), (2, 'GameVault', 4.7), (3, 'PixelDeals', 4.5), (4, 'CheapKeys', 4.2);

INSERT INTO products (id, name, description, release_year) VALUES
  (1, 'Elden Ring', 'An open-world action RPG from FromSoftware.', 2022),
  (2, 'Cyberpunk 2077', 'A futuristic open-world RPG set in Night City.', 2020),
  (3, 'The Witcher 3: Wild Hunt', 'Story-driven RPG about monster hunter Geralt.', 2015),
  (4, 'FIFA 24', 'Football simulation with licensed teams and leagues.', 2023),
  (5, 'Hades', 'A fast-paced roguelike dungeon crawler.', 2020),
  (6, 'Minecraft', 'Build and explore a blocky open world.', 2011);

-- Offers: (product_id, seller_id, platform_id, region_id, price_cents)
INSERT INTO offers (product_id, seller_id, platform_id, region_id, price_cents) VALUES
  (1, 1, 1, 1, 3999), (1, 2, 1, 2, 3599), (1, 3, 2, 1, 4299),
  (2, 1, 1, 1, 2499), (2, 4, 1, 3, 2199), (2, 2, 3, 2, 2999),
  (3, 2, 1, 1,  799), (3, 3, 1, 2,  699), (3, 1, 4, 1, 2999),
  (4, 3, 5, 2, 2999), (4, 4, 3, 1, 3499),
  (5, 1, 1, 1, 1499), (5, 2, 4, 2, 1699),
  (6, 3, 2, 1, 1899), (6, 4, 1, 3, 1999);

-- 3 keys per offer. Generated with a loop-free trick: cross join the offers
-- with the numbers 1..3 and build a fake key like "KEY-<offer>-<n>".
INSERT INTO game_keys (offer_id, key_value)
SELECT o.id, CONCAT('KEY-', o.id, '-', n.n, '-', UPPER(SUBSTRING(MD5(RAND()), 1, 8)))
FROM offers o
JOIN (SELECT 1 AS n UNION SELECT 2 UNION SELECT 3) n;