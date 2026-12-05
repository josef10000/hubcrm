import Phaser from "phaser";
import { officeAppearance } from "../../officeArt/HabblaudCharacter";
import {
  renderCharacter,
  CHAR_W,
  CHAR_H,
  POSE_DURATION,
  POSE_FRAMES,
} from "../../officeArt/art/character/render";
import type { Dir, Pose } from "../../officeArt/art/api";
import { propCatalog, furniture, statusLabel } from "../officeModel";
import type { OfficeAgent, OfficeProp } from "../officeModel";
import { officeRoute, type Point, type Obstacle } from "../officeNavigation";
import { planOfficeLife } from "../useOfficeLife";
import { conferenceSeat } from "../meetingLayout";
import type { OfficeSceneState } from "./sceneTypes";

interface Actor {
  agent: OfficeAgent;
  sprite: Phaser.GameObjects.Image;
  label: Phaser.GameObjects.Text;
  aid: Phaser.GameObjects.Graphics;
  point: Point;
  goal: Point;
  route: Point[];
  facing: Dir;
  frameKey: string;
  nextPlan: number;
}
const W = 1000,
  H = 640;
export class OfficeScene extends Phaser.Scene {
  state: OfficeSceneState;
  private actors = new Map<string, Actor>();
  private background?: Phaser.GameObjects.Container;
  private layout = "";
  private obstacles: Obstacle[] = [];
  private reservations: Point[] = [];
  private dragging = false;
  constructor(state: OfficeSceneState) {
    super("office");
    this.state = state;
  }
  preload() {
    for (const item of propCatalog)
      if (item.src) this.load.image(item.kind, item.src);
    for (const kind of [
      "bay",
      "finance",
      "content",
      "development",
      "meeting",
      "presentation",
      "lounge",
      "game",
      "kitchen",
      "private-office",
      "team-office",
    ]) {
      this.load.image(
        "room-" + kind,
        "/assets/agent-office/interiors/" + kind + ".png",
      );
    }
    this.load.image(
      "conference",
      "/assets/agent-office/interiors/conference-table.png",
    );
    this.load.image("computer", furniture + "/PC/PC_FRONT_ON_1.png");
    this.load.image(
      "chair-front",
      furniture + "/WOODEN_CHAIR/WOODEN_CHAIR_FRONT.png",
    );
  }
  create() {
    this.input.mouse?.disableContextMenu();
    this.cameras.main.setBounds(0, 0, W, H);
    this.input.on("dragstart", () => {
      this.dragging = true;
    });
    this.input.on(
      "drag",
      (
        _pointer: Phaser.Input.Pointer,
        object: Phaser.GameObjects.Image,
        x: number,
        y: number,
      ) => {
        object
          .setDepth(y)
          .setPosition(
            Phaser.Math.Clamp(x, 40, 960),
            Phaser.Math.Clamp(y, 120, 590),
          );
        for (const child of this.children.list) {
          if (
            child.getData("station") === object.name &&
            child instanceof Phaser.GameObjects.Image
          )
            child
              .setPosition(
                object.x + (child.getData("offsetX") ?? 0),
                object.y - 17,
              )
              .setDepth(object.y + 1);
        }
      },
    );
    this.input.on(
      "dragend",
      (_pointer: Phaser.Input.Pointer, object: Phaser.GameObjects.Image) => {
        this.dragging = false;
        this.state.move([
          {
            id: object.name,
            x: Math.round(object.x / 20) * 2,
            y: Math.round(object.y / 12.8) * 2,
          },
        ]);
        this.layout = "";
      },
    );
  }
  private rebuild() {
    this.background?.destroy(true);
    this.background = this.add.container(0, 0).setDepth(-10);
    const g = this.add.graphics();
    this.background.add(g);
    const color = Phaser.Display.Color.HexStringToColor(
      this.state.floorColor,
    ).color;
    g.fillStyle(color).fillRect(0, 0, W, H);
    g.lineStyle(1, 0x5d4b36, 0.17);
    for (let y = 90; y < H; y += 32) g.lineBetween(0, y, W, y);
    for (let x = 0; x < W; x += 64) g.lineBetween(x, 90, x, H);
    if (this.state.floorStyle === "carpet") {
      g.fillStyle(0xffffff, 0.08);
      for (let x = 0; x < W; x += 7)
        for (let y = 90; y < H; y += 7) g.fillRect(x, y, 2, 1);
    }
    g.fillStyle(0xd9c5a5).fillRect(0, 0, W, 75);
    g.fillStyle(0x75553e).fillRect(0, 70, W, 7);
    for (const x of [95, 730]) {
      g.fillStyle(0x514c45).fillRect(x, 13, 175, 49);
      g.fillStyle(
        this.state.lighting === "night" ? 0x283b59 : 0xaedbd6,
      ).fillRect(x + 5, 17, 165, 38);
      g.lineStyle(3, 0xece3cb).lineBetween(x + 87, 17, x + 87, 55);
    }
    this.obstacles = [{ x: 500, y: 48, w: 1000, h: 76 }];
    for (const area of this.state.areas) {
      const kind =
        (area.kind ?? "bay") === "bay" &&
        ["finance", "content", "development"].includes(area.id)
          ? area.id
          : (area.kind ?? "bay");
      this.background.add(
        this.add
          .image(area.x * 10, area.y * 6.4, "room-" + kind)
          .setDisplaySize(270, 206),
      );
      this.background.add(
        this.add.text(area.x * 10 - 115, area.y * 6.4 - 77, area.name, {
          fontFamily: "sans-serif",
          fontSize: "10px",
          color: "#344749",
          backgroundColor: "#f2ebd6",
          padding: { x: 5, y: 3 },
        }),
      );
      // Cutaway walls keep their openings traversable.
      this.obstacles.push(
        { x: area.x * 10, y: area.y * 6.4 - 72, w: 264, h: 12 },
        { x: area.x * 10 - 130, y: area.y * 6.4 + 7, w: 5, h: 151 },
        { x: area.x * 10 + 130, y: area.y * 6.4 + 7, w: 5, h: 151 },
      );
    }
    for (const prop of this.state.props) {
      const x = prop.x * 10,
        y = prop.y * 6.4;
      const width = prop.kind === "meeting-table" ? 140 : prop.size;
      const key =
        prop.kind === "meeting-table"
          ? "conference"
          : prop.kind === "workstation"
            ? "desk"
            : prop.kind;
      let image: Phaser.GameObjects.Image;
      if (this.textures.exists(key)) image = this.add.image(x, y, key);
      else {
        const texture = "custom-" + prop.kind;
        if (!this.textures.exists(texture)) {
          const art = this.make.graphics({ x: 0, y: 0 });
          art.fillStyle(0x392e29).fillRoundedRect(1, 5, 78, 43, 5);
          art
            .fillStyle(
              prop.kind === "pool-table"
                ? 0x386e57
                : prop.kind === "pouf"
                  ? 0xad7c68
                  : 0xc7c9bb,
            )
            .fillRoundedRect(0, 0, 80, 38, 5);
          art.lineStyle(3, 0x94714f).strokeRoundedRect(2, 2, 76, 34, 4);
          if (prop.kind === "stairs")
            for (let i = 0; i < 5; i++) {
              art
                .lineStyle(2, 0x715e4c)
                .lineBetween(4, 6 + i * 6, 76, 6 + i * 6);
            }
          if (prop.kind === "pool-table") {
            art.fillStyle(0xf8ebcf).fillCircle(34, 15, 2);
            art.fillStyle(0xe7bb55).fillCircle(48, 22, 2);
          }
          art.generateTexture(texture, 82, 50);
          art.destroy();
        }
        image = this.add.image(x, y, texture);
      }
      image
        .setDisplaySize(width, (width * image.height) / image.width)
        .setDepth(y)
        .setName(prop.id);
      if (this.state.editing) {
        image.setInteractive({ draggable: true, useHandCursor: true });
        this.input.setDraggable(image);
      }
      // Props remain independent scene objects so their depth follows their position.
      image.setData("officeProp", true);
      this.obstacles.push({
        x,
        y: y + 5,
        w: width * 0.85,
        h: Math.min(42, image.displayHeight * 0.5),
      });
      if (prop.kind === "workstation") {
        const computer = this.add
          .image(x, y - 17, "computer")
          .setDisplaySize(25, 38)
          .setDepth(y + 1);
        computer.setData("officeProp", true).setData("station", prop.id);
        if (prop.workstationModel === "dual-monitor") {
          computer.setX(x - 13);
          const second = this.add
            .image(x + 13, y - 17, "computer")
            .setDisplaySize(25, 38)
            .setDepth(y + 1);
          second
            .setData("officeProp", true)
            .setData("station", prop.id)
            .setData("offsetX", 13);
          computer.setData("offsetX", -13);
        }
        if (prop.workstationModel === "laptop") {
          const texture = "office-laptop";
          if (!this.textures.exists(texture)) {
            const art = this.make.graphics({ x: 0, y: 0 });
            art.fillStyle(0x303c47).fillRect(3, 0, 26, 18);
            art.fillStyle(0x85c6cd).fillRect(5, 2, 22, 13);
            art
              .fillStyle(0xc2c8c6)
              .fillTriangle(3, 18, 29, 18, 32, 26)
              .fillRect(0, 23, 32, 3);
            art.generateTexture(texture, 32, 27);
            art.destroy();
          }
          computer.setTexture(texture).setDisplaySize(29, 25);
        }
      }
    }
    const night = this.state.lighting === "night";
    const tint = this.add.graphics().setDepth(2000);
    if (night) tint.fillStyle(0x102645, 0.22).fillRect(0, 0, W, H);
    else {
      tint.fillStyle(
        this.state.lighting === "evening" ? 0xffae65 : 0xfff0b4,
        0.1,
      );
      tint.fillTriangle(100, 78, 260, 78, 380, 500);
    }
    tint.setData("officeProp", true);
    if (
      this.state.season?.toLowerCase().includes("natal") ||
      this.state.celebration
    ) {
      const decor = this.add
        .graphics()
        .setDepth(1500)
        .setData("officeProp", true);
      for (let x = 20; x < W; x += 40) {
        decor
          .fillStyle(x % 80 === 20 ? 0xe79d56 : 0xb94e55)
          .fillCircle(x, 76 + Math.sin(x) * 4, 3);
      }
    }
    for (const actor of this.actors.values()) {
      actor.route = [];
      actor.nextPlan = 0;
      actor.goal = { x: -100, y: -100 };
    }
  }
  private clearProps() {
    for (const object of [...this.children.list])
      if (object.getData("officeProp")) object.destroy();
  }
  private texture(agent: OfficeAgent, dir: Dir, pose: Pose, frame: number) {
    const key = [agent.look, agent.color, dir, pose, frame].join(":");
    if (!this.textures.exists(key)) {
      const sprite = renderCharacter({
        appearance: officeAppearance(agent.look, agent.color),
        dir,
        pose,
        frame,
        seated: pose === "sit" || pose === "type",
      });
      const canvas = document.createElement("canvas");
      canvas.width = CHAR_W;
      canvas.height = CHAR_H;
      canvas
        .getContext("2d")!
        .putImageData(new ImageData(sprite.buf.data, CHAR_W, CHAR_H), 0, 0);
      this.textures.addCanvas(key, canvas);
    }
    return key;
  }
  update(time: number, delta: number) {
    if (!this.background || !this.dragging) {
      const signature = JSON.stringify([
        this.state.props,
        this.state.areas,
        this.state.floorColor,
        this.state.lighting,
        this.state.editing,
        this.state.season,
        this.state.celebration,
      ]);
      if (signature !== this.layout) {
        this.clearProps();
        this.layout = signature;
        this.rebuild();
      }
    }
    const active = new Set(this.state.agents.map((a) => a.id));
    for (const [id, actor] of this.actors)
      if (!active.has(id)) {
        actor.sprite.destroy();
        actor.label.destroy();
        actor.aid.destroy();
        this.actors.delete(id);
      }
    const life = planOfficeLife(
      this.state.agents,
      this.state.areas,
      this.state.props,
      this.state.animated,
      Date.now(),
    );
    this.reservations = [];
    for (const agent of this.state.agents) {
      const area = this.state.areas.find((a) => a.id === agent.areaId) ?? {
        x: 50,
        y: 55,
      };
      const target = life.get(agent.id) ?? area;
      const meeting = this.state.meeting;
      const meetingArea =
        meeting && this.state.areas.find((a) => a.id === meeting.areaId);
      const seat =
        meetingArea && meeting?.participants.includes(agent.id)
          ? conferenceSeat(
              meeting.participants.indexOf(agent.id),
              meeting.participants.length,
              meetingArea,
            )
          : null;
      const goal = { x: (seat ?? target).x * 10, y: (seat ?? target).y * 6.4 };
      let actor = this.actors.get(agent.id);
      if (!actor) {
        const spawn = officeRoute(
          { x: 500, y: 600 },
          goal,
          this.obstacles,
          this.reservations,
        ).at(-1) ?? { x: 500, y: 600 };
        const sprite = this.add
          .image(spawn.x, spawn.y, this.texture(agent, "down", "stand", 0))
          .setOrigin(0.5, 0.91)
          .setScale(2);
        sprite
          .setInteractive({ useHandCursor: true })
          .on("pointerdown", () =>
            this.state.select(
              this.state.agents.find((current) => current.id === agent.id) ??
                agent,
            ),
          );
        const label = this.add
          .text(spawn.x, spawn.y + 8, agent.name, {
            fontFamily: "sans-serif",
            fontSize: "11px",
            color: "#263d40",
            backgroundColor: "#f4eedb",
            padding: { x: 4, y: 2 },
          })
          .setOrigin(0.5, 0);
        actor = {
          agent,
          sprite,
          label,
          aid: this.add.graphics(),
          point: spawn,
          goal: { x: -100, y: -100 },
          route: [],
          facing: "down",
          frameKey: "",
          nextPlan: 0,
        };
        this.actors.set(agent.id, actor);
      }
      actor.agent = agent;
      if (
        !this.state.editing &&
        time > actor.nextPlan &&
        Math.hypot(goal.x - actor.goal.x, goal.y - actor.goal.y) > 14
      ) {
        actor.goal = goal;
        actor.route = officeRoute(
          actor.point,
          goal,
          this.obstacles,
          this.reservations,
        );
        actor.nextPlan = time + 1500;
      }
      const endpoint = actor.route.at(-1) ?? actor.point;
      this.reservations.push(endpoint);
      const next = actor.route[0];
      let moving = false;
      if (next && !this.state.editing) {
        const distance = Math.hypot(
          next.x - actor.point.x,
          next.y - actor.point.y,
        );
        const speed = Math.min(distance, Math.min(delta, 60) * 0.052);
        const point = {
          x:
            actor.point.x +
            ((next.x - actor.point.x) / (distance || 1)) * speed,
          y:
            actor.point.y +
            ((next.y - actor.point.y) / (distance || 1)) * speed,
        };
        const collision = [...this.actors.values()].some(
          (other) =>
            other !== actor &&
            Math.hypot(other.point.x - point.x, other.point.y - point.y) < 32,
        );
        if (!collision) {
          actor.facing =
            Math.abs(next.x - actor.point.x) > Math.abs(next.y - actor.point.y)
              ? next.x > actor.point.x
                ? "right"
                : "left"
              : next.y > actor.point.y
                ? "down"
                : "up";
          actor.point = point;
          moving = true;
          if (distance < 2) actor.route.shift();
        } else if (time > actor.nextPlan) {
          actor.route = officeRoute(
            actor.point,
            goal,
            this.obstacles,
            [...this.actors.values()]
              .filter((a) => a !== actor)
              .map((a) => a.point),
          );
          actor.nextPlan = time + 1500;
        }
      }
      const seated =
        agent.accessibility === "wheelchair" ||
        Boolean(seat) ||
        Boolean(life.get(agent.id)?.seated);
      const pose: Pose = moving
        ? "walk"
        : agent.status === "working"
          ? "type"
          : seated
            ? "sit"
            : life.get(agent.id)?.social
              ? "talk"
              : "stand";
      const dir = seat?.facing ?? actor.facing;
      const frame = this.state.reducedMotion
        ? 0
        : Math.floor(time / POSE_DURATION[pose]) % POSE_FRAMES[pose];
      actor.sprite
        .setTexture(this.texture(agent, dir, pose, frame))
        .setPosition(actor.point.x, actor.point.y)
        .setDepth(actor.point.y + 10);
      actor.sprite.setTint(
        this.state.selectedId === agent.id ? 0xfff3c4 : 0xffffff,
      );
      actor.label
        .setText(agent.name + " · " + statusLabel[agent.status])
        .setPosition(actor.point.x, actor.point.y + 5)
        .setDepth(actor.point.y + 11)
        .setVisible(!this.state.editing);
      actor.aid.clear().setDepth(actor.point.y + 12);
      const x = actor.point.x,
        y = actor.point.y;
      if (agent.accessibility === "wheelchair") {
        actor.aid.lineStyle(4, 0x406a75).strokeCircle(x - 12, y - 6, 11);
        actor.aid.lineStyle(3, 0xb8d8d5).strokeCircle(x - 12, y - 6, 7);
        actor.aid
          .lineBetween(x - 12, y - 14, x + 6, y - 14)
          .lineBetween(x + 6, y - 14, x + 14, y + 2);
      }
      if (agent.accessibility === "cane")
        actor.aid.lineStyle(3, 0x876147).lineBetween(x + 15, y - 28, x + 12, y);
      if (agent.accessibility === "prosthesis")
        actor.aid
          .lineStyle(3, 0xa2bac0)
          .lineBetween(x + 6, y - 13, x + 6, y - 1);
      if (agent.accessibility === "hearing-aid")
        actor.aid.fillStyle(0xe1c487).fillRect(x + 12, y - 46, 4, 6);
    }
    const followed = this.actors.get(this.state.followId ?? "");
    this.cameras.main.setZoom(followed ? 1.35 : 1);
    this.cameras.main.centerOn(
      followed?.point.x ?? W / 2,
      followed?.point.y ?? H / 2,
    );
  }
}
