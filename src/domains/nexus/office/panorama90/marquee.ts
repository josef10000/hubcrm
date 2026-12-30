import { artwork } from "../mediaGallery";
import { printArt } from "../mediaStudios";
type Pen = CanvasRenderingContext2D;
function sign(c: Pen, music: boolean, night: number, width: number) {
  const icon = artwork().logos[+music];
  c.fillStyle = "#1a172a";
  c.fillRect(0, 0, width, 14);
  c.fillStyle = music ? "#ff6faf" : "#ff9a62";
  c.fillRect(0, 13, width, 1);
  if (icon) c.drawImage(icon, 1, 1, 12, 12);
  c.fillStyle = "#fff7e2";
  c.font = "900 8px sans-serif";
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.shadowColor = music ? "#ff5297" : "#ff942e";
  c.shadowBlur = night * 5;
  c.fillText(
    music ? "Symples Music" : "Symples Play",
    width / 2 + 6,
    7,
    width - 16,
  );
  c.shadowBlur = 0;
}
function card(c: Pen, music: boolean, x: number, y: number, i: number) {
  const posters = music ? artwork().music : artwork().play,
    h = music ? 13 : 18;
  const img = posters[(Math.floor(Date.now() / 60000) + i) % posters.length];
  c.fillStyle = "#150e20";
  c.fillRect(x - 2, y - 2, 16, h + 4);
  c.fillStyle = music ? "#ff87b8" : "#ffd17e";
  c.fillRect(x - 1, y - 1, 14, h + 2);
  if (img) c.drawImage(img, x, y, 12, h);
  else printArt(c, x, y, 12, h, i);
}
export function marquee(c: Pen, kind: string, night: number, seed: number) {
  const music = kind === "studio";
  if (!music && kind !== "cinema" && kind !== "theater") return;
  c.save();
  c.translate(-63, -2.55);
  c.transform(1, 0.51, 0, 1, 0, 0);
  c.save();
  c.translate(-1, music ? -66 : kind === "theater" ? -55 : -59);
  sign(c, music, night, 70);
  c.restore();
  if (kind === "cinema") {
    c.fillStyle = "#291524";
    c.fillRect(3, -42, 62, 11);
    c.fillStyle = "#ffe9a4";
    c.font = "bold 7px sans-serif";
    c.textAlign = "center";
    c.fillText("EM CARTAZ", 34, -34);
    for (let i = 4; i < 65; i += 4) c.fillRect(i, -42, 1.5, 1.5);
    c.fillStyle = "#ac2947";
    c.fillRect(26, -2, 16, 5);
  }
  for (const x of [5, 51])
    card(c, music, x, music ? -18 : -21, x === 5 ? 0 : 1);
  c.restore();
  c.save();
  c.translate(5, 32.13);
  c.transform(1, -0.51, 0, 1, 0, 0);
  c.fillStyle = "#20182a";
  c.fillRect(1, -32, 54, 26);
  if (music) {
    c.fillStyle = "#5e3357";
    c.beginPath();
    c.arc(14, -19, 11, 0, 7);
    c.fill();
    c.fillStyle = "#0e0c1d";
    c.beginPath();
    c.arc(14, -19, 9, 0, 7);
    c.fill();
    c.fillStyle = "#ff649b";
    c.fillRect(12, -21, 4, 4);
    c.fillStyle = "#ffeaf2";
    c.textAlign = "center";
    c.font = "bold 6px sans-serif";
    c.fillText(seed % 2 ? "VINIL" : "KARAOKÊ", 40, -17, 26);
  } else for (let i = 0; i < 3; i++) card(c, false, 4 + i * 18, -28, i + 2);
  c.restore();
}
export function streetMedia(
  c: Pen,
  kind: string,
  seed: number,
  night: number,
  time: number,
) {
  if (kind === "studio") {
    c.save();
    c.translate(5, 32.13);
    c.transform(1, -0.51, 0, 1, 0, 0);
    c.fillStyle = "#fff3d9";
    c.fillRect(13 + 7 * Math.cos(time * 2), -20 + 7 * Math.sin(time * 2), 2, 2);
    for (let i = 0; i < 9; i++) {
      c.fillStyle = i % 2 ? "#ec5da2" : "#98ebdf";
      c.fillRect(27 + i * 3, -9, 2, -2 - 4 * Math.abs(Math.sin(time * 4 + i)));
    }
    c.restore();
  }
  if (kind === "openCinema") {
    c.save();
    c.translate(-32, -64);
    sign(c, false, night, 64);
    c.restore();
  }
  if (kind !== "plaza") return;
  c.save();
  c.translate(-32, -63);
  c.fillStyle = "#2e2439";
  for (const x of [4, 57]) c.fillRect(x, 12, 3, 33);
  if (seed === 31) {
    c.fillStyle = "#271a34";
    c.fillRect(0, 0, 64, 31);
    c.fillStyle = "#fff0cd";
    c.font = "900 7px sans-serif";
    c.textAlign = "center";
    c.fillText("FESTIVAL SYMPLES", 32, 9, 60);
    for (let i = 0; i < 2; i++) {
      const img = artwork().logos[i];
      if (img) c.drawImage(img, 17 + i * 17, 12, 14, 14);
    }
    for (let i = 0; i < 14; i++) {
      c.fillStyle = i % 2 ? "#fe739f" : "#ffa24c";
      c.fillRect(4 + i * 4, 29, 2, -1 - 3 * Math.abs(Math.cos(time * 3 + i)));
    }
  } else {
    const music = seed === 41;
    sign(c, music, night, 64);
    c.fillStyle = "#191427";
    c.fillRect(0, 14, 64, 25);
    for (let i = 0; i < 3; i++) card(c, music, 7 + i * 19, music ? 20 : 17, i);
  }
  c.restore();
}
