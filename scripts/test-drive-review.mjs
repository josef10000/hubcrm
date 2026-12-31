// Standalone browser regression. All Google and Hub traffic is replaced locally.
import { build } from "esbuild";
import { chromium } from "playwright";
import assert from "node:assert/strict";

const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    loader: "tsx",
    contents: `
    import {createRoot} from "react-dom/client"
    import DriveCatalog from "./src/domains/media/DriveCatalog"
    const root=createRoot(document.querySelector('main'))
    root.render(<DriveCatalog revision={{}} kind="play" refresh={async()=>{window.reloads++}}/>)
  `,
  },
  bundle: true,
  write: false,
  outdir: "output",
  jsx: "automatic",
  plugins: [
    {
      name: "fake-drive",
      setup(b) {
        b.onResolve(
          {
            filter:
              /^(\.\/SeedImport|\.\/mediaSession|@\/lib\/authClient|@shared\/motion\/hubMotion|@\/shared\/components\/HubSelect)$/,
          },
          (args) => ({ path: args.path, namespace: "fake" }),
        );
        b.onLoad({ filter: /.*/, namespace: "fake" }, () => ({
          loader: "js",
          contents: `
      export const auth={currentUser:{uid:"owner"}},hubMotion=()=>null,HubSelect=() => null
      const item={id:'film',kind:'Movie',title:'Filme de teste',fileId:'video',bytes:12,added:0,root:'root'}
      export const request=async (op,data)=>data.action==='catalogDrive'?{items:[item]}:{}
      window.reloads=0
      window.tokens=0
      export async function googleToken(){
        window.tokens++
        if(window.tokens===1)throw Object.assign(Error('popup'),{code:'auth/popup-closed-by-user'})
        return 'simulated'
      }
    `,
        }));
      },
    },
  ],
});
const js = outputFiles.find((x) => x.path.endsWith(".js")).text;
const css = outputFiles.find((x) => x.path.endsWith(".css")).text;
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
});
try {
  for (const width of [390, 1440]) {
    const p = await browser.newPage({
      viewport: { width, height: 750 },
      hasTouch: width === 390,
    });
    p.setDefaultTimeout(4500);
    const errors = [],
      writes = [];
    p.on("pageerror", (err) => errors.push(err.message));
    const video = {
      id: "video",
      name: "Filme.mp4",
      mimeType: "video/mp4",
      trashed: false,
      size: "12",
      version: "1",
      parents: ["root"],
      capabilities: { canTrash: true, canUntrash: true },
    };
    await p.route("**/*", async (route) => {
      const req = route.request(),
        url = new URL(req.url());
      if (url.origin === "https://test.invalid")
        return route.fulfill({
          body: "<style>" + css + "</style><main></main>",
          contentType: "text/html",
        });
      if (url.hostname !== "www.googleapis.com") return route.abort();
      const headers = {
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Headers": "Authorization,Content-Type",
        "Access-Control-Allow-Methods": "GET,PATCH,OPTIONS",
      };
      if (req.method() === "OPTIONS")
        return route.fulfill({ headers, status: 204 });
      if (req.method() === "PATCH") {
        writes.push([url.pathname, req.postDataJSON()]);
        video.trashed = req.postDataJSON().trashed;
        video.version = String(Number(video.version) + 1);
      }
      return route.fulfill({
        headers,
        json: url.pathname.endsWith("/files")
          ? {
              files: [
                video,
                {
                  ...video,
                  id: "sub",
                  name: "Filme.srt",
                  mimeType: "text/plain",
                },
              ],
            }
          : video,
      });
    });
    await p.goto("https://test.invalid");
    await p.addScriptTag({ content: js });
    const button = (name) => p.getByRole("button", { name, exact: true });
    const click = (name) =>
      width === 390 ? button(name).tap() : button(name).click();
    async function start() {
      await click("Opções de Filme de teste");
      await click("Excluir do acervo");
    }
    await start();
    await click("Cancelar");
    assert.equal(await p.evaluate(() => window.tokens), 0);
    await start();
    await click("Conferir no Google Drive");
    await p.getByText(/janela do Google foi fechada/).waitFor();
    await click("Tentar novamente");
    await button("Mover para a lixeira").waitFor();
    assert.equal(await p.locator(".dc-confirm input:checked").count(), 1);
    assert.equal(await p.locator(".dc-confirm input").count(), 2);
    assert.deepEqual(writes, []);
    await click("Mover para a lixeira");
    await p.getByText(/1 enviado/).waitFor();
    assert.equal(await button("Opções de Filme de teste").count(), 0);
    assert.deepEqual(writes, [["/drive/v3/files/video", { trashed: true }]]);
    await p.getByText(/Lixeira e histórico/).click();
    await click("Restaurar");
    await click("Conferir no Google Drive");
    await click("Confirmar restauração");
    await p.getByText(/1 restaurado/).waitFor();
    assert.deepEqual(writes, [
      ["/drive/v3/files/video", { trashed: true }],
      ["/drive/v3/files/video", { trashed: false }],
    ]);
    assert.equal(await p.evaluate(() => window.reloads), 2);
    assert.deepEqual(errors, []);
    console.log(
      "PASS",
      width,
      "cancelar, popup fechado, nova tentativa, legenda opcional, lixeira e restauração",
    );
    await p.close();
  }
} finally {
  await browser.close();
}
