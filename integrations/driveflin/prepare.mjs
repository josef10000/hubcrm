import {createHash} from "node:crypto";
import {musicFile,musicRoutes,brandMotion,uiMotion,motionSource,withMotion} from "./music/routes.mjs";
// Run only inside a fresh, dedicated clone. Never apply schema.sql to existing data.
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
const rev = "b074ee937b7afc736c0cef61a71ae88020fa9fff";
if (
  execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim() !==
  rev
)
  throw Error("Revisão DriveFlin inesperada");
const read = (p) => readFileSync(p, "utf8");
writeFileSync("src/gdrive.ts",read("src/gdrive.ts").replace("size,createdTime,driveId","size,createdTime,modifiedTime,driveId"))
let src = read("src/index.ts").replace("type Bindings = {","type Bindings = {\n  ID_ART?: R2Bucket;").replace("import { runSync }", "import { runSync,scanMusic,musicRoot }");
if (!src.includes('hashPassword("admin"'))
  throw Error("Confira a versão ou use um clone limpo");
src = src
  .replaceAll('hashPassword("admin",', "hashPassword(env!.ADMIN_PASSWORD!,")
  .replace(
    "console.warn(\"[setup] Admin criado com a senha padrão 'admin'. Troque-a imediatamente.\");",
    "",
  )
  .replace(
    "const env = await withPersistedVars(rawEnv, ctx);",
    `if(!rawEnv.ADMIN_PASSWORD || rawEnv.ADMIN_PASSWORD.length<20)return new Response('Configuração pendente',{status:503});
    const env = rawEnv;`,
  )
  .replace(
    "ctx.waitUntil(withPersistedVars(rawEnv, ctx).then((env) => runSync(env)));",
    "if(rawEnv.ADMIN_PASSWORD && rawEnv.ADMIN_PASSWORD.length>=20)ctx.waitUntil(scheduled9(rawEnv,event.cron));",
  )
  .replace('ServerName: "DriveFlin",', 'ServerName: "Hub Media · DriveFlin",')
  .replace(
    "await ensureSchema(c.env.DB, c.env);",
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
    if(c.req.query('check')==='drive'){
      const key=new Request(new URL('/internal/quota-v4',c.req.url));
      const cached=await caches.default.match(key);
      if(cached)return c.json(await cached.json<any>());
      const storage=await playQuota(c.env);
      const result={usage:storage?.usage!=null,limit:!!storage?.limit,drive:storage?.usageInDrive!=null};
      await caches.default.put(key,new Response(JSON.stringify(result),{headers:{'Cache-Control':'public,max-age=900'}}));
      return c.json(result);
    }
    if(c.req.query('check')==='tmdb'  && c.env.TMDB_API_KEY){
      const cacheKey=new Request(new URL('/internal/tmdb-status-v3',c.req.url));
      const cached=await caches.default.match(cacheKey);
      if(cached)return c.json(await cached.json<any>());
      const {getTmdbDetails}=await import('./tmdb');
      const key=c.env.TMDB_API_KEY.trim().replace(/^Bearer +/i,'').replace(/^["']|["']$/g,'');
      const d=await getTmdbDetails(key,550,'Movie');
      let status=200;
      if(!d){
        const bearer=key.startsWith("eyJ");
        const probe=await fetch('https://api.themoviedb.org/3/movie/550?language=pt-BR'+(bearer?'':'&api_key='+encodeURIComponent(key)),{headers:bearer?{Authorization:'Bearer '+key}:{},redirect:'manual'}).catch(()=>null);
        status=probe?.status||0;
      }
      const check={status,ok:d?.id===550,poster:!!d?.posterPath,banner:!!d?.backdropPath,overview:!!d?.overview,people:d?.people.length||0,rating:!!d?.voteAverage};
      await caches.default.put(cacheKey,new Response(JSON.stringify(check),{headers:{'Cache-Control':'public,max-age=300'}}));
      return c.json(check);
    }
    return c.json({service:"hub-media-2",database:true,drive:new GoogleDrive(c.env).isConfigured(),tmdb:!!c.env.TMDB_API_KEY});
});
app.get("/System/Info/Public",`,
  );
writeFileSync("src/index.ts", src);
writeFileSync(
  "src/oauth_page.ts",
  read("src/oauth_page.ts").replaceAll("auth/drive'", "auth/drive.readonly'"),
);
writeFileSync(
  "wrangler.toml",
  read("wrangler.toml")
    .replace(/\[vars\][\s\S]*?\[\[d1_databases\]\]/, "[[d1_databases]]")
    .replace("jellyfin_db_prod", "hub-media-pilot")
    .replace('name = "driveflin"', 'name = "hub-media-pilot"')
    .split("[triggers]")[0],
);
writeFileSync(
  "schema.sql",
  "-- Disabled. The Worker initializes its own D1 tables.\n",
);
const probe = read(new URL("./routes.txt", import.meta.url));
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
writeFileSync("src/index.ts", src);
writeFileSync(
  "wrangler.toml",
  read("wrangler.toml")
    .split("\n")
    .filter((line) => !line.startsWith("#"))
    .join("\n"),
);
src = src
  .replace(
    "ADMIN_PASSWORD?: string;",
    "ADMIN_PASSWORD?: string; MEDIA_KEY?:string;",
  )
  .replace(
    'if(!schemaReady)return c.text("Infraestrutura pendente",503);\n  }',
    'if(!schemaReady)return c.text("Infraestrutura pendente",503);\n  }\n  if(c.req.path!=="/setup/google" && c.req.path!=="/setup/connect")c.env=await connectedEnv(c.env);',
  )
  .replace(
    /\/\/ ROTAS DO GERADOR DE TOKEN OAUTH[\s\S]*?\/\/ PROXY DA INTERFACE WEB DO JELLYFIN/,
    "// Web",
  )
  .replace("const env = rawEnv;", "const env = {...rawEnv};");
if (!src.includes("c.env=await connectedEnv"))
  throw Error("Integração incompleta");
writeFileSync("src/index.ts", src);

if (process.env.CINEMA_DOMAIN === "filmes.hubsymples.com.br") {
  writeFileSync(
    "wrangler.toml",
    read("wrangler.toml").replace(
      "[assets]",
      'workers_dev = false\npreview_urls = false\nroutes = [{ pattern = "filmes.hubsymples.com.br", custom_domain = true }, { pattern = "music.hubsymples.com.br", custom_domain = true }]\n\n[assets]',
    ),
  );
}

const cinemaFile = (name) => read(new URL("./cinema/" + name, import.meta.url));
const playBuild=createHash("sha256").update(brandMotion).update(uiMotion).update(["sound930.js","menu900.css","menu900.js","play900.js","play900.css","id.js","client.js","cinema6.js","studio.js","premiere.js","club.js","sessions.js","premiere.css","club.css","sessions.css","admin.css","index.html"].map(cinemaFile).join("\n")).update(read(new URL("../../public/play-qr.js",import.meta.url))).digest("hex").slice(0,16);

const routes = ["/", "/ativar", "/gestao"].map(
  (path) =>
    "app.get(" +
    JSON.stringify(path) +
    ',c=>{c.header("Cache-Control","no-store");c.header("Referrer-Policy","no-referrer");c.header("Content-Security-Policy",' +
    JSON.stringify(
      "default-src 'self'; script-src 'self' "+motionSource+" 'wasm-unsafe-eval'; worker-src 'self' blob:; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; media-src 'self' blob:; frame-src https://www.youtube-nocookie.com; frame-ancestors 'none'",
    ) +
    ");return c.html(playPage)})",
);
for (const [path, type, data] of [
  [
    "/play.js",
    "text/javascript",
    uiMotion+cinemaFile("id.js").replace("export function","function")+"\n"+cinemaFile("client.js") +
      "\n" +
      cinemaFile("cinema6.js") +
      "\n" +
      cinemaFile("studio.js") +
      "\n" +
      cinemaFile("premiere.js") +
      "\n" +
      cinemaFile("club.js") + "\n" + cinemaFile("sessions.js")+"\n"+cinemaFile("play900.js")+"\n"+cinemaFile("menu900.js")+"\n"+cinemaFile("sound930.js"),
  ],
  ["/play-world.json", "application/json", cinemaFile("world.json")],
  ["/play-qr.js", "text/javascript", read(new URL("../../public/play-qr.js",import.meta.url))],
  ["/play.svg", "image/svg+xml", cinemaFile("icon.svg")],
  [
    "/play.webmanifest",
    "application/manifest+json",
    JSON.stringify({
      name: "Symples Play",
      short_name: "Play",
      start_url: "/",
      display: "standalone",
      background_color: "#101019",
      theme_color: "#101019",
      icons: [{ src: "/play.svg", sizes: "any", type: "image/svg+xml" }],
    }),
  ],
  ["/play-sw.js", "text/javascript", "const CACHE='symples-static-"+playBuild+"'\nself.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('symples-static-')&&k!==CACHE).map(k=>caches.delete(k))))))\nself.addEventListener('fetch',event=>{\n const r=event.request,u=new URL(r.url)\n if(r.method!=='GET'||u.origin!==self.location.origin||u.search!=='?v="+playBuild+"'||!['/play.js','/play-qr.js'].includes(u.pathname))return\n event.respondWith((async()=>{\n const hit=await caches.match(r,{cacheName:CACHE}).catch(()=>null)\n if(hit)return hit\n const response=await fetch(r)\n if(response.ok&&response.headers.get('Content-Type')?.includes('javascript')){\n const copy=response.clone()\n await caches.open(CACHE).then(c=>c.put(r,copy)).catch(()=>{})\n }\n return response\n })())\n})"],
])
  routes.push(
    "app.get(" +
      JSON.stringify(path) +
      ",c=>new Response(" +
      JSON.stringify(data) +
      ',{headers:{"Content-Type":"' +
      type +
      '","Cache-Control":"no-cache"}}))',
  );
routes.push(`app.get("/audio930.js",c=>{
 const raw=Uint8Array.from(atob(${JSON.stringify(cinemaFile("audio930/bundle.gz.b64"))}),c=>c.charCodeAt(0))
 return new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream("gzip")),{headers:{"Content-Type":"text/javascript","Cache-Control":"public,max-age=86400"}})
})`)
routes.push('app.get("/audio930-license.txt",c=>c.text('+JSON.stringify(cinemaFile('audio930/NOTICE.txt'))+'))')
const marker =
  'app.use("*", async (c, next) => {\n  const access = classifyRoute';
const original = read("src/index.ts");
if (!original.includes(marker)) throw Error("Middleware inesperado");
writeFileSync(
  "src/index.ts",
  original.replace(marker, () =>
    [
      "const playPage=" +
        JSON.stringify(
          withMotion(cinemaFile("index.html")).replaceAll("?v=403","?v="+playBuild).replace(
            /<\/style>(?=\s*<body>)/,
            () => cinemaFile("premiere.css") + cinemaFile("club.css") + cinemaFile("sessions.css") + cinemaFile("admin.css") + cinemaFile("play900.css") + cinemaFile("menu900.css") + "</style>",
          ),
        ) +
        ";",
      musicRoutes(),
      ...routes,
      cinemaFile("api.txt").replace("/*SYMPLES_ID*/",()=>cinemaFile("id.txt")).replace("/*BRIDGE*/",()=>cinemaFile("bridge.txt")).replace("/*PASSPORT*/",()=>cinemaFile("passport.txt"))
       .replace('      "CREATE TABLE IF NOT EXISTS PlayDaily',()=>musicFile("schema.txt")+'      "CREATE TABLE IF NOT EXISTS PlayDaily')
       .replace('  if (!read && op === "family6")',()=>musicFile('api.txt').replace("   if(action==='sync')",()=>cinemaFile('seed-import.txt')+"   if(action==='sync')")+'  if (!read && op === "family6")')
       .replace('          "CinemaState",','          "MusicState","MusicLog","CinemaState",').replace('i < 5 ? "profile"','i < 7 ? "profile"'),
      marker,
    ].join("\n"),
  ),
);
// Automatic scans may add items. Only explicit sync may prune the index.
writeFileSync(
  "src/sync.ts",
  read("src/sync.ts")
    .replace(
      "if (toDelete.length > 0)",
      "if (!env.CINEMA_INCREMENTAL && toDelete.length > 0)",
    )
    .replace(
      "for (const row of missingMetadata.results)",
      "if(env.TMDB_API_KEY) for (const row of missingMetadata.results)",
    ),
);

// Never log request URLs containing TMDB credentials.
writeFileSync(
  "src/tmdb.ts",
  read("src/tmdb.ts")
    .replace(
      /console\.error\(.*\);/g,
      'console.warn("Falha na consulta TMDB");',
    )
    .replaceAll("fetch(url, { headers: TMDB_HEADERS })", "safeMovieFetch(url)")
    .replaceAll(
      "fetch(fallbackUrl, { headers: TMDB_HEADERS })",
      "safeMovieFetch(fallbackUrl)",
    ) +
    `
