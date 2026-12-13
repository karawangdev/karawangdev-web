import type { APIRoute } from 'astro';

const VERIFICATION_HTML = `<html>
    <head>
        <meta http-equiv="Content-Type" content="text/html; charset=UTF-8">
    </head>
    <body>Verification: 1f77fab83cc345dd</body>
</html>
`;

export const GET: APIRoute = () =>
  new Response(VERIFICATION_HTML, {
    status: 200,
    headers: {
      'Content-Type': 'text/html; charset=UTF-8',
      'Cache-Control': 'public, max-age=300',
    },
  });
