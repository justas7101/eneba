INSERT INTO platforms (name) VALUES
  ('Steam'), ('Xbox'), ('PlayStation'), ('Nintendo'), ('EA App');

INSERT INTO regions (name) VALUES
  ('Global'), ('Europe'), ('United States');

INSERT INTO sellers (name, rating) VALUES
  ('KeyMaster', 4.9), ('GameVault', 4.7), ('PixelDeals', 4.5), ('CheapKeys', 4.2);

INSERT INTO products (name, description, release_year) VALUES
  ('Elden Ring', 'An open-world action RPG from FromSoftware.', 2022),
  ('Cyberpunk 2077', 'A futuristic open-world RPG set in Night City.', 2020),
  ('The Witcher 3: Wild Hunt', 'Story-driven RPG about monster hunter Geralt.', 2015),
  ('FIFA 24', 'Football simulation with licensed teams and leagues.', 2023),
  ('Hades', 'A fast-paced roguelike dungeon crawler.', 2020),
  ('Minecraft', 'Build and explore a blocky open world.', 2011);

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