-- Swap kos-karawang and kara-ai out of Official Lab showcase in favor of karawang-theme and karawang-font
UPDATE projects
SET is_active = 0
WHERE slug IN ('kos-karawang', 'kara-ai');

INSERT INTO projects (name, slug, description, repo_url, live_url, tech_stack, is_active, category, topic)
VALUES
  (
    'karawang-theme',
    'karawang-theme',
    'Sistem warna developer khas Karawang (Sanggabuana Dark, Pakisjaya Light, Industrial Dark) dengan kontras WCAG AA+ untuk VS Code, Ghostty, Neovim, Zed, dan web.',
    'https://github.com/karawangdev/Karawang-theme',
    'https://theme.karawangdev.com',
    'Color System,VS Code,Neovim,Ghostty',
    1,
    'official',
    'cli'
  ),
  (
    'karawang-font',
    'karawang-font',
    'Font geometric sans-serif open-source (KarawangSans) dengan chamfer industrial 45°, disambiguasi I/l/1, dan 14 style WOFF2/TTF/OTF siap pakai.',
    'https://github.com/karawangdev/karawang-font',
    'https://font.karawangdev.com',
    'Typography,WOFF2,SIL OFL 1.1,Astro',
    1,
    'official',
    'web'
  )
ON CONFLICT(slug) DO UPDATE SET
  name = excluded.name,
  description = excluded.description,
  repo_url = excluded.repo_url,
  live_url = excluded.live_url,
  tech_stack = excluded.tech_stack,
  is_active = excluded.is_active,
  category = excluded.category,
  topic = excluded.topic;
