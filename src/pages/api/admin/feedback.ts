import type { APIRoute } from 'astro';
import { jsonResponse, requireAdminApi } from '../../../lib/admin';
import { deleteProjectFeedback, getAdminDashboardData } from '../../../lib/db';

export const POST: APIRoute = async ({ request, cookies, locals }) => {
  const guard = await requireAdminApi(cookies, locals.runtime?.env);
  if (!guard.ok) return guard.response;

  let body: { action?: unknown; id?: unknown };
  try {
    body = (await request.json()) as { action?: unknown; id?: unknown };
  } catch {
    return jsonResponse({ error: 'Format payload tidak valid.' }, 400);
  }

  const action = String(body.action ?? '').trim().toLowerCase();
  const id = Number(body.id);
  if (action !== 'delete' || !Number.isInteger(id) || id <= 0) {
    return jsonResponse({ error: 'Aksi atau ID feedback tidak valid.' }, 400);
  }

  const deleted = await deleteProjectFeedback(guard.db, id, guard.user.id, true);
  if (!deleted) {
    return jsonResponse({ error: 'Feedback tidak ditemukan.' }, 404);
  }

  const data = await getAdminDashboardData(guard.db);
  return jsonResponse({ ok: true, data });
};
