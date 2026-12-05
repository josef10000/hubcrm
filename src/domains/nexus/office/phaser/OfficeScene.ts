import { drawOfficeFurniture } from "./furnitureArt";
import { officeActivity } from "./officeActivities";
import { compactAgentState, nightIntensity } from "./officePresentation";
import { paintOfficeLamps } from "./officeLighting";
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
import { propCatalog, furniture } from "../officeModel";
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
  arrivedAt: number;
  speed: number;
  turnUntil: number;
  signalUntil: number;
  hovered: boolean;
  completedUntil: number;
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
  private lamps?: Phaser.GameObjects.Graphics;
  private lampSignature = "";
  private dragging = false;
  private manualCamera = false;
  private userZoom = 1;
  private lastAuto = false;
  private lastFollow = "";
  private footprint?: Phaser.GameObjects.Graphics;
  private groupDrag = new Map<string, Point>();
  resetCamera() {
    this.manualCamera = true;
    this.userZoom = 1;
    this.cameras.main.setZoom(1).centerOn(W / 2, H / 2);
  }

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
    this.input.on(
      "wheel",
      (
        _pointer: Phaser.Input.Pointer,
        _objects: unknown[],
        _dx: number,
        dy: number,
      ) => {
        if (this.state.editing) return;
        this.manualCamera = true;
        this.userZoom = Phaser.Math.Clamp(
          this.cameras.main.zoom - dy * 0.001,
          1,
          2.8,
        );
      },
    );
    this.input.on("pointermove", (pointer: Phaser.Input.Pointer) => {
      if (!pointer.isDown || this.dragging || this.state.editing) return;
      this.manualCamera = true;
      this.cameras.main.scrollX -=
        (pointer.x - pointer.prevPosition.x) / this.cameras.main.zoom;
      this.cameras.main.scrollY -=
        (pointer.y - pointer.prevPosition.y) / this.cameras.main.zoom;
    });
    this.input.on(
      "dragstart",
      (_pointer: Phaser.Input.Pointer, object: Phaser.GameObjects.Image) => {
        this.dragging = true;
        this.groupDrag.clear();
        const ids = this.state.selectedProps?.includes(object.name)
          ? this.state.selectedProps
          : [object.name];
        for (const prop of this.state.props)
          if (ids.includes(prop.id))
            this.groupDrag.set(prop.id, {
              x: prop.x * 10 - object.x,
              y: prop.y * 6.4 - object.y,
            });
        this.footprint = this.add.graphics().setDepth(2500);
      },
    );
    this.input.on(
      "drag",
      (
        _pointer: Phaser.Input.Pointer,
        object: Phaser.GameObjects.Image,
        x: number,
        y: number,
      ) => {
        const anchor = {
          x: Phaser.Math.Clamp(Math.round(x / 12) * 12, 40, 960),
          y: Phaser.Math.Clamp(Math.round(y / 12) * 12, 120, 590),
        };
        this.footprint?.clear();
        for (const child of this.children.list) {
          if (!(child instanceof Phaser.GameObjects.Image)) continue;
          const offset = this.groupDrag.get(
            child.getData("station") ?? child.name,
          );
          if (!offset) continue;
          const px = Phaser.Math.Clamp(anchor.x + offset.x, 40, 960),
            py = Phaser.Math.Clamp(anchor.y + offset.y, 120, 590);
          child
            .setPosition(
              px + (child.getData("screenDX") ?? child.getData("offsetX") ?? 0),
              py +
                (child.getData("screenDY") ??
                  (child.getData("station") ? -17 : 0)),
            )
            .setDepth(py + 1);
          if (!child.getData("station"))
            this.footprint
              ?.lineStyle(2, 0x84e2b8, 0.9)
              .strokeRect(
                px - child.displayWidth / 2 - 12,
                py - 25,
                child.displayWidth + 24,
                62,
              );
        }
      },
    );
    this.input.on(
      "dragend",
      (_pointer: Phaser.Input.Pointer, object: Phaser.GameObjects.Image) => {
        this.dragging = false;
        const positions = this.children.list
          .filter(
            (child) =>
              this.groupDrag.has(child.name) &&
              child instanceof Phaser.GameObjects.Image,
          )
          .map((child) => {
            const image = child as Phaser.GameObjects.Image;
            return {
              id: image.name,
              x: Math.round(image.x / 20) * 2,
              y: Math.round(image.y / 12.8) * 2,
            };
          });
        this.state.move(positions);
        this.footprint?.destroy();
        this.footprint = undefined;
        this.groupDrag.clear();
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
          drawOfficeFurniture(art, prop.kind);
          art.generateTexture(texture, 82, 50);
          art.destroy();
        }
        image = this.add.image(x, y, texture);
      }
      image
        .setDisplaySize(width, (width * image.height) / image.width)
        .setDepth(y)
        .setName(prop.id)
        .setFlipX((prop.rotation ?? 0) % 360 >= 180);
      image.setAngle(prop.rotation ?? 0).setFlipX(false);
      if (this.state.editing) {
        image
          .setInteractive({ draggable: true, useHandCursor: true })
          .on("pointerdown", (pointer: Phaser.Input.Pointer) =>
            this.state.selectProp?.(prop.id, pointer.event.shiftKey),
          );
        this.input.setDraggable(image);
      }
      const shadow = this.add
        .ellipse(x + 3, y + 8, width * 0.85, 16, 0x30281e, 0.15)
        .setDepth(y - 1)
        .setData("officeProp", true);
      if (this.state.editing) shadow.setVisible(false);
      // Props remain independent scene objects so their depth follows their position.
      image.setData("officeProp", true);
      this.obstacles.push({
        x,
        y: y + 5,
        w:
          (prop.rotation ?? 0) % 180
            ? Math.min(42, image.displayHeight * 0.5)
            : width * 0.85,
        h:
          (prop.rotation ?? 0) % 180
            ? width * 0.85
            : Math.min(42, image.displayHeight * 0.5),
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
    for (const object of this.children.list) {
      if (
        !(object instanceof Phaser.GameObjects.Image) ||
        !object.getData("station")
      )
        continue;
      const prop = this.state.props.find(
        (p) => p.id === object.getData("station"),
      );
      const angle = ((prop?.rotation ?? 0) * Math.PI) / 180;
      const dx =
        (object.getData("offsetX") ?? 0) * Math.cos(angle) +
        17 * Math.sin(angle);
      const dy =
        (object.getData("offsetX") ?? 0) * Math.sin(angle) -
        17 * Math.cos(angle);
      object
        .setPosition((prop?.x ?? 50) * 10 + dx, (prop?.y ?? 50) * 6.4 + dy)
        .setAngle(prop?.rotation ?? 0)
        .setData("screenDX", dx)
        .setData("screenDY", dy);
    }
    const night = this.state.lighting === "night";
    const tint = this.add.graphics().setDepth(2000);
    if (night)
      tint
        .fillStyle(
          0x102645,
          0.2 - nightIntensity(this.state.nightBrightness ?? 75) * 0.0012,
        )
        .fillRect(0, 0, W, H);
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
        this.state.nightBrightness,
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
    for (const object of this.children.list) {
      if (object instanceof Phaser.GameObjects.Image && object.name)
        object.setTint(
          this.state.editing && this.state.selectedProps?.includes(object.name)
            ? 0xa8efd2
            : 0xffffff,
        );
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
          arrivedAt: time,
          speed: 0,
          turnUntil: 0,
          signalUntil: 0,
          hovered: false,
          completedUntil: 0,
          nextPlan: 0,
        };
        sprite.on("pointerover", () => {
          const current = this.actors.get(agent.id);
          if (current) current.hovered = true;
        });
        sprite.on("pointerout", () => {
          const current = this.actors.get(agent.id);
          if (current) current.hovered = false;
        });
        this.actors.set(agent.id, actor);
      }
      if (
        actor.agent.status !== agent.status ||
        actor.agent.task !== agent.task
      )
        actor.signalUntil = time + 9000;
      if (actor.agent.status === "working" && agent.status === "idle")
        actor.completedUntil = time + 3000;
      actor.agent = agent;
      if (
        !this.state.editing &&
        time > actor.nextPlan &&
        Math.hypot(goal.x - actor.goal.x, goal.y - actor.goal.y) > 14
      ) {
        actor.arrivedAt = 0;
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
        const direction: Dir =
          Math.abs(next.x - actor.point.x) > Math.abs(next.y - actor.point.y)
            ? next.x > actor.point.x
              ? "right"
              : "left"
            : next.y > actor.point.y
              ? "down"
              : "up";
        if (direction !== actor.facing) {
          actor.facing = direction;
          actor.turnUntil = time + 110;
        }
        const maximum =
          agent.personality === "calm"
            ? 0.04
            : agent.personality === "active"
              ? 0.065
              : 0.052;
        const braking =
          actor.route.length <= 2 ? Math.max(0.3, distance / 24) : 1;
        actor.speed = Phaser.Math.Linear(
          actor.speed,
          time < actor.turnUntil ? 0 : maximum * braking,
          0.18,
        );
        const speed = Math.min(distance, Math.min(delta, 60) * actor.speed);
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
      if (!next && !actor.arrivedAt) actor.arrivedAt = time;
      const routine = officeActivity(
        life.get(agent.id)?.label ?? "",
        time - actor.arrivedAt,
      );
      const stationary = !moving && !actor.route.length;
      const atStation = life.get(agent.id)?.label === "Na estação";
      const seated =
        agent.accessibility === "wheelchair" ||
        Boolean(seat) ||
        Boolean(life.get(agent.id)?.seated);
      const greeting =
        stationary &&
        (agent.status === "idle" || agent.status === "break") &&
        Math.floor(time / 1200) % 18 === 0 &&
        [...this.actors.values()].some(
          (other) =>
            other !== actor &&
            other.route.length > 0 &&
            Math.hypot(
              other.point.x - actor.point.x,
              other.point.y - actor.point.y,
            ) < 85,
        );
      const pose: Pose = greeting
        ? "raise_hand"
        : stationary && time < actor.completedUntil
          ? "cheer"
          : stationary && agent.status === "review"
            ? "raise_hand"
            : moving
              ? agent.accessibility === "wheelchair"
                ? "sit"
                : "walk"
              : !stationary
                ? "stand"
                : atStation && agent.status === "working"
                  ? "type"
                  : seated
                    ? "sit"
                    : routine.pose;
      const partner =
        stationary && life.get(agent.id)?.social
          ? [...this.actors.values()].find(
              (other) =>
                other !== actor &&
                Math.hypot(
                  other.point.x - actor.point.x,
                  other.point.y - actor.point.y,
                ) < 150,
            )
          : undefined;
      const dir =
        seat?.facing ??
        (pose === "type"
          ? "up"
          : partner
            ? partner.point.x > actor.point.x
              ? "right"
              : "left"
            : actor.facing);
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
      const stateBadge = compactAgentState(
        agent.status,
        actor.hovered || this.state.selectedId === agent.id,
      );
      const signal =
        time < actor.completedUntil
          ? " ✓"
          : time < actor.signalUntil &&
              agent.status !== "review" &&
              agent.status !== "blocked"
            ? " •"
            : "";
      actor.label
        .setText(
          agent.name +
            signal +
            (stateBadge.label ? "\n" + stateBadge.label : ""),
        )
        .setPosition(actor.point.x, actor.point.y + 5)
        .setDepth(actor.point.y + 11)
        .setVisible(!this.state.editing);
      actor.aid.clear().setDepth(actor.point.y + 12);
      if (!this.state.editing)
        actor.aid
          .fillStyle(stateBadge.color)
          .fillCircle(
            actor.point.x - actor.label.width / 2 - 5,
            actor.point.y + 12,
            3,
          );
      actor.aid
        .fillStyle(0x273c3b, 0.18)
        .fillEllipse(actor.point.x, actor.point.y - 1, 30, 9);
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
    if (this.state.lighting === "night") {
      const occupied = this.state.areas.map((area) =>
        [...this.actors.values()].some(
          (actor) =>
            actor.agent.status !== "offline" &&
            Math.abs(actor.point.x - area.x * 10) < 125 &&
            Math.abs(actor.point.y - area.y * 6.4) < 100,
        ),
      );
      const workingStations = this.state.props.filter(
        (prop) =>
          prop.kind === "workstation" &&
          this.state.agents.some(
            (agent) => agent.id === prop.agentId && agent.status === "working",
          ),
      );
      const signature = JSON.stringify([
        this.state.areas,
        occupied,
        this.state.nightBrightness,
        workingStations,
      ]);
      if (!this.lamps) this.lamps = this.add.graphics().setDepth(2001);
      this.lamps.setVisible(true);
      if (signature !== this.lampSignature) {
        paintOfficeLamps(
          this.lamps,
          this.state.areas,
          occupied,
          this.state.nightBrightness ?? 75,
          workingStations,
        );
        this.lampSignature = signature;
      }
    } else this.lamps?.setVisible(false);
    if (Boolean(this.state.autoCamera) !== this.lastAuto) {
      this.manualCamera = false;
      this.lastAuto = Boolean(this.state.autoCamera);
    }
    const followKey = this.state.followId ?? "";
    if (followKey !== this.lastFollow) {
      this.manualCamera = false;
      this.lastFollow = followKey;
    }
    const automatic =
      this.state.autoCamera && !this.state.editing
        ? [...this.actors.values()][
            Math.floor(time / 14000) % Math.max(1, this.actors.size)
          ]
        : undefined;
    const followed = this.actors.get(followKey) ?? automatic;
    const camera = this.cameras.main;
    camera.setZoom(
      Phaser.Math.Linear(
        camera.zoom,
        this.manualCamera ? this.userZoom : followed ? 1.45 : 1,
        this.state.reducedMotion ? 1 : 0.04,
      ),
    );
    if (!this.manualCamera) {
      const cx = followed?.point.x ?? W / 2,
        cy = followed?.point.y ?? H / 2;
      camera.scrollX = Phaser.Math.Linear(
        camera.scrollX,
        cx - W / (2 * camera.zoom),
        this.state.reducedMotion ? 1 : 0.035,
      );
      camera.scrollY = Phaser.Math.Linear(
        camera.scrollY,
        cy - H / (2 * camera.zoom),
        this.state.reducedMotion ? 1 : 0.035,
      );
    }
  }
}