async function safeMovieFetch(raw:string){
 const url=new URL(raw);
 const key=(url.searchParams.get('api_key')||'').trim().replace(/^Bearer +/i,'').replace(/^["']|["']$/g,'');
 url.searchParams.set('api_key',key);
 const headers=new Headers({Accept:'application/json'});
 if(key.startsWith('eyJ')){url.searchParams.delete('api_key');headers.set('Authorization','Bearer '+key)}
 const res=await fetch(url.href,{headers,redirect:'manual'});
 if(!res.ok)throw Error('TMDB '+res.status);
 return res;
}`,
);
writeFileSync(
  "src/sync.ts",
  read("src/sync.ts")
    .replace(
      "WHERE TmdbId IS NULL AND",
      "WHERE (TmdbId IS NULL OR (TmdbId='-1' AND (?=0 OR NOT EXISTS (SELECT 1 FROM Config WHERE Key='CinemaRetry:'||Items.Id AND CAST(Value AS INTEGER)>?)))) AND",
    )
    .replace(
      'LIMIT 50").all()',
      'ORDER BY TmdbId IS NULL DESC, DateCreated DESC LIMIT 8").bind(env.CINEMA_INCREMENTAL ? 1 : 0,Date.now()).all()',
    )
    .replace(
      /\/\/ Fallback if details fail[^]*?row.Id\).run\(\);/,
      "continue;",
    ),
);

// Keep Jellyfin's legacy CORS separate from credentialed administration.
const entry = read("src/index.ts");
const corsStart = entry.indexOf('app.use(\n  "*",\n  cors({');
if (corsStart < 0) throw Error("CORS middleware not found");
writeFileSync(
  "src/index.ts",
  entry.slice(0, corsStart) +
    `
const hubOrigin='https://hubcrm.hubsymples.com.br';
app.use('/cinema/*',async(c,next)=>{
 if(c.req.header('Origin')!==hubOrigin)return next();
 if(!['music','manage','sync','done','profile','edit','remove','revoke','correct','family','style','lookup','city','images','art','batch6'].includes(c.req.path.slice(8)))return c.text('Forbidden',403);
 if(c.req.method!=='OPTIONS')await next();
 const headers=new Headers(c.req.method==='OPTIONS'?{}:c.res.headers);
 headers.set('Access-Control-Allow-Origin',hubOrigin);
 headers.set('Access-Control-Allow-Credentials','true');
 headers.set('Access-Control-Allow-Headers','Content-Type,X-Cinema');
 headers.set('Access-Control-Allow-Methods','GET,POST,OPTIONS');
 headers.set('Vary','Origin');
 const pre=c.req.method==='OPTIONS';
 if(!pre){headers.forEach((v,k)=>c.res.headers.set(k,v));return;}
 return new Response(pre?null:c.res.body,{headers,status:pre?204:c.res.status});
});
` +
    entry.slice(corsStart),
);
writeFileSync(
  "src/tmdb.ts",
  read("src/tmdb.ts")
    .replace(
      "export interface TmdbFullDetails {",
      "export interface TmdbFullDetails { extra?:any;",
    )
    .replace(
      "append_to_response=credits",
      "append_to_response=credits,videos,images,release_dates,content_ratings&include_image_language=pt,en,null",
    )
    .replace("Name: c.name,", "tmdbId:c.id, Name: c.name,")
    .replace(
      "      tagline: data.tagline",
      `      extra:{
        gallery:(data.images?.backdrops||[]).slice(0,6).map((x:any)=>x.file_path),
        extras:(data.videos?.results||[]).filter((v:any)=>v.site==='YouTube'&&v.official).slice(0,6).map((v:any)=>({key:v.key,name:v.name})),
        runtime:data.runtime||data.episode_run_time?.[0],country:data.production_countries?.map((x:any)=>x.name),
        collection:data.belongs_to_collection?.name,logo:data.images?.logos?.[0]?.file_path,
        trailer:data.videos?.results?.find((v:any)=>v.site==='YouTube'&&v.type==='Trailer'&&v.official)?.key,
        classification:data.release_dates?.results?.find((x:any)=>x.iso_3166_1==='BR')?.release_dates?.find((v:any)=>v.certification)?.certification||data.content_ratings?.results?.find((x:any)=>x.iso_3166_1==='BR')?.rating
      },
      tagline: data.tagline`,
    ),
);
writeFileSync(
  "src/sync.ts",
  read("src/sync.ts").replace(
    "id: tmdbDet.id,",
    "id: tmdbDet.id, extra:tmdbDet.extra,",
  ),
);

// Fail closed on partial scans. Keep a bounded audit trail without Drive paths.
const scan = read("src/sync.ts")
  .replace(
    String.raw`if (!name.match(/\.(mp4|mkv|avi|webm|m4v|mov|wmv)$/i)) continue;`,
    String.raw`name = name.trim();
        const mime = item.shortcutDetails?.targetMimeType || item.mimeType || "";
        if (!/\.(mp4|mkv|avi|webm|m4v|mov|wmv)$/i.test(name) && !mime.startsWith("video/")) continue;`,
  )
  .replace("  // Background TMDB Metadata Enrichment", `  return {success:true}
}
async function enrichCinema(env:any){
  if(!env.TMDB_API_KEY)return`)
  .replace('await env.DB.prepare("UPDATE Items SET TmdbId = ? WHERE Id = ?").bind("-1", row.Id).run();',`await env.DB.batch([
              env.DB.prepare("UPDATE Items SET TmdbId='-1' WHERE Id=?").bind(row.Id),
              env.DB.prepare("INSERT OR REPLACE INTO Config VALUES(?,?)").bind("CinemaRetry:"+row.Id,String(Date.now()+86400000))
            ]);`)
  .replaceAll("WHEN Items.TmdbId IS NULL THEN excluded.Name","WHEN Items.TmdbId IS NULL OR Items.TmdbId='-1' THEN excluded.Name")
  .replace("                  row.Id\n                ).run();",`                  row.Id
                ).run();
                env.report.matched=(env.report.matched||0)+1;`)

  .replace("const gdrive = new GoogleDrive(env);","const gdrive = env.deltaDrive;")
  .replace("seenIds.push(rowId);\n        pending.push", "seenIds.push(rowId);\n        if(env.dirty40&&!env.dirty40.has(fileId))continue;\n        pending.push")
  .replace("SELECT Id FROM Items WHERE LibraryId", "SELECT Id,FileId FROM Items WHERE LibraryId")
  .replace("(allLibItems.results || []).map","(allLibItems.results || []).filter((row:any)=>!env.CINEMA_INCREMENTAL||env.confirmedGone.has(row.FileId)).map")
  .replace("if (!env.CINEMA_INCREMENTAL && toDelete.length > 0)", "if (toDelete.length > 0)")
  .replace("if (seenIds.length > 0)", "if (seenIds.length > 0 || env.confirmedGone.size)")
  .replace("export async function runSync", "async function scanCinema")
  .replace(
    /console.error\(([`"])Error syncing/g,
    "throw new Error('Leitura incompleta'); // $1Error syncing",
  )
  .replace(
    'console.error("Error auto-fetching TMDB metadata:", err);',
    'throw new Error("TMDB indisponível");',
  )
  .replace(
    "if (seenIds.length > 0 || env.confirmedGone.size)",
    "env.report.seen += seenIds.length; if (seenIds.length > 0 || env.confirmedGone.size)",
  )
  .replace(
    "bind(...chunk).run();",
    "bind(...chunk).run(); env.report.removed+=chunk.length;",
  )
  .replace(
    "if(env.TMDB_API_KEY) for",
    "env.report.metadata=env.TMDB_API_KEY ? missingMetadata.results.length : 0; if(env.TMDB_API_KEY) for",
  );
