/**
 * Serves the IndexNow key file at /<INDEXNOW_KEY>.txt.
 *
 * IndexNow requires the key to be readable at a URL built from the key itself,
 * so a dynamic segment is the only way to serve it from an environment
 * variable. Any other single-segment path falls through to a 404.
 */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ indexNowKey: string }> },
) {
  const { indexNowKey } = await params;
  const key = process.env.INDEXNOW_KEY;

  if (!key || indexNowKey !== `${key}.txt`) {
    return new Response('Not found', { status: 404 });
  }

  return new Response(key, {
    headers: {
      'content-type': 'text/plain; charset=utf-8',
      'cache-control': 'public, max-age=86400',
    },
  });
}
