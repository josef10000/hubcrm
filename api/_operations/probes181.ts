import { z } from 'zod';

const timeoutMs = 6000;
const credential = z.string().regex(/^[!-~]{8,4096}$/);
const cloudId = z.string().regex(/^[a-f0-9]{32}$/i);

// No URL, request method or destination can be supplied by the panel.
async function check(url: string, headers: Record<string, string>, schema: z.ZodType, form?: URLSearchParams) {
  const res = await fetch(url, {
    method: form ? 'POST' : 'GET',
    headers: { 'User-Agent': 'HubCentralCRM', Accept: 'application/json', ...headers },
    body: form,
    signal: AbortSignal.timeout(timeoutMs),
    redirect: 'error',
    cache: 'no-store',
  });
  if (
    !res.ok ||
    !res.headers.get('content-type')?.toLowerCase().includes('application/json') ||
    Number(res.headers.get('content-length')) > 131072
  ) {
    await res.body?.cancel();
    return false;
  }
  return schema.safeParse(await res.json()).success;
}

async function checkBucket(value: string) {
  const account = cloudId.parse(process.env.R2_ACCOUNT_ID);
  const Bucket = z
    .string()
    .regex(/^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/)
    .parse(process.env.R2_BUCKET_NAME);
  const [accessKeyId, secretAccessKey] = z.tuple([credential, credential]).parse(JSON.parse(value));
  const { HeadBucketCommand, S3Client } = await import('@aws-sdk/client-s3');
  const client = new S3Client({
    endpoint: `https://${account}.r2.cloudflarestorage.com`,
    region: 'auto',
    maxAttempts: 1,
    forcePathStyle: true,
    followRegionRedirects: false,
    credentials: { accessKeyId, secretAccessKey },
  });
  try {
    const result = await client.send(new HeadBucketCommand({ Bucket }), {
      abortSignal: AbortSignal.timeout(timeoutMs),
    });
    return result.$metadata.httpStatusCode === 200;
  } finally {
    client.destroy();
  }
}

/** Confirms the specific read capability only. Permission refusals, quota and outages all block activation. */
export async function probe181(id: string, value: string): Promise<boolean> {
  try {
    if (id === 'r2') return await checkBucket(value);
    const token = credential.parse(value);
    const bearer = { Authorization: `Bearer ${token}` };
    switch (id) {
      case 'asaas':
        return await check(
          'https://api.asaas.com/v3/finance/balance',
          { access_token: token },
          z.object({ balance: z.number() }),
        );
      case 'brapi':
        // Use a non-demo symbol. Public BRAPI quotes cannot prove that a token is valid.
        return await check(
          'https://brapi.dev/api/v2/stocks/quote?symbols=WEGE3',
          bearer,
          z.object({
            results: z
              .array(
                z.object({ symbol: z.literal('WEGE3'), data: z.object({ regularMarketPrice: z.number() }) }),
              )
              .nonempty(),
          }),
        );
      case 'youtube':
        return await check(
          'https://www.googleapis.com/youtube/v3/i18nRegions?part=snippet&fields=kind',
          { 'X-Goog-Api-Key': token },
          z.object({ kind: z.literal('youtube#i18nRegionListResponse') }),
        );
      case 'hubcrm':
        // OpenWeather requires appid in the query. Never log the URL or thrown errors.
        return await check(
          'https://api.openweathermap.org/data/2.5/weather?lat=-23.52&lon=-46.84&appid=' +
            encodeURIComponent(token),
          {},
          z.object({ cod: z.literal(200), main: z.object({ temp: z.number() }) }),
        );
      case 'resend':
        return await check(
          'https://api.resend.com/domains?limit=1',
          bearer,
          z.object({ object: z.literal('list'), data: z.array(z.unknown()) }),
        );
      case 'uptime':
        // UptimeRobot v2 takes the key as a form parameter, even for this read-only query.
        return await check(
          'https://api.uptimerobot.com/v2/getMonitors',
          {},
          z.object({ stat: z.literal('ok'), monitors: z.array(z.unknown()) }),
          new URLSearchParams({ api_key: token, format: 'json', limit: '1' }),
        );
      case 'd1': {
        const account = cloudId.parse(process.env.HUB_JOURNEY_D1_ACCOUNT_ID || process.env.R2_ACCOUNT_ID);
        const database = z
          .string()
          .regex(/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i)
          .parse(process.env.HUB_JOURNEY_D1_DATABASE_ID);
        return await check(
          `https://api.cloudflare.com/client/v4/accounts/${account}/d1/database/${database}`,
          bearer,
          z.object({ success: z.literal(true), result: z.object({ uuid: z.literal(database) }) }),
        );
      }
      default:
        return false;
    }
  } catch {
    return false;
  }
}
