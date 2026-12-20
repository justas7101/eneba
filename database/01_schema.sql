-- Tables are created in dependency order: a table must exist
-- before another table can point at it with a FOREIGN KEY.

CREATE TABLE platforms (
  id   INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(50) NOT NULL UNIQUE
);

CREATE TABLE regions (
  id   INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(50) NOT NULL UNIQUE
);

-- A game. Price is NOT here: it lives on offers, because every seller sets their own.
CREATE TABLE products (
  id           INT AUTO_INCREMENT PRIMARY KEY,
  name         VARCHAR(200) NOT NULL,
  description  TEXT,
  image_url    VARCHAR(500),
  release_year SMALLINT,
  INDEX idx_products_name (name)           -- makes searching by name faster
);

CREATE TABLE sellers (
  id     INT AUTO_INCREMENT PRIMARY KEY,
  name   VARCHAR(100) NOT NULL,
  rating DECIMAL(2,1) NOT NULL DEFAULT 5.0  -- e.g. 4.8
);

-- One seller selling one product on one platform in one region.
CREATE TABLE offers (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  product_id  INT NOT NULL,
  seller_id   INT NOT NULL,
  platform_id INT NOT NULL,
  region_id   INT NOT NULL,
  price_cents INT NOT NULL,                 -- money as whole cents avoids rounding bugs
  FOREIGN KEY (product_id)  REFERENCES products(id),
  FOREIGN KEY (seller_id)   REFERENCES sellers(id),
  FOREIGN KEY (platform_id) REFERENCES platforms(id),
  FOREIGN KEY (region_id)   REFERENCES regions(id)
);

CREATE TABLE users (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  email         VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,      -- never store plain passwords
  created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Login sessions. We store only a SHA-256 hash of each token, never the token
-- itself, so a leaked database can't be used to sign in as someone.
CREATE TABLE auth_tokens (
  id         INT AUTO_INCREMENT PRIMARY KEY,
  user_id    INT NOT NULL,
  token_hash CHAR(64) NOT NULL UNIQUE,
  expires_at DATETIME NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE  -- deleting a user removes their tokens
);

CREATE TABLE orders (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  user_id     INT NOT NULL,
  total_cents INT NOT NULL,
  created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id)
);

-- Each digital key belongs to one offer. order_id stays NULL until it is sold.
-- Stock of an offer = number of its keys that have no order yet.
CREATE TABLE game_keys (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  offer_id    INT NOT NULL,
  key_value   VARCHAR(100) NOT NULL,
  order_id    INT NULL,
  price_cents INT NULL,   -- price paid; filled in when the key is sold, so history survives price changes
  FOREIGN KEY (offer_id) REFERENCES offers(id),
  FOREIGN KEY (order_id) REFERENCES orders(id)
);