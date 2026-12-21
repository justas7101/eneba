-- The "normal" shop price of a game. Deals show the saving against it.
ALTER TABLE products ADD COLUMN list_price_cents INT NULL AFTER release_year;

UPDATE products SET list_price_cents = CASE id
  WHEN 1 THEN 5999   -- Elden Ring
  WHEN 2 THEN 5999   -- Cyberpunk 2077
  WHEN 3 THEN 3999   -- The Witcher 3
  WHEN 4 THEN 6999   -- FIFA 24
  WHEN 5 THEN 2499   -- Hades
  WHEN 6 THEN 2999   -- Minecraft
END;

-- Content of the homepage banner. Edit these rows to change the banner, no code needed.
CREATE TABLE banners (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  title      VARCHAR(120) NOT NULL,
  subtitle   VARCHAR(255) NULL,
  link_url   VARCHAR(255) NOT NULL,        -- a path inside the app, e.g. /store
  sort_order INT NOT NULL DEFAULT 0,       -- smaller number = shown first
  is_active  TINYINT(1) NOT NULL DEFAULT 1 -- 0 hides the banner
);

INSERT INTO banners (title, subtitle, link_url, sort_order) VALUES
  ('Digital game keys at the best prices', 'Compare sellers and grab the cheapest key.', '/store?sort=price_asc', 1),
  ('Elden Ring', 'Explore the Lands Between for less.', '/product/1', 2);