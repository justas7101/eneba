-- Cover art for each game. The path points at frontend/public/covers/.
UPDATE products SET image_url = CASE id
  WHEN 1 THEN '/covers/elden-ring.svg'
  WHEN 2 THEN '/covers/cyberpunk-2077.svg'
  WHEN 3 THEN '/covers/witcher-3.svg'
  WHEN 4 THEN '/covers/fifa-24.svg'
  WHEN 5 THEN '/covers/hades.svg'
  WHEN 6 THEN '/covers/minecraft.svg'
END;