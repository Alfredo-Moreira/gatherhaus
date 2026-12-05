/** Process is up (Zoraxy uptime check). No database access. */
export function GET() {
  return Response.json({ status: 'ok' });
}
