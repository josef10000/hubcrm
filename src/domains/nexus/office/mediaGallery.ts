import { hubMotion } from '@shared/motion/hubMotion';
import type Phaser from "phaser";
import { studioFrames } from "./mediaStudios";
type Art = {
  play: HTMLImageElement[];
  music: HTMLImageElement[];
  logos: HTMLImageElement[];
};
const empty: HTMLImageElement[] = [];
let gallery: Art = { play: empty, music: empty, logos: [] };
let nextCheck = 0,
  revision = 0,
  loaded = false,
  enabled = false,
  loading = false;
async function decode(url: string) {
  const image = new Image();
  image.crossOrigin = "anonymous";
  image.src = url;
  await image.decode();
  return image;
}
async function images(urls: string[]) {
  const results = await Promise.allSettled(urls.map(decode));
  return results.flatMap((r) => (r.status === "fulfilled" ? [r.value] : []));
}
let sameUser: (() => boolean) | undefined;
function reset() {
  if (gallery.play.length || gallery.music.length) {
    gallery = { ...gallery, play: [], music: [] };
    revision++;
  }
  nextCheck = 0;
  sameUser = undefined;
}
async function load() {
  if (loading) return;
  loading = true;
  try {
    const { request } = await import("../../media/mediaSession");
    const { auth } = await import("@/lib/authClient");
    await auth.authStateReady();
    const owner = auth.currentUser;
    const matches = () => !!owner && auth.currentUser === owner;
    const { films, albums } = await request<{
      films: string[];
      albums: string[];
    }>("music", { action: "cityGallery" });
    const [play, music] = await Promise.all([
      images(
        films.flatMap((s) => {
          const path = s.match(/\/[\w.-]+\.(jpg|webp|png)$/i)?.[0];
          return path ? ["https://image.tmdb.org/t/p/w185" + path] : [];
        }),
      ),
      images(
        albums
          .filter((s) => s.startsWith("/9j/"))
          .map((s) => "data:image/jpeg;base64," + s),
      ),
    ]);
    if (enabled && matches()) {
      sameUser = matches;
      gallery = { ...gallery, play, music };
      revision++;
    }
  } catch {
    reset();
    nextCheck = Date.now() + 60000;
  } finally {
    loading = false;
  }
}
export function artwork() {
  if (!loaded && typeof Image !== "undefined") {
    loaded = true;
    const invalidate = () => {
      enabled = false;
      reset();
    };
    window.addEventListener("storage", (e) => {
      if (e.key === "symples-city-posters") invalidate();
    });
    window.addEventListener("city-art-changed", invalidate);
    ["play", "music"].forEach(
      (app, i) =>
        void decode("/symples-" + app + "-studio.svg")
          .then((img) => {
            gallery.logos[i] = img;
            revision++;
          })
          .catch(() => {}),
    );
  }
  return gallery;
}
export function galleryVersion() {
  artwork();
  if (sameUser && !sameUser()) reset();
  const now = Date.now();
  if (now >= nextCheck && typeof document !== "undefined" && !document.hidden) {
    nextCheck = now + 300000;
    try {
      enabled = localStorage.getItem("symples-city-posters") === "on";
    } catch {
      enabled = false;
    }
    if (enabled) void load();
    else {
      gallery = { ...gallery, play: [], music: [] };
      revision++;
    }
  }
  return revision;
}
export function studioDisplay(
  scene: Phaser.Scene,
  layer: Phaser.GameObjects.Container,
  stretch: number,
  key: string,
) {
  const isMusic = ["musicStudio", "studio", "music"].includes(key);
  if (!isMusic && !["playStudio", "cinema", "openCinema"].includes(key)) return;
  const studio = key.endsWith("Studio");
  let last = -1,
    frame = -1;
  const panel = scene.add.container(0, 0).setScale(stretch, 1);
  layer.add(panel);
  const keys: string[] = [];
  function clear() {
    if (panel.scene) {
      if (panel.list?.length) scene.tweens?.killTweensOf(panel.list);
      panel.removeAll(true);
    }
    for (const name of keys.splice(0))
      if (scene.textures?.exists(name)) scene.textures.remove(name);
  }
  function image(
    img: HTMLImageElement | undefined,
    x: number,
    y: number,
    w: number,
    h: number,
  ) {
    if (!img) return;
    const name = "studio-" + key + "-" + keys.length;
    if (!scene.textures.exists(name)) scene.textures.addImage(name, img);
    keys.push(name);
    const cover = scene.add.image(x, y, name).setOrigin(0).setDisplaySize(w, h);
    panel.add(cover);
    const ui = hubMotion();
    if (w >= 60 && ui && !ui.light() && scene.tweens) {
      cover.setAlpha(0).setY(y + 5);
      scene.tweens.add({targets:cover, alpha:1, y, duration:400, delay:keys.length*44,
        ease:(v:number) => ui.value('enter',v)});
    }
  }
  function refresh() {
    const v = galleryVersion(),
      slot = Math.floor(Date.now() / 30000);
    if (v === last && slot === frame) return;
    last = v;
    frame = slot;
    clear();
    const art = artwork(),
      pics = isMusic ? art.music : art.play;
    if (studio) {
      image(art.logos[+isMusic], 365, 9, 38, 38);
      studioFrames.forEach((x, i) =>
        image(
          i < pics.length ? pics[(slot + i) % pics.length] : undefined,
          x,
          isMusic ? 91 : 72,
          80,
          isMusic ? 80 : 120,
        ),
      );
    } else {
      const y = key === "cinema" ? 14 : 22;
      const label = scene.add
        .text(500, y, isMusic ? "Symples Music" : "Symples Play", {
          font: "bold 17px sans-serif",
          color: "#fff5ed",
          backgroundColor: "#171321",
          padding: { left: 36, right: 12, top: 5, bottom: 5 },
        })
        .setOrigin(0.5, 0);
      panel.add(label);
      image(art.logos[+isMusic], 504 - label.width / 2, y + 2, 24, 24);
      if (key === "cinema")
        for (const i of [0, 1])
          image(
            i < pics.length ? pics[(slot + i) % pics.length] : undefined,
            i ? 903 : 37,
            73,
            60,
            98,
          );
    }
  }
  refresh();
  const timer = scene.time.addEvent({
    delay: 1000,
    loop: true,
    callback: refresh,
  });
  layer.once("destroy", () => {
    timer.remove();
    clear();
  });
}
