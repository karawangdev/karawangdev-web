-- Add karawang-mcp to Official Lab showcase projects
INSERT INTO projects (name, slug, description, repo_url, live_url, tech_stack, is_active, category, topic)
VALUES (
  'karawang-mcp',
  'karawang-mcp',
  'Server Model Context Protocol (MCP) resmi KarawangDev (Streamable HTTP + Stdio) untuk menyambungkan AI coding assistant ke Open Karawang, Karawang Theme, KarawangSans, dan API komunitas.',
  'https://github.com/karawangdev/karawang-mcp',
  'https://mcp.karawangdev.com',
  'MCP,Cloudflare Pages,TypeScript,Astro',
  1,
  'official',
  'ai'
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
