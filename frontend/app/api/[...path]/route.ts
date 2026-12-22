/** Passes every /api request to the backend, so the browser only ever talks to one address. */
const backend = process.env.API_URL ?? 'http://127.0.0.1:4000';

async function forward(req: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const path = (await params).path.map(encodeURIComponent).join('/');
  const headers = new Headers({ 'content-type': 'application/json' });
  const cookie = req.headers.get('cookie');
  if (cookie) headers.set('cookie', cookie);
  try {
    const res = await fetch(`${backend}/${path}${new URL(req.url).search}`, {
      method: req.method, headers, cache: 'no-store', redirect: 'manual',
      body: req.method === 'GET' ? undefined : (await req.text()) || undefined,
    });
    const out = new Headers({ 'content-type': res.headers.get('content-type') ?? 'application/json', 'cache-control': 'no-store' });
    for (const c of res.headers.getSetCookie()) out.append('set-cookie', c);
    return new Response(await res.text(), { status: res.status, headers: out });
  } catch {
    return Response.json({ message: 'The backend is not answering. Please check that it is running.' }, { status: 502 });
  }
}

export { forward as GET, forward as POST, forward as PUT, forward as PATCH, forward as DELETE };
