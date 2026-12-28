import { media as symplesSites } from "@/shared/mediaOrigins";
import type Phaser from "phaser";

// Only opt-in poster artwork, never playback URLs or profile details.
export async function playPosters(
  scene: Phaser.Scene,
  layer: Phaser.GameObjects.Container,
  stretch: number,
) {
  if (localStorage.getItem("symples-city-posters") !== "on") return;
  const response = await fetch(symplesSites.api+"/cinema/city", {
    credentials: "include",
    cache: "no-store",
  });
  if (!response.ok) return;
  const { posters } = (await response.json()) as {
    posters: { PrimaryImageFileId: string }[];
  };
  await Promise.all(
    posters.slice(0, 2).map(async (p, index) => {
      const path = p.PrimaryImageFileId.match(
        /\/[\w.-]+\.(jpg|webp|png)$/i,
      )?.[0];
      if (!path) return;
      const image = new Image();
      image.crossOrigin = "anonymous";
      image.src = "https://image.tmdb.org/t/p/w185" + path;
      await image.decode();
      if (
        !layer.active ||
        !layer.scene ||
        localStorage.getItem("symples-city-posters") !== "on"
      )
        return;
      const key = "symples-poster-" + path;
      if (!scene.textures.exists(key)) scene.textures.addImage(key, image);
      const poster = scene.add
        .image((index ? 933 : 67) * stretch, 122, key)
        .setDisplaySize(60 * stretch, 98);
      layer.add(poster);
      poster.once("destroy", () => {
        if (scene.textures?.exists(key)) scene.textures.remove(key);
      });
    }),
  );
}