if (
  scan.includes("console.error(`Error syncing") ||
  !scan.includes("env.report.seen") || !scan.includes("env.dirty40") || !scan.includes('mime.startsWith("video/")') || !scan.includes("function enrichCinema")
)
  throw Error("Revisar sincronização");
writeFileSync(
  "src/sync.ts",
  scan + cinemaFile("audio930.ts") + cinemaFile("drive-delta.ts") + cinemaFile("drive-delta.ts")
    .replaceAll("CinemaFolder40","MusicXFolder40").replaceAll("CinemaChanges32","MusicChanges15")
    .replace("function driveDelta","function musicDelta")
    .replace("||previous.playIndex!==3","").replace("playIndex:3,","")
    .replace(/const libraries=.*/, "const libraries=[{FolderId:musicRoot}]") + musicFile("sync.ts.txt") +
    `
export async function runSync(env:any){
 const db=env.DB, at=Date.now(), key=String(at);
 const lock=await db.prepare("INSERT INTO Config(Key,Value) VALUES('CinemaLock',?) ON CONFLICT(Key) DO UPDATE SET Value=excluded.Value WHERE CAST(Config.Value AS INTEGER)<?").bind(key,at-900000).run();
 if(!lock.meta.changes) throw Error("Sincronização em andamento");
 const report={at,auto:!!env.CINEMA_INCREMENTAL,seen:0,removed:0,metadata:0,ok:false};
 try{
  const deltaDrive=new GoogleDrive(env)
  const delta=await driveDelta(env,deltaDrive,at,report)
  if(!delta.skip)await scanCinema({...env,report,deltaDrive,dirty40:delta.dirty,confirmedGone:delta.removed})
  else Object.assign(report,{unchanged:true})
  if(delta.dirty?.size)await db.prepare("DELETE FROM Config WHERE Key IN (SELECT 'PlayProbe:'||Id FROM Items WHERE FileId IN (SELECT value FROM json_each(?)))").bind(JSON.stringify([...delta.dirty])).run()
  await delta.commit()
  await probe930(db,deltaDrive).catch(()=>console.warn("Diagnóstico adiado"))
  await enrichCinema({...env,report})
  await db.prepare("INSERT OR REPLACE INTO Config VALUES('CinemaSuccess',?)").bind(String(Date.now())).run();
  report.ok=true;
  return {success:true};
 } finally {
  await db.batch([
   db.prepare("DELETE FROM Config WHERE Key='CinemaLock' AND Value=?").bind(key),
   db.prepare("INSERT OR REPLACE INTO Config VALUES(?,?)").bind("CinemaRun:"+key,JSON.stringify(report)),
   db.prepare("DELETE FROM Config WHERE Key LIKE 'CinemaRun:%' AND Key<?").bind("CinemaRun:"+(at-7*86400000))
  ]);
 }
}
`,
);
writeFileSync(
  "wrangler.toml",
  read("wrangler.toml").replace(
    "[[d1_databases]]",
    '[[r2_buckets]]\nbinding = "ID_ART"\nbucket_name = "symples-id-private"\n\n[browser]\nbinding = "BROWSER54"\n[triggers]\ncrons = ["17 */6 * * *","*/15 * * * *","8,18,28,38,48,58 * * * *"]\n\n[[d1_databases]]',
  ),
);
// Distinguish upstream errors from a valid response with no matching title.
writeFileSync(
  "src/tmdb.ts",
  read("src/tmdb.ts")
    .replace("let str = rawTitle;", String.raw`let str = rawTitle.replace(/_/g," ");
  // Discard release-group and audio tags after the year, preserving numbered sequels.
  const release = str.match(/^(.+?[. (\[-])((?:19|20)\d{2})(?=[. )\]_-])/);
  if(release && /[a-zÀ-ÿ0-9]/i.test(release[1]) && !/(?:19|20)\d{2}\b/.test(str.slice(release[0].length)))str=release[1]+release[2];
  str=str.replace(/\b\d+(?:[.,]\d+)?\s*(?:MB|GB|GiB|MiB)\b/gi," ");`)
    .replace("const best = data.results[0];",`const normalized=(s:string)=>String(s||"").normalize("NFD").replace(/[\\u0300-\\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
      const candidates=data.results.filter((x:any)=>!year||String(x.release_date||x.first_air_date||'').startsWith(year+"-"));
      const exact=candidates.filter((x:any)=>[x.title,x.original_title,x.name,x.original_name].some(t=>t&&normalized(t)===normalized(query)));
      const best=exact.length===1?exact[0]:year&&candidates.length===1?candidates[0]:null;
      if(!best)return null;`)
    .replace(
    /console.warn\("Falha na consulta TMDB"\);/g,
    'throw Error("Falha na consulta TMDB");',
  ),
);
writeFileSync(
  "src/index.ts",
  read("src/index.ts") +
    `
${musicFile("batch.ts.txt")}
${musicFile("lyrics.ts.txt")}
async function scheduled9(rawEnv:Bindings,cron:string){
 const env=await connectedEnv(rawEnv);
 if(!env.GDRIVE_REFRESH_TOKEN)return;
 await cinemaSchema(env.DB);
 if(cron==="8,18,28,38,48,58 * * * *"){
  await runSync({...env,CINEMA_INCREMENTAL:true});
  return
 }
 if(cron!=="17 */6 * * *"){
  try{await scanMusic(env)}finally{try{await batch54(env)}finally{await prefetch151(env.DB)}}
  return
 }
 const quota=await playQuota(env);
 if(quota?.limit && quota.usage!=null)await env.DB.prepare("INSERT OR REPLACE INTO PlayDaily VALUES(?,?,?)").bind(new Date(Date.now()-10800000).toISOString().slice(0,10),Number(quota.usage),Number(quota.limit)).run();
 await Promise.all([runSync({...env,CINEMA_INCREMENTAL:true}),scanMusic(env)]);
}
`,
);
