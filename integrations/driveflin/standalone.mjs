// Self-contained distribution for Cloudflare API uploads without the Assets service.
import { readFileSync, writeFileSync, readdirSync } from "node:fs";
const types = {
  png: "image/png",
  webp: "image/webp",
  css: "text/css",
  svg: "image/svg+xml",
};
const assets = {};
for (const dir of ["brand", "themes"])
  for (const file of readdirSync("public/assets/" + dir)) {
    const path = "/assets/" + dir + "/" + file;
    assets[path] = [
      types[file.split(".").pop()],
      readFileSync("public" + path, "base64"),
    ];
  }
const src = readFileSync("src/index.ts", "utf8");
if (!src.includes("if(!rawEnv.ADMIN_PASSWORD"))
  throw Error("Run prepare first");
writeFileSync(
  "src/index.ts",
  "const cinemaAssets:Record<string,string[]>=" +
    JSON.stringify(assets) +
    ";\n" +
    src.replace(
      "if(!rawEnv.ADMIN_PASSWORD",
      `
const path=new URL(request.url).pathname;
if(Object.hasOwn(cinemaAssets,path)){
 const [type,content]=cinemaAssets[path];
 return new Response(Uint8Array.from(atob(content),s=>s.charCodeAt(0)),{headers:{'Content-Type':type,'Cache-Control':'public, max-age=3600'}});
}
if(path==='/' && (!rawEnv.ADMIN_PASSWORD||rawEnv.ADMIN_PASSWORD.length<20))return new Response('<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Hub Media · Cinema</title><style>body{margin:0;display:grid;place-items:center;min-height:100dvh;background:radial-gradient(ellipse at top,#133e50,transparent 65%),#050815;color:#eefaff;font:16px system-ui;text-align:center}main{padding:24px}small{color:#72ebdc;letter-spacing:.25em}h1{font-size:clamp(36px,7vw,76px);letter-spacing:-.05em;margin:18px 0}p{color:#b1c3d1}</style><main><small>HUB MEDIA</small><h1>Cinema privado</h1><p>Estamos preparando a sala. O acervo ainda está fechado.</p></main></html>',{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','X-Robots-Tag':'noindex'}});
if(!rawEnv.ADMIN_PASSWORD`,
    ),
);
