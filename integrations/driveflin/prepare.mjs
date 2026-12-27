// Run only inside a fresh, dedicated clone. Never apply schema.sql to existing data.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
const rev = 'b074ee937b7afc736c0cef61a71ae88020fa9fff';
if (execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim() !== rev)
  throw Error('Revisão DriveFlin inesperada');
const read = (p) => readFileSync(p, 'utf8');
let src = read('src/index.ts');
if (!src.includes('hashPassword("admin"')) throw Error('Confira a versão ou use um clone limpo');
src = src
  .replaceAll('hashPassword("admin",', 'hashPassword(env!.ADMIN_PASSWORD!,')
  .replace('console.warn("[setup] Admin criado com a senha padrão \'admin\'. Troque-a imediatamente.");', '')
  .replace(
    'const env = await withPersistedVars(rawEnv, ctx);',
    `if(!rawEnv.ADMIN_PASSWORD || rawEnv.ADMIN_PASSWORD.length<20)return new Response('Configuração pendente',{status:503});
    const env = rawEnv;`,
  )
  .replace(
    'ctx.waitUntil(withPersistedVars(rawEnv, ctx).then((env) => runSync(env)));',
    'if(rawEnv.ADMIN_PASSWORD && rawEnv.ADMIN_PASSWORD.length>=20)ctx.waitUntil(runSync(rawEnv));',
  )
  .replace('ServerName: "DriveFlin",', 'ServerName: "Hub Media · DriveFlin",')
  .replace(
    'await ensureSchema(c.env.DB, c.env);',
    `await ensureSchema(c.env.DB, c.env);
    if(!schemaReady)return c.text("Infraestrutura pendente",503);`,
  )
  .replace(
    'if (p === "/system/ping")',
    'if (p === "/hub-media/health" && m==="GET") return "anon";\n  if (p === "/system/ping")',
  )
  .replace(
    'app.get("/System/Info/Public",',
    `app.get("/hub-media/health",async c=>{
    await c.env.DB.prepare("SELECT 1 FROM Libraries LIMIT 1").all();
    c.header('Cache-Control','no-store');
    return c.json({service:"hub-media-2",database:true,drive:new GoogleDrive(c.env).isConfigured(),tmdb:!!c.env.TMDB_API_KEY});
});
app.get("/System/Info/Public",`,
  );
writeFileSync('src/index.ts', src);
writeFileSync(
  'src/oauth_page.ts',
  read('src/oauth_page.ts').replaceAll("auth/drive'", "auth/drive.readonly'"),
);
writeFileSync(
  'wrangler.toml',
  read('wrangler.toml')
    .replace(/\[vars\][\s\S]*?\[\[d1_databases\]\]/, '[[d1_databases]]')
    .replace('jellyfin_db_prod', 'hub-media-pilot')
    .replace('name = "driveflin"', 'name = "hub-media-pilot"')
    .split('[triggers]')[0],
);
writeFileSync('schema.sql', '-- Disabled. The Worker initializes its own D1 tables.\n');
const probe = read(new URL('./routes.txt', import.meta.url));
src = src
  .replace(
    'if (read && (p === "/oauth" || p === "/token" || p === "/generator")) return "anon";',
    'if (read && (p === "/oauth" || p === "/token" || p === "/generator")) return "html-admin";',
  )
  .replace(
    'if (m === "POST" && p === "/api/oauth/exchange") return "anon";',
    'if (m === "POST" && p === "/api/oauth/exchange") return "html-admin";',
  )
  .replace('app.get("/setup",', probe + '\napp.get("/setup",')
  .replace(
    'html = html.replace("</head>"',
    'html = html.replace(/<title>.*?<\\/title>/i,"<title>Hub Media · Cinema</title>").replace("</head>"',
  );
writeFileSync('src/index.ts', src);
writeFileSync(
  'wrangler.toml',
  read('wrangler.toml')
    .split('\n')
    .filter((line) => !line.startsWith('#'))
    .join('\n'),
);
src = src
  .replace('ADMIN_PASSWORD?: string;', 'ADMIN_PASSWORD?: string; MEDIA_KEY?:string;')
  .replace(
    'if(!schemaReady)return c.text("Infraestrutura pendente",503);\n  }',
    'if(!schemaReady)return c.text("Infraestrutura pendente",503);\n  }\n  if(c.req.path!=="/setup/google" && c.req.path!=="/setup/connect")c.env=await connectedEnv(c.env);',
  )
  .replace(/\/\/ ROTAS DO GERADOR DE TOKEN OAUTH[\s\S]*?\/\/ PROXY DA INTERFACE WEB DO JELLYFIN/, '// Web')
  .replace('const env = rawEnv;', 'const env = {...rawEnv};');
if (!src.includes('c.env=await connectedEnv')) throw Error('Integração incompleta');
writeFileSync('src/index.ts', src);

if (process.env.CINEMA_DOMAIN === 'filmes.hubsymples.com.br') {
  writeFileSync(
    'wrangler.toml',
    read('wrangler.toml').replace(
      '[assets]',
      'workers_dev = false\npreview_urls = false\nroutes = [{ pattern = "filmes.hubsymples.com.br", custom_domain = true }]\n\n[assets]',
    ),
  );
}
