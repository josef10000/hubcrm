import {playPosters} from "./playPosters";
import {currentCue,venueCue} from '../world12/media16';
import {finishFloor,venuePose,handoff} from './craft15';
import {tableService} from "./tableService";
import {Matches} from './matches';
import {paintPetWalk} from './petMotion';
import {swimFrame,swimWake} from './swimming';
import {renderRound} from './rounds16';
import {serviceTeam} from './serviceTeam';
import {addWallShadows} from './wallShadows';
import { receptionTeam } from './receptionTeam';
import {floorDetails,stationGesture} from './floorDetails';
import {RoomVisits} from '../roomVisits';
import {venueOf} from '../lifeFloors';
import {CafeVisits,sip} from '../cafeVisit';
import {faceHidden, footShadow, paintContact, propGeometry, roomScale} from "./officeDepth80";
import {staffErrands,staffSocial,staffPace} from '../social70';
import {solidWall,glassWall,sharedBench,drawBench} from './glass70';
import { paintFurnitureShadow, type FurnitureShadow } from "./furnitureShadow";
import {kitKey,kits,type FloorKit} from '../floorKit';
import {campusOf,campusWalls,type CampusKey} from '../campus';
import {drawCampus,animateCampus} from './campusArt';
import {drawVenueScenery} from './venueScenery';
import {isMuseum,exhibits,museumWalls} from '../museumFloor';
import {drawMuseum,showcase} from './museumArt';
import { venueArt, venueTexture } from "./venueArt";
import { CommonsVisits } from "../commonsVisits";
import {
  isGym,
  isCommonsFloor,
  isAmenity,
  amenitySize,
  amenityObstacle,
  commonsWalls,
} from "../commonsFloor";
import { drawCommons, drawAmenity } from "./commonsArt";
import { isAccess, landing, LiftTraffic } from "./liftTraffic";
import { outdoorKey } from '../outside45';
import {trackPoint} from '../urban45';
import {outdoorAttire,outdoorPose,outdoorGesture} from './outdoorActor45';
import {paintOutdoor} from './outdoorWeather45';
import { paintGate,paintLift } from "./liftArt";
import { cabinet, gameCarpet, machineDisplay } from "./arcadeArt";
import { isGamesFloor } from "../gamesFloor";
import { paintSky, sunlight } from "./sky";
import { roomPlan, advanceDoor, opening } from "./officePlan";
import { paintDoor } from "./doors";
import { paintStation } from "./stationMotion";
import { officeViewport } from "./panorama";
import { drawRoom } from "./roomArt";
import { drawHall, animateHall } from "./hall";
import { drawStation, drawConference, drawOfficeFurniture } from "./furnitureArt";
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
import { storyCat, storyBeat, meetInPerson, companionPace, heading, manner, passingGreeting, typingFrame } from "./characterMotion";
import { paintActivity } from "./activityEffects";
import { objectAccent } from "./soundscape";
import type { Facing, Pose, CharacterFrameRequest, HeldItem } from "../../officeArt/art/api";
import { propCatalog } from "../officeModel";
import type { OfficeAgent, OfficeProp } from "../officeModel";
import { officeSpot, officeRoute, type Point, type Obstacle } from "../officeNavigation";
import { planOfficeLife } from "../useOfficeLife";
import { conferenceSeat } from "../meetingLayout";
import type { OfficeSceneState } from "./sceneTypes";

interface Actor {
  agent: OfficeAgent;
  sprite: Phaser.GameObjects.Image;
  label?: Phaser.GameObjects.Text;
  aid: Phaser.GameObjects.Graphics;
  point: Point;
  goal: Point;
  route: Point[];
  facing: Facing;
  stride: number;
  sit: number;
  shadow: Phaser.GameObjects.Graphics;
  arrivedAt: number;
  speed: number;
  turnUntil: number;
  signalUntil: number;
  profileUntil?:number;
  hovered: boolean;
  wave?: { facing: Facing; start: number };
  completedUntil: number;
  nextPlan: number;
  arriving: boolean;
  lap?:{index:number;elapsed:number};
}
const W = 1000,
  H = 640;
import {Friends35} from './friends35'
export class OfficeScene extends Phaser.Scene {
  private friends35=new Friends35()
  viewport = officeViewport(W, H);
  state: OfficeSceneState;
  private reunion?: {key:string;left:Point;right:Point;metAt?:number};
  private shotStart=0;
  private actors = new Map<string, Actor>();
  private background?: Phaser.GameObjects.Container;
  private kit?:FloorKit;
  private activityKey?:string;
  private get dedicatedSky(){
    return this.activityKey==='cinema'||this.activityKey==='observatory';
  }
  private get closedWall(){
    return this.campus==='garage'||['servers','nap','music','bowling'].includes(this.activityKey??'')||
      /^life-(spa|studio)-/.test(this.state.areas[0]?.id??'')||isGamesFloor(this.state.areas);
  }
  private get exterior(){ return !!outdoorKey(this.state.areas); }
  private sceneryObjects:Array<{image:Phaser.GameObjects.Image; w:number; h:number}>=[];
  private lastCue='off';
  private lastAnimation=-1;
  private campus?: CampusKey;
  private lobby: ReturnType<typeof receptionTeam> = [];
  private overlay?: Phaser.GameObjects.Graphics;
  private lastState?: OfficeSceneState;
  private lastWidth = 0;
  private cutaways: Array<Obstacle & {wall:Phaser.GameObjects.Graphics}>=[];
  private layout = "";
  private art?: Record<string, HTMLImageElement>;
  private obstacles: Obstacle[] = [];
  private reservations: Point[] = [];
  private lamps?: Phaser.GameObjects.Graphics;
  private lampSignature = "";
  private machines: Array<{ graphic: Phaser.GameObjects.Graphics; image: Phaser.GameObjects.Image }> = [];
  private machineTick = -1;
  private acousticWalls:Obstacle[]=[];
  private doors: Array<Point & { open: number; until: number; graphic: Phaser.GameObjects.Graphics }> = [];
  private stations: Array<{
    prop: OfficeProp;
    role: string;
    image: Phaser.GameObjects.Image;
    graphic: Phaser.GameObjects.Graphics;
    amount: number;
    lastPaint?: string;
  }> = [];
  private suites=new Map<string,ReturnType<typeof roomPlan>>();
  private plaques: Phaser.GameObjects.Text[] = [];
  private dragging = false;
  private manualCamera = false;
  private userZoom = 1;
  private lastAuto = false;
  private lastFollow = "";
  private cameraKey?: string;
  private viewedFloor?: string;
  private visits = new CommonsVisits();
  private traffic = new LiftTraffic();
  private entrance: Point | null = null;
  private shutters?: Phaser.GameObjects.Graphics;
  private removeActor(id: string) {
    const actor = this.actors.get(id);
    if (!actor) return;
    actor.sprite.destroy();
    actor.label?.destroy();
    actor.aid.destroy();
    actor.shadow.destroy();
    this.actors.delete(id);
    this.carried.delete(id);
    this.state.registry?.release(id, this);
  }
  private footprint?: Phaser.GameObjects.Graphics;
  private groupDrag = new Map<string, Point>();
  resetCamera() {
    this.manualCamera = true;
    this.userZoom = 1;
    this.cameras.main.setZoom(1).centerOn(this.viewport.worldWidth / 2, H / 2);
  }

  constructor(state: OfficeSceneState) {
    super("office");
    this.state = state;
  }
  preload() {
    this.load.svg('office-hub-mark','/hub-central.svg',{width:96,height:96});
    for (const item of propCatalog) if (item.src) this.load.image(item.kind, item.src);
  }
  private sky?: Phaser.Textures.CanvasTexture;
  private nextSky = 0;
  private tint?: Phaser.GameObjects.Graphics;
  private sun = sunlight(Date.now(), "auto");
  private shadows: FurnitureShadow[] = [];
  private paintDaylight(time: number) {
    if (!this.sky || !this.tint || time < this.nextSky) return;
    const now = Date.now();
    const { lighting, weather, reducedMotion, nightBrightness } = this.state;
    const rain = weather?.rain;
    this.nextSky = time + (reducedMotion ? 1000 : rain ? 65 : 150);
    this.sun = sunlight(now, lighting, weather);
    if(!this.dedicatedSky&&!this.closedWall)paintSky(this.sky.context, this.sun, now, !!rain, weather?.clouds ?? 0.2, reducedMotion,!this.exterior,!this.exterior);
    const { daylight, gold, shadow } = this.sun;
    const strength = daylight * (rain ? 0.08 : 1 - (weather?.clouds ?? 0.2) * 0.84);
    const tint = this.tint.clear();
    tint
      .fillStyle(0x102645, (1 - daylight) * (0.32 - nightIntensity(nightBrightness ?? 75) * 0.0012))
      .fillRect(0, 0, this.viewport.worldWidth, H);
    tint.fillStyle(0xff9953, gold * 0.13).fillRect(0, 0, this.viewport.worldWidth, H);
    for (const s of this.shadows) {
      paintFurnitureShadow(s, shadow, strength);
    }
    if (this.state.editing) return;
    // Only the corridor touches the glazed exterior. End reflections at the sill.
    if (this.exterior || this.closedWall||this.dedicatedSky) return;
    for(let x=18;x<this.viewport.worldWidth-50;x+=76){
      for(let row=0;row<4;row++){
        tint.fillStyle(0xfff1ce,strength*(.14-row*.025))
          .fillRect(x+row*shadow*3,68+row*4,40-row*5,2);
      }
    }
  }
  private atmosphere?: Phaser.GameObjects.Graphics;
  zoomBy(delta: number) {
    this.userZoom = Phaser.Math.Clamp(
      (this.manualCamera ? this.userZoom : this.cameras.main.zoom) + delta,
      1,
      2.8,
    );
    this.manualCamera = true;
  }
  create() {
    const clearRegistry = () => this.state.registry?.clear(this);
    this.events.once("shutdown", clearRegistry);
    this.events.once("destroy", clearRegistry);
    this.atmosphere = this.add.graphics().setDepth(1900);
    this.events.on("update", (time: number) => {
      if(this.campus && this.overlay)animateCampus(this.overlay.clear(),this.campus,this.state.reducedMotion?0:time);
      if(this.exterior && this.atmosphere){
        paintOutdoor(this.atmosphere,this.state,time,this.viewport.stretch,this.sun.daylight,this.sun.shadow);
        return;
      }
      if(this.closedWall||this.dedicatedSky){this.atmosphere?.clear();return;}
      if (this.atmosphere) animateHall(this.atmosphere, this.state, time, this.viewport.stretch);
    });
    this.input.enabled = !this.state.watchOnly;
    if (this.input.enabled) this.input.mouse?.disableContextMenu();
    this.cameras.main.setBounds(0, 0, this.viewport.worldWidth, H);
    this.input.on("wheel", (_pointer: Phaser.Input.Pointer, _objects: unknown[], _dx: number, dy: number) => {
      if (this.state.editing) return;
      this.manualCamera = true;
      this.userZoom = Phaser.Math.Clamp(this.cameras.main.zoom - dy * 0.001, 1, 2.8);
    });
    this.input.on("pointermove", (pointer: Phaser.Input.Pointer) => {
      if (!pointer.isDown || this.dragging || this.state.editing) return;
      this.manualCamera = true;
      this.cameras.main.scrollX -= (pointer.x - pointer.prevPosition.x) / this.cameras.main.zoom;
      this.cameras.main.scrollY -= (pointer.y - pointer.prevPosition.y) / this.cameras.main.zoom;
    });
    this.input.on("dragstart", (pointer: Phaser.Input.Pointer, object: Phaser.GameObjects.Image) => {
      if (pointer.event.target !== this.game.canvas) return;
      this.dragging = true;
      this.groupDrag.clear();
      const ids = this.state.selectedProps?.includes(object.name) ? this.state.selectedProps : [object.name];
      for (const prop of this.state.props)
        if (ids.includes(prop.id))
          this.groupDrag.set(prop.id, {
            x: prop.x * 10 - object.x / this.viewport.stretch,
            y: prop.y * 6.4 - object.y,
          });
      this.footprint = this.add.graphics().setDepth(2500);
    });
    this.input.on(
      "drag",
      (_pointer: Phaser.Input.Pointer, object: Phaser.GameObjects.Image, x: number, y: number) => {
        if (!this.dragging) return;
        const anchor = {
          x: Phaser.Math.Clamp(Math.round(x / this.viewport.stretch / 12) * 12, 40, 960),
          y: Phaser.Math.Clamp(Math.round(y / 12) * 12, 120, 590),
        };
        this.footprint?.clear();
        for (const child of this.children.list) {
          if (!(child instanceof Phaser.GameObjects.Image)) continue;
          const offset = this.groupDrag.get(child.getData("station") ?? child.name);
          if (!offset) continue;
          const px = Phaser.Math.Clamp(anchor.x + offset.x, 40, 960),
            py = Phaser.Math.Clamp(anchor.y + offset.y, 120, 590);
          child
            .setPosition(
              px * this.viewport.stretch + (child.getData("screenDX") ?? child.getData("offsetX") ?? 0),
              py + (child.getData("screenDY") ?? (child.getData("station") ? -17 : 0)),
            )
            .setDepth(py + 1);
          if (!child.getData("station"))
            this.footprint
              ?.lineStyle(2, 0x84e2b8, 0.9)
              .strokeRect(
                px * this.viewport.stretch - child.displayWidth / 2 - 12,
                py - 25,
                child.displayWidth + 24,
                62,
              );
        }
      },
    );
    this.input.on("dragend", (_pointer: Phaser.Input.Pointer, object: Phaser.GameObjects.Image) => {
      if (!this.dragging) return;
      this.dragging = false;
      const positions = this.children.list
        .filter((child) => this.groupDrag.has(child.name) && child instanceof Phaser.GameObjects.Image)
        .map((child) => {
          const image = child as Phaser.GameObjects.Image;
          return {
            id: image.name,
            x: Math.round(image.x / this.viewport.stretch / 20) * 2,
            y: Math.round(image.y / 12.8) * 2,
          };
        });
      this.state.move(positions);
      this.footprint?.destroy();
      this.footprint = undefined;
      this.groupDrag.clear();
      this.layout = "";
    });
  }
  private rebuild() {
    this.sun = sunlight(Date.now(), this.state.lighting, this.state.weather);
    this.background?.destroy(true);
    this.plaques = [];
    this.suites.clear();
    this.sceneryObjects=[];
    this.machines = [];
    this.machineTick = -1;
    this.doors = [];
    this.acousticWalls=[];
    this.stations = [];
    this.background = this.add.container(0, 0).setDepth(-10);
    const hall = "office-hall";
    if (this.textures.exists(hall)) this.textures.remove(hall);
    const base = document.createElement("canvas");
    const { worldWidth, stretch } = this.viewport;
    const camera = this.cameras.main;
    const offset = camera.scrollX / (camera.getBounds().width || W);
    camera.setBounds(0, 0, worldWidth, H);
    camera.scrollX = this.manualCamera ? offset * worldWidth : (worldWidth - camera.width) / 2;
    base.width = worldWidth;
    base.height = H;
    if(!this.exterior)drawHall(base.getContext("2d")!, this.state);
    const games = isGamesFloor(this.state.areas);
    const commons = isCommonsFloor(this.state.areas);
    if (commons) drawCommons(base.getContext("2d")!, stretch, isGym(this.state.areas), !this.state.watchOnly);
    if (games) gameCarpet(base.getContext("2d")!, this.state.floorColor);
    const ctx=base.getContext('2d')!;
    this.activityKey=kitKey(this.state.areas);
    this.kit=this.activityKey?kits[this.activityKey]:undefined;
    this.lastAnimation=-1;
    const campus=this.campus=campusOf(this.state.areas);
    const gallery=isMuseum(this.state.areas);
    ctx.save();
    ctx.scale(stretch,1);
    this.kit?.draw(ctx);
    if(this.closedWall&&campus!=='garage'){
      const tile=this.state.areas[0]?.id.startsWith('life-spa-');
      ctx.fillStyle=tile?'#3c6874':'#202537';ctx.fillRect(0,0,1000,76);
      for(let x=0;x<1000;x+=25){
        ctx.fillStyle=tile?'#74999f':'#353b51';ctx.fillRect(x,5,23,62);
        ctx.fillStyle='#141a2966';ctx.fillRect(x+20,5,3,62);
      }
      for(let x=50;x<1000;x+=150){
        ctx.fillStyle='#151e30';ctx.fillRect(x-28,18,56,13);
        ctx.fillStyle=tile?'#c1f6ff':'#ffdb99';ctx.fillRect(x-24,22,48,5);
        ctx.fillStyle='#ffeaba19';ctx.fillRect(x-24,27,48,39);
      }
    }
    if(campus)drawCampus(ctx,campus);
    if(gallery)drawMuseum(ctx);
    const scenery=this.activityKey==="cinema"?[]:drawVenueScenery(ctx,this.state.areas,this.state.props);
    const roomKey=this.activityKey??campus??venueOf(this.state.areas[0])??'';
    floorDetails(ctx,roomKey);
    finishFloor(ctx,roomKey,this.kit);
    ctx.restore();
    this.overlay=(campus||this.kit)?this.add.graphics().setScale(stretch,1).setDepth(-2).setData('officeProp',true):undefined;
    this.cutaways=[];
    this.textures.addCanvas(hall, base);
    this.shadows = [];
    this.nextSky = 0;
    this.sky ??= this.textures.createCanvas("shared-city", 1400, 60)!;
    if(!this.dedicatedSky&&!this.closedWall)this.background.add(this.add.image(0, this.exterior?0:5, "shared-city").setOrigin(0).setDisplaySize(worldWidth,this.exterior?76:59));
    this.background.add(this.add.image(0, 0, hall).setOrigin(0));
    this.obstacles = [
      games || commons ? { x: 500, y: 66, w: 1000, h: 132 } : { x: 500, y: 48, w: 1000, h: 76 },
    ];
    this.obstacles.push(...scenery);
    if(this.kit)this.obstacles.push(...this.kit.walls);
    if(this.activityKey==='cinema'&&this.kit){
      void playPosters(this,this.background,stretch).catch(()=>{});
      // Near edges sit in front of seated visitors, behind people in the next aisle.
      const backs=new Map<number,Phaser.GameObjects.Graphics>();
      const width=Math.max(.72*stretch,1);
      for(const seat of this.kit.stations){
        const row=Math.round(seat.y/74);
        let layer=backs.get(row);
        if(!layer){
          layer=this.add.graphics().setDepth(seat.y+18).setData('officeProp',true);
          backs.set(row,layer);
        }
        const x=seat.x*stretch,y=seat.y+6;
        layer.fillStyle(0x100f20).fillRect(x-17*width,y,34*width,18)
          .fillStyle(row%2?0x842037:0x99233d).fillRect(x-15*width,y+2,30*width,14)
          .fillStyle(0xea5357).fillRect(x-13*width,y+2,26*width,2)
          .fillStyle(0x55142b).fillRect(x-13*width,y+13,26*width,3)
          .fillStyle(0xdfa961).fillRect(x-4*width,y+7,8*width,3);
      }
    }
    if(campus)this.obstacles.push(...campusWalls(campus));
    if(campus==='reception'){
      this.lobby=receptionTeam(this,stretch,request=>this.texture(request));
      if(this.textures.exists('office-hub-mark')){
        for(const [x,y,size] of [[493,183,68],[243,224,21]]){
          this.add.image(x*stretch,y,'office-hub-mark').setDisplaySize(size,size)
            .setDepth(-1).setData('officeProp',true);
        }
      }
    }
    if(gallery){
      this.obstacles.push(...museumWalls);
      exhibits.forEach(([x,y],index)=>{
        const achieved=this.state.unlocked?.[index];
        const key='museum-case-'+index+'-'+String(achieved);
        if(!this.textures.exists(key))this.textures.addCanvas(key,showcase(index,achieved));
        const display=this.add.image(x*stretch,y+24,key).setOrigin(.5,1).setDepth(y+18)
          .setData('officeProp',true).setScale(Math.min(1.16,Math.sqrt(stretch)),1);
        if(!this.state.watchOnly && this.state.onExhibit && !this.state.editing){
          display.setInteractive({useHandCursor:true})
            .on('pointerover',()=>display.setTint(0xffefbf))
            .on('pointerout',()=>display.clearTint())
            .on('pointerup',(pointer:Phaser.Input.Pointer)=>{
              if(pointer.event.target===this.game.canvas && !this.state.editing)this.state.onExhibit?.(index);
            });
        }
      });
    }
    if (commons && !isGym(this.state.areas)) this.obstacles.push(...commonsWalls);
    for (const area of this.state.areas) {
      if (this.exterior || area.openPlan) continue;
      const x = Math.round(area.x * 10),
        y = Math.round(area.y * 6.4);
      const night = this.sun.daylight < 0.25;
      const plan = roomPlan(area, this.state.areas);
      this.suites.set(area.id,plan);
      const { kind, facade } = plan;
      const washroom = kind==="kitchen" && area.id.startsWith("life-spa-");
      const theme=venueOf(area);
      const roomKey = ["suite", kind, theme, washroom, night, plan.lower, plan.width].join("-");
      const roomWidth = Math.round(plan.width * stretch);
      if (this.textures.exists(roomKey) && this.textures.get(roomKey).getSourceImage().width !== roomWidth)
        this.textures.remove(roomKey);
      if (!this.textures.exists(roomKey)) {
        const canvas = document.createElement("canvas");
        canvas.width = roomWidth;
        canvas.height = 206;
        drawRoom(canvas.getContext("2d")!, kind, night, plan.lower, Math.round(opening * stretch), {
          left: Math.round(facade.left * stretch),
          right: Math.round(facade.right * stretch),
          depth: facade.depth, inset: facade.inset,
        }, washroom,theme);
        this.textures.addCanvas(roomKey, canvas);
      }
      this.background.add(this.add.image(x * stretch, y, roomKey));
      if (!this.state.watchOnly) {
        const plaque = this.add
          .text(x * stretch, y - 102, area.name.slice(0, 26), {
            fontFamily: "system-ui",
            fontStyle: "bold",
            fontSize: this.viewport.labelSize + "px",
            color: "#fff3d7",
            backgroundColor: "#25343c",
            padding: { x: 9, y: 3 },
          })
          .setOrigin(0.5, 0.5);
        this.background.add(plaque);
        this.plaques.push(plaque);
      }
      this.obstacles.push(...plan.walls);
      this.acousticWalls.push(...plan.walls);
      if(!this.state.editing)addWallShadows(this,this.shadows,plan.walls,stretch,kind);
      const bench=sharedBench(area,this.state.props);
      if(bench){
        this.obstacles.push(bench);
        drawBench(this.add.graphics().setPosition(bench.x*stretch,bench.y)
          .setDepth(bench.y-2).setData('officeProp',true),Math.round(bench.w*stretch));
      }
      // A raised wall follows each solid front segment, leaving the actual door clear.
      for(const edge of plan.walls.filter(w=>w.h===14 && w.w>8)){
        const wall=this.add.graphics().setData('officeProp',true).setDepth(edge.y+10)
          .setPosition(Math.round((edge.x-edge.w/2)*stretch),edge.y);
        const width=Math.round(edge.w*stretch);
        if(width>=15 && ['meeting','finance','development','team-office','content','bay','presentation'].includes(kind)){
          glassWall(wall,width,kind);
          this.cutaways.push({...edge,wall});
          continue;
        }
        solidWall(wall,width,kind);
        this.cutaways.push({...edge,wall});
      }
      for (const door of plan.doors) {
        const graphic = this.add
          .graphics()
          .setPosition(door.x * stretch, door.y)
          .setDepth(door.y)
          .setData("officeProp", true);
        paintDoor(graphic, 0, stretch);
        this.doors.push({ ...door, graphic, open: 0, until: 0 });
      }
    }
    const contacts=this.state.editing?undefined:this.add.graphics().setDepth(-1.5).setData("officeProp",true);
    for (const prop of this.state.props) {
      if (prop.hidden || isAccess(prop)) continue;
      const amenity = isAmenity(prop.kind) ? amenitySize(prop.kind) : undefined;
      const x = prop.x * 10,
        y = prop.y * 6.4;
      const venue = venueArt(prop);
      const size = (venue==="reading"?1.25:games || amenity || venue ? .75 : .63) * (prop.kind === "meeting-table" ? 144 : prop.size);
      const width = (amenity?.w ?? size) * roomScale(stretch);
      const role =
        prop.kind === "workstation"
          ? prop.id.startsWith("life-studio-")
            ? "studio"
            : ((this.state.stationAgents ?? this.state.agents)
                .find((a) => a.id === prop.agentId)
                ?.role.toLowerCase() ?? "")
          : "";
      const model =
        prop.workstationModel ??
        (/program|desenvol|engineer|developer|software/.test(role) ? "dual-monitor" : "desktop");
      const specialty=role==='studio'?'studio':/finance|analist|dados/.test(role)?'finance':
        /design|conteúdo|criaç|criativ/.test(role)?'design':'standard';
      const key = venue
        ? "life-" + venue
        : this.textures.exists("local-" + prop.kind)
          ? "local-" + prop.kind
          : prop.kind === "arcade"
            ? "cabinet-" + (this.machines.length % 6)
            : prop.kind === "workstation"
              ? "station-" + specialty + "-" + model
              : prop.kind === "meeting-table"
                ? "boardroom"
                : prop.kind;
      if (venue && !this.textures.exists(key)) {
        const art = this.make.graphics({ x: 0, y: 0 });
        const height = venueTexture(art, venue);
        art.generateTexture(key, 82, height);
        art.destroy();
      }
      if (!this.textures.exists(key) && (prop.kind === "workstation" || prop.kind === "meeting-table")) {
        const art = this.make.graphics({ x: 0, y: 0 });
        if (prop.kind === "workstation") {
          drawStation(art, model, specialty);
          art.generateTexture(key, 100, 74);
        } else {
          drawConference(art);
          art.generateTexture(key, 144, 86);
        }
        art.destroy();
      }
      if (prop.kind === "arcade" && !this.textures.exists(key))
        this.textures.addCanvas(key, cabinet(this.machines.length));
      let image: Phaser.GameObjects.Image;
      if (this.textures.exists(key)) image = this.add.image(x, y, key);
      else {
        const texture = "custom-" + prop.kind;
        if (!this.textures.exists(texture)) {
          const art = this.make.graphics({ x: 0, y: 0 });
          const dimensions = drawAmenity(art, prop.kind);
          if (!dimensions) drawOfficeFurniture(art, prop.kind);
          art.generateTexture(texture, dimensions?.width ?? 82, dimensions?.height ?? 50);
          art.destroy();
        }
        image = this.add.image(x, y, texture);
      }
      image
        .setX(x * stretch)
        .setDisplaySize(width, amenity?.h ?? Math.min(width * 1.5, (width * image.height) / image.width))
        .setDepth(y)
        .setName(prop.id)
        .setFlipX((prop.rotation ?? 0) % 360 >= 180);
      if (prop.kind === "arcade" && !key.startsWith("local-"))
        this.machines.push({ image, graphic: this.add.graphics().setData("officeProp", true) });
      if (prop.kind === "workstation" && !key.startsWith("local-")) {
        this.stations.push({
          prop: { ...prop, workstationModel: model },
          role,
          image,
          amount: 0,
          graphic: this.add.graphics().setData("officeProp", true),
        });
      }
      const sideways = (prop.rotation ?? 0) % 180 !== 0;
      const shape=propGeometry(prop.kind,width,image.displayHeight,sideways);
      this.sceneryObjects.push({image,w:shape.w,h:shape.h});
      if(contacts){
        const rounded=/plant|chair|stool|ball|lamp|pouf/.test(prop.kind);
        paintContact(contacts,x*stretch,y+shape.h*.43,shape.contactWidth,rounded);
        // Keep the drawing layers of animated machines and shared tables in
        // sync with their existing interactive overlays.
        if(!amenity&&!games&&prop.kind!=="meeting-table"&&prop.kind!=="workstation"){
          image.setDepth(y+10+shape.lip);
        }
      }
      image
        .setAngle(prop.rotation ?? 0)
        .setFlipX(false)
        .setData("officeProp", true);
      if (!this.state.watchOnly && this.state.editing) {
        image
          .setInteractive({ draggable: true, useHandCursor: true })
          .on("pointerdown", (pointer: Phaser.Input.Pointer) => {
            // HTML editor controls can overlap a draggable object on the canvas.
            if (pointer.event.target === this.game.canvas) this.state.selectProp?.(prop.id, pointer.event.shiftKey);
          });
        this.input.setDraggable(image);
      }
      if (!this.state.editing) {
        const {w:footprint,h:height}=shape;
        const graphic = this.add.graphics().setDepth(-3).setPosition(x*stretch,y+Math.min(20,height*.25)).setData("officeProp",true);
        this.shadows.push({graphic,width:footprint,height,round:/plant|chair|stool|ball|lamp/.test(prop.kind)});
      }
      if (amenity) {
        this.obstacles.push(amenityObstacle(prop));
        continue;
      }
      // Props remain independent scene objects so their depth follows their position.

      const height =
        prop.kind === "arcade"
          ? image.displayHeight * 0.82
          : Math.min(games ? 80 : 42, image.displayHeight * (games ? 0.74 : 0.5));
      this.obstacles.push({
        x,
        y: y + 5,
        w: (prop.rotation ?? 0) % 180 ? height : size * 0.85,
        h: (prop.rotation ?? 0) % 180 ? size * 0.85 : height,
      });
    }
    if(!this.state.editing){
      const venue=this.activityKey??campus??(gallery?'museum':commons?(isGym(this.state.areas)?'gym':'dining'):venueOf(this.state.areas[0])??'');
      this.lobby.push(...serviceTeam(this,stretch,request=>this.texture(request),venue,
        this.state.props,this.obstacles,this.kit?.stations??[]));
      if(this.kit)this.lobby.push(...renderRound(this,stretch,request=>this.texture(request),venue,this.kit.stations,this.obstacles));
      else if(venue==="reception")this.lobby.push(...renderRound(this,stretch,request=>this.texture(request),venue,[{x:377,y:264},{x:269,y:264}],this.obstacles));
      if(venue==="dining"&&this.state.watchOnly)this.lobby.push(...tableService(this,stretch,request=>this.texture(request),this.state.props,this.obstacles));
    }
    this.entrance = landing(this.state.props, this.obstacles, this.state.areas);
    this.shutters = undefined;
    if (this.entrance) {
      const { x, y } = this.entrance;
      if(this.exterior){
        const path=this.add.graphics().setDepth(-1).setData('officeProp',true);
        const left=Math.round(x*stretch)-27;
        path.fillStyle(0x504646).fillRect(left,y-5,54,H-y+5);
        for(let dy=y-4;dy<H;dy+=9){
          path.fillStyle(0xcda979).fillRect(left+2,dy,50,8);
          path.fillStyle(0xf6dbab).fillRect(left+2,dy,50,2);
          path.fillStyle(0x866451).fillRect(left+(dy%2?34:16),dy,1,8);
        }
      }
      const cabin = this.add
        .rectangle(x * stretch, this.exterior ? y-10 : y - (y === 624 ? 23 : 28), 60, this.exterior?72:y === 624 ? 46 : 56, 0x182a38)
        .setDepth(-1)
        .setFillStyle(0x182a38,this.exterior?0:1)
        .setData("officeProp", true);
      if (!this.state.watchOnly && this.state.openLift)
        cabin.setInteractive({ useHandCursor: true }).on("pointerdown", (p: Phaser.Input.Pointer) => {
          if (p.event.target === this.game.canvas) this.state.openLift?.();
        });
      this.shutters = this.add.graphics().setData("officeProp", true).setDepth(1700);
      (this.exterior ? paintGate:paintLift)(this.shutters, this.entrance, stretch, this.traffic.open);
    }
    this.tint = this.add.graphics().setDepth(2000).setData("officeProp", true);
    if (this.state.season?.toLowerCase().includes("natal") || this.state.celebration) {
      const decor = this.add.graphics().setDepth(1500).setData("officeProp", true);
      for (let x = 20; x < this.viewport.worldWidth; x += 40) {
        decor.fillStyle(x % 80 === 20 ? 0xe79d56 : 0xb94e55).fillCircle(x, 76 + Math.sin(x) * 4, 3);
      }
    }
    for (const actor of this.actors.values()) {
      actor.route = [];
      actor.nextPlan = 0;
      actor.goal = { x: -100, y: -100 };
    }
  }
  private clearProps() {
    this.lobby=[];
    for (const object of [...this.children.list]) if (object.getData("officeProp")) object.destroy();
  }
  private matches=new Matches();
  private roomVisits=new RoomVisits();
  private cafeVisits=new CafeVisits();
  private carried = new Map<string,{item:HeldItem;until:number}>();
  private characterKeys = new Set<string>();
  private texture(request: CharacterFrameRequest) {
    const key = JSON.stringify(request);
    if (!this.textures.exists(key)) {
      const sprite = renderCharacter(request);
      const canvas = document.createElement("canvas");
      canvas.width = CHAR_W;
      canvas.height = CHAR_H;
      canvas.getContext("2d")!.putImageData(new ImageData(sprite.buf.data, CHAR_W, CHAR_H), 0, 0);
      this.textures.addCanvas(key, canvas);
      this.characterKeys.add(key);
      // A long-running screen can cycle through many outfits and activities.
      if (this.characterKeys.size > 1024) {
        const visible = new Set([...this.actors.values()].map((a) => a.sprite.texture.key));
        for(const post of this.lobby)visible.add(post.image.texture.key);
        for (const old of this.characterKeys) {
          if (old === key || visible.has(old)) continue;
          this.textures.remove(old);
          this.characterKeys.delete(old);
          if (this.characterKeys.size <= 896) break;
        }
      }
    }
    return key;
  }
  update(time: number, delta: number) {
    this.input.enabled = !this.state.watchOnly;
    if (this.state.watchOnly) {
      this.manualCamera = false;
      if (this.dragging) {
        this.dragging = false;
        this.footprint?.destroy();
        this.footprint = undefined;
        this.groupDrag.clear();
      }
    }
    if (this.cameraKey !== this.state.cameraKey) {
      this.cameraKey = this.state.cameraKey;
      this.resetCamera();
      this.manualCamera = false;
    }
    if (!this.background || (!this.dragging && (!this.layout || this.state!==this.lastState || this.lastWidth!==this.viewport.worldWidth))) {
      this.lastState=this.state;
      this.lastWidth=this.viewport.worldWidth;
      const signature = JSON.stringify([
        this.viewport,
        this.state.props,
        this.state.stationAgents?.map((agent) => [agent.id, agent.role]),
        this.state.areas,
        this.state.floorColor, this.state.floorStyle, this.state.floorId,this.state.unlocked,
        this.state.lighting,
        this.state.nightBrightness,
        this.state.editing,
        Boolean(this.state.openLift),
        Boolean(this.state.watchOnly),
        this.state.season,
        this.state.celebration,
      ]);
      if (signature !== this.layout || this.art !== this.state.furnitureArt) {
        this.clearProps();
        if (this.art !== this.state.furnitureArt) {
          for (const prop of propCatalog) {
            const key = "local-" + prop.kind;
            if (this.textures.exists(key)) this.textures.remove(key);
            const image = this.state.furnitureArt?.[prop.kind];
            if (image) this.textures.addImage(key, image);
          }
          this.art = this.state.furnitureArt;
        }
        this.layout = signature;
        for (const actor of this.actors.values()) actor.label?.setFontSize(this.viewport.labelSize);
        this.rebuild();
      }
    }
    this.paintDaylight(time);
    this.state.listen?.({ x: this.cameras.main.midPoint.x / this.viewport.stretch, y: this.cameras.main.midPoint.y,
      zoom: this.cameras.main.zoom, venue: this.activityKey ?? this.campus ?? venueOf(this.state.areas[0]) ??
      (isGym(this.state.areas)?'gym':isCommonsFloor(this.state.areas)?'restaurant':isGamesFloor(this.state.areas)?'arcade':this.state.floorId),
      walls:this.acousticWalls, doors:this.doors, outside: this.exterior, rain: !!this.state.weather?.rain });
    const tick = this.state.reducedMotion ? 0 : Math.floor(time / 125);
    if (this.machines.length && (this.machineTick !== tick || this.dragging)) {
      this.machineTick = tick;
      this.machines.forEach(({ image, graphic }, i) => machineDisplay(graphic, image, i, tick));
    }
    for (const object of this.children.list) {
      if (object instanceof Phaser.GameObjects.Image && object.name)
        object.setTint(
          this.state.editing && this.state.selectedProps?.includes(object.name) ? 0xa8efd2 : 0xffffff,
        );
    }
    // A newly opened floor is a snapshot. Only subsequent changes are trips.
    const snapshot = this.viewedFloor !== this.state.floorId;
    if (snapshot) {
      for (const id of this.actors.keys()) this.removeActor(id);
      this.viewedFloor = this.state.floorId;
      this.shotStart=time;
      this.reunion=undefined;
      this.visits.clear();
      this.cafeVisits.clear();
      this.roomVisits.clear();
      this.matches.clear();
      this.traffic = new LiftTraffic();
    }
    // The local cast shares navigation, lift traffic, seats and object reservations.
    // Only state.agents may be selected or receive agent commands.
    const cast=this.state.crew?.length?[...this.state.agents,...this.state.crew]:this.state.agents;
    const active = new Set(cast.map((a) => a.id));
    if(this.state.editing)for(const [id,actor] of this.actors){
      if('supervisorId' in actor.agent)this.removeActor(id);
    }
    const entrance = this.entrance;
    const registry = this.state.registry;
    const available = (id: string) => !registry || registry.available(id, this);
    const previous = this.traffic.open;
    const trip =
      !snapshot && entrance && !this.state.editing
        ? this.traffic.step(
            active,
            new Map([...this.actors].map(([id, actor]) => [id, actor.point])),
            entrance,
            time,
            this.state.reducedMotion,
            available,
          )
        : {};
    if (!this.exterior && !snapshot && previous < 0.7 && this.traffic.open >= 0.7) this.state.cue?.("lift",entrance??undefined);
    if (trip.leave) this.removeActor(trip.leave);
    if (this.shutters && entrance && (previous !== this.traffic.open || snapshot))
      (this.exterior ? paintGate:paintLift)(this.shutters, entrance, this.viewport.stretch, this.traffic.open);
    const departures = [...this.actors.values()].filter((actor) => !active.has(actor.agent.id));
    const travelers = [...departures.map((a) => a.agent), ...cast];
    const cafe=this.activityKey==='cafe'&&this.state.animated&&!this.state.editing&&!this.state.meeting;
    if(!cafe)this.cafeVisits.clear();
    const visitKey=this.activityKey??this.campus??(isMuseum(this.state.areas)?'museum':venueOf(this.state.areas[0]));
    const visiting=visitKey&&!cafe&&this.state.animated&&!this.state.meeting&&!this.state.editing;
    if(!visiting)this.roomVisits.clear();
    const visits=visiting?this.roomVisits.plan(visitKey,this.kit,cast,this.state.props,time):undefined;
    const life = cafe?this.cafeVisits.plan(cast,time):visits??planOfficeLife(
      cast,
      this.state.areas,
      this.state.props,
      this.state.animated,
      Date.now(),
      this.visits,
    );
    if(!visits && !cafe && !this.state.meeting && this.state.animated && !this.state.editing)
      staffErrands(this.state.crew??[],this.state.agents,this.state.props,life);
    if(isGamesFloor(this.state.areas)&&this.state.animated&&!this.state.editing&&!this.state.meeting){
      this.matches.play(life,this.state.props,(id,target)=>{
        const player=this.actors.get(id);
        return !!player&&!player.route.length&&Math.hypot(player.point.x-target.x*10,player.point.y-target.y*6.4)<26;
      },this.state.reducedMotion?0:time);
    }else this.matches.clear();
    const story=this.state.watchOnly && this.state.animated && !this.state.editing && !this.state.reducedMotion
      ? this.state.story : undefined;
    // Reserve both ends of one walkable strip, once per encounter. No snapping
    // to actors' current positions or repeated pathfinding during conversation.
    if(story && meetInPerson(story.action) && active.has(story.lead) && active.has(story.peer)
        && cast.filter(a=>(a.id===story.lead||a.id===story.peer)&&
          (a.status==='idle'||a.status==='break')&&!a.walking).length===2){
      const key=story.lead+'/'+story.peer+'/'+story.start;
      if(this.reunion?.key!==key){
        this.reunion=undefined;
        const taken=[...life].filter(([id])=>id!==story.lead&&id!==story.peer)
          .map(([,p])=>({x:p.x*10,y:p.y*6.4}));
        if(entrance)taken.push(entrance);
        for(const y of [372,468,276,528,216]){
          if(this.reunion)break;
          for(const x of [504,384,624,264,744,144,864]){
            if(taken.some(p=>Math.abs(p.x-x)<66&&Math.abs(p.y-y)<36))continue;
            if(this.obstacles.some(o=>Math.abs(o.x-x)<o.w/2+38&&Math.abs(o.y-y)<o.h/2+17))continue;
            this.reunion={key,left:{x:x-24,y},right:{x:x+24,y}};
            break;
          }
        }
      }
      if(this.reunion){
        for(const id of [story.lead,story.peer]){
          const lead=id===story.lead, p=lead?this.reunion.left:this.reunion.right;
          life.set(id,{x:p.x/10,y:p.y/6.4,partner:lead?story.peer:story.lead,
            social:true,label:'',seated:false,moving:false});
        }
      }
    }else this.reunion=undefined;
    this.reservations = [];
    const occupied=new Set<number>();
    const elapsed=new Map<number,number>();
    const seatedIds = new Set<string>();
    for (const agent of travelers) {
      const departing = !active.has(agent.id);
      const employee=this.state.crew?.find(a=>a.id===agent.id);
      const leader=this.state.leaderIds?.has(agent.id);
      const held = trip.hold === agent.id;
      const entering = trip.enter === agent.id;
      if (!this.actors.has(agent.id) && !entering && (!snapshot || !available(agent.id))) continue;
      const area = this.state.areas.find((a) => a.id === agent.areaId) ?? {
        x: 50,
        y: 55,
      };
      const plan = life.get(agent.id);
      const target = plan ?? area;
      const meeting = this.state.meeting;
      const meetingArea = meeting && this.state.areas.find((a) => a.id === meeting.areaId);
      const table =
        meetingArea &&
        this.state.props.find(
          (p) =>
            p.kind === "meeting-table" &&
            Math.abs(p.x - meetingArea.x) < 14 &&
            Math.abs(p.y - meetingArea.y) < 16,
        );
      const briefing=!departing&&!meeting&&employee?.briefingSeat!==undefined
        ?this.state.props.find(p=>p.kind==='meeting-table'):undefined;
      const seat = briefing ? conferenceSeat(employee!.briefingSeat!,4,briefing) :
        !departing && meetingArea && meeting?.participants.includes(agent.id)
          ? conferenceSeat(
              meeting.participants.indexOf(agent.id),
              meeting.participants.length,
              table || meetingArea,
            )
          : null;
      let goal =
        departing && entrance ? entrance : { x: (seat ?? target).x * 10, y: (seat ?? target).y * 6.4 };
      // Keep idle destinations clear of the lift even in custom layouts.
      if (!departing && entrance && Math.hypot(goal.x - entrance.x, goal.y - entrance.y) < 60) {
        goal = officeSpot(goal, [...this.obstacles, { ...entrance, w: 90, h: 90 }], []) ?? goal;
      }
      let actor = this.actors.get(agent.id);
      const others = [...this.actors.values()].filter((other) => other !== actor);
      const reserved = [...this.reservations, ...others.map((other) => other.route.at(-1) ?? other.point)];
      const appearance = officeAppearance(
        agent.look,
        agent.color,
        agent.appearance,
        agent.name,
        this.state.weather?.temperature,
      );
      const leisure=agent.status==='idle'||agent.status==='break';
      if(this.state.watchOnly){appearance.height=(['short','regular','regular','tall'] as const)[agent.look%4];}
      const athletic=leisure && (this.activityKey==='sport'||this.activityKey==='courts'||this.activityKey==='track'||this.activityKey==='beach'||this.campus==='pool'||isGym(this.state.areas));
      if(athletic){
        appearance.topStyle='tshirt';
        appearance.pattern='sports';
        appearance.bottomStyle='shorts';
        appearance.bottom=this.campus==='pool'?'#117b98':'#253653';
        appearance.lanyard=null;
        appearance.accessory=this.campus==='pool'?'sunglasses':'none';
      }
      if(leisure && this.exterior && (!athletic || this.state.weather?.rain))
        outdoorAttire(appearance,this.state.weather?.temperature,!!this.state.weather?.rain);
      if(leisure && this.activityKey==='music')appearance.accessory='headphones';
      if(leisure && this.activityKey==='nap'){appearance.topStyle='sweater';appearance.lanyard=null;}
      const starring=story && leisure && (agent.id===story.lead||agent.id===story.peer) && !departing && !held ? story : undefined;
      if(this.state.watchOnly && leisure && !athletic && !this.exterior){
        if(this.activityKey==='warehouse'){appearance.topStyle='polo';appearance.accessory='cap';appearance.watch=true;}
        if(this.activityKey==='innovation'){appearance.topStyle='jacket';appearance.top='#d3ecf1';appearance.accessory='glasses';}
        if(this.activityKey==='arena'||this.activityKey==='newsroom'||starring?.action==='music')appearance.accessory='headphones';
        if(this.activityKey==='greenhouse'){appearance.topStyle='polo';appearance.top='#4e8866';appearance.accessory='cap';}
        if(this.activityKey==='atelier'){appearance.topStyle='sweater';appearance.pattern='stripe';}
      }
      const costume = athletic || agent.appearance?.costume === "none" ? undefined : agent.appearance?.costume;
      if (!actor) {
        const spawn = entering
          ? entrance
          : officeSpot(goal, this.obstacles, [...reserved, ...others.map((other) => other.point)]);
        if (!spawn) continue;
        const sprite = this.add
          .image(
            spawn.x,
            spawn.y,
            this.texture({ appearance, dir: "down", pose: "stand", frame: 0, costume }),
          )
          .setOrigin(0.5, 44 / 48)
          .setScale(1.2);
        actor = {
          agent,
          sprite,
          aid: this.add.graphics(),
          shadow: this.add.graphics(),
          stride: 0,
          sit: 0,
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
          arriving: entering,
        };
        this.actors.set(agent.id, actor);
        registry?.claim(agent.id, this);
      }
      if (this.state.watchOnly && actor.label) {
        actor.label.destroy();
        actor.label = undefined;
        actor.sprite.removeInteractive().removeAllListeners();
        actor.hovered = false;
        actor.profileUntil = undefined;
      } else if (!this.state.watchOnly && !actor.label) {
        const sprite = actor.sprite;
        sprite.setInteractive({ useHandCursor: !employee }).on("pointerdown", (pointer: Phaser.Input.Pointer) => {
          // Phaser also receives window presses over the HTML floor picker.
          if (pointer.event.target !== this.game.canvas || this.state.editing) return;
          const current = this.state.agents.find((a) => a.id === agent.id);
          if (current) this.state.select(current);
          else if(employee){
            const portrait=this.actors.get(agent.id);
            if(portrait)portrait.profileUntil=this.time.now+3600;
          }
        });
        actor.label = this.add
          .text(sprite.x, sprite.y + 8, agent.name, {
            fontFamily: "sans-serif",
            fontStyle: "bold",
            fontSize: this.viewport.labelSize + "px",
            color: "#263d40",
            backgroundColor: "#f4eedb",
            padding: { x: 4, y: 2 },
          })
          .setOrigin(0.5, 0);
        sprite.on("pointerover", () => {
          const current = this.actors.get(agent.id);
          if (current) current.hovered = true;
        });
        sprite.on("pointerout", () => {
          const current = this.actors.get(agent.id);
          if (current) current.hovered = false;
        });
      }
      if (actor.sprite.input) actor.sprite.input.enabled = !this.state.watchOnly && !departing && !held;
      actor.sprite.setAlpha(this.exterior && held?this.traffic.open:1);
      actor.aid.setAlpha(held ? this.traffic.open : 1);
      if (actor.agent.status !== agent.status || actor.agent.task !== agent.task)
        actor.signalUntil = time + 9000;
      if (actor.agent.status === "working" && agent.status === "idle") actor.completedUntil = time + 3000;
      actor.agent = agent;
      // Run along the reserved lane, and rejoin pedestrian navigation at the actual exit point.
      const lane=plan?.stationIndex;
      const canRun=this.activityKey==='track'&&lane!==undefined&&lane<4&&leisure&&!departing&&!held&&
        this.state.animated&&!this.state.editing&&!this.state.reducedMotion;
      if(!canRun || actor.lap?.index!==lane)actor.lap=undefined;
      if(canRun && !actor.route.length && Math.hypot(actor.point.x-goal.x,actor.point.y-goal.y)<20)
        actor.lap??={index:lane,elapsed:0};
      if(actor.lap){
        const run=trackPoint(actor.lap.index,actor.lap.elapsed+Math.min(60,delta));
        if(!others.some(other=>Math.hypot(run.x-other.point.x,run.y-other.point.y)<20)){
          actor.lap.elapsed+=Math.min(60,delta);
          actor.point={x:run.x,y:run.y};
          actor.facing=run.facing;
        }
        goal=actor.goal=actor.point;
      }
      const changed = Math.hypot(goal.x - actor.goal.x, goal.y - actor.goal.y) > 14;
      // Recover from furniture dragged onto a stopped agent, without routing through it.
      if (!this.state.editing && !entering && actor.goal.x === -100) {
        actor.point =
          officeSpot(
            actor.point,
            this.obstacles,
            others.map((other) => other.point),
          ) ?? actor.point;
      }
      if (
        !this.state.editing &&
        time > actor.nextPlan &&
        (changed ||
          (!actor.route.length &&
            Math.hypot(goal.x - actor.point.x, goal.y - actor.point.y) > (departing ? 4 : plan?.stationIndex!==undefined ? 17 : 25)))
      ) {
        actor.arrivedAt = 0;
        actor.goal = goal;
        actor.route = officeRoute(actor.point, goal, this.obstacles, reserved);
        actor.nextPlan = time + (changed ? 1100 : 3800) + (agent.look % 10) * 45;
      }
      const endpoint = actor.route.at(-1) ?? actor.point;
      this.reservations.push(endpoint);
      const companion = plan?.partner ? this.actors.get(plan.partner) : undefined;
      const next = actor.route[0];
      let moving = false;
      const still = this.state.reducedMotion || !this.state.animated;
      if (
        next &&
        (actor.sit === 0 || still) &&
        !held &&
        !this.state.editing &&
        (this.state.animated || departing || actor.arriving)
      ) {
        const distance = Math.hypot(next.x - actor.point.x, next.y - actor.point.y);
        const direction = heading(next.x - actor.point.x, next.y - actor.point.y);
        if (direction !== actor.facing) {
          actor.facing = direction;
          actor.turnUntil = time + 110;
        }
        const maximum = departing
          ? 0.061
          : agent.personality === "calm"
            ? 0.03
            : agent.personality === "active"
              ? 0.047
              : 0.039;
        const gait=leisure&&!departing?(agent.pace==='slow'?.90:agent.pace==='fast'?1.10:1):1;
        const braking = actor.route.length <= 2 ? Phaser.Math.Clamp(distance / 24,0.3,1) : 1;
        const pace = departing || held || seat || still ? 1 :
          employee ? staffPace(employee,actor,this.actors) :
          companion ? companionPace(actor,companion) : 1;
        actor.speed = Phaser.Math.Linear(actor.speed, time < actor.turnUntil ? 0 : maximum * gait * braking * pace, 0.14);
        const speed = Math.min(distance, Math.min(delta, 60) * actor.speed);
        const point = {
          x: actor.point.x + ((next.x - actor.point.x) / (distance || 1)) * speed,
          y: actor.point.y + ((next.y - actor.point.y) / (distance || 1)) * speed,
        };
        const collision = [...this.actors.values()].some(
          (other) => other !== actor && Math.hypot(other.point.x - point.x, other.point.y - point.y) < 32,
        );
        if (!collision) {
          actor.stride += speed;
          actor.point = point;
          moving = speed > 0;
          if (distance <= speed) actor.route.shift();
        } else if (time > actor.nextPlan) {
          actor.route = officeRoute(actor.point, goal, this.obstacles, [
            ...reserved,
            ...others.map((other) => other.point),
          ]);
          actor.nextPlan = time + 1500;
        }
      }
      if (
        !held &&
        !next &&
        entrance &&
        Math.hypot(actor.point.x - entrance.x, actor.point.y - entrance.y) > 43
      )
        actor.arriving = false;
      if (!next && !actor.arrivedAt) actor.arrivedAt = time;
      const arrived = !actor.route.length && Math.hypot(goal.x - actor.point.x, goal.y - actor.point.y) < (plan?.stationIndex!==undefined?18:26);
      if (arrived && !departing && !held && !this.state.editing && this.state.animated)
        {
          this.visits.arrive(agent.id, plan, time);
          if(visits&&plan)this.roomVisits.arrive(agent.id,time);
        }
      const partner =
        arrived &&
        companion &&
        !companion.route.length &&
        Math.hypot(companion.point.x - actor.point.x, companion.point.y - actor.point.y) < 118
          ? companion
          : undefined;
      const routine = officeActivity(
        arrived && !seat && (!plan?.social || partner) ? (plan?.label ?? "") : "",
        time - actor.arrivedAt,
      );
      const stationary = !moving && !actor.route.length;
      const usingKit=arrived && stationary && !departing && !held && !this.state.editing && leisure && plan?.stationIndex!==undefined;
      if(usingKit && this.state.animated){
        if(cafe)this.cafeVisits.arrive(agent.id,time);
        occupied.add(plan.stationIndex!);
        elapsed.set(plan.stationIndex!,still ? 0 : Math.max(0,time-actor.arrivedAt));
      }
      const atStation = arrived && !seat && plan?.label === "Na estação";
      if (atStation) seatedIds.add(agent.id);
      const seated = arrived && (Boolean(seat) || Boolean(plan?.seated));
      const canWave = arrived && stationary && leisure && !still && !departing && !held &&
        !seat && !seated && !usingKit && !plan?.propId && !partner && !agent.walking &&
        !employee?.responding && !this.state.editing && time >= actor.completedUntil;
      if (canWave && (!actor.wave || time - actor.wave.start > 13500 + agent.look % 6 * 900)) {
        const facing = passingGreeting(actor, others);
        if (facing) actor.wave = { facing, start: time };
      }
      const greeting = canWave && actor.wave && time - actor.wave.start < 1250 ? actor.wave : undefined;
      const celebrating =
        !still &&
        !departing &&
        !held &&
        agent.status !== "offline" &&
        (this.state.saleUntil ?? 0) > Date.now() + (agent.look % 6) * 90;
      const useTime=still?0:Math.max(0,time-actor.arrivedAt);
      const social=employee&&!held&&!departing&&!this.state.editing ?
        staffSocial(employee,time,{moving,arrived,atStation,appearance,actors:this.actors,
          usingKit,briefing:!!briefing,celebrating,still,planLabel:plan?.label}):undefined;
      const inConversation=cafe&&usingKit&&others.some(o=>o.arrivedAt&&!o.route.length&&
        Math.hypot(o.point.x-actor.point.x,o.point.y-actor.point.y)<120);
      const drinking=cafe&&usingKit&&lane!==undefined&&lane>=3&&lane<=6&&sip(useTime);
      const pause=!greeting&&stationary&&leisure&&!social?.pose&&!still&&!usingKit&&!seat&&!plan?.propId&&!partner&&!held&&!departing&&!celebrating;
      const beat=(time+agent.look*4813)%39000;
      const cafePose:Pose = drinking ? 'drink' : seated ? 'sit' :
        inConversation && Math.floor(time/2600)%2===Number(lane===1) ? 'talk' : 'stand';
      const purposePose = arrived && !departing && leisure && plan?.propId && !held && !this.state.editing &&
        ['Lendo','No lavatório','Na ducha','Editando áudio','Mixando áudio','Desenhando','Regando','Cuidando das flores',
         'Consultando rotas','Folheando revistas','Devolvendo livro','Escolhendo livro','Gravando'].includes(plan.label)
        ? routine.pose : undefined;
      let pose: Pose = arrived&&leisure&&!departing&&plan?.label==='Vitória na sinuca'?'cheer':purposePose??(pause&&beat<1600 ? 'stretch' :
        pause&&beat>=27000&&beat<28200 ? 'groom' :
        cafe&&usingKit ? cafePose : social?.pose ?? (
        briefing&&stationary&&arrived&&!still&&Math.floor(time/3200)%2===(employee?.briefingSeat===1?0:1)?'talk':
        actor.lap?'run':
        usingKit ? venuePose(this.activityKey??'',plan.label,useTime)??outdoorPose(plan.label)??(this.activityKey==='nap'?'sleep':this.activityKey==='sport'?'use':
          this.activityKey==='music'&&plan.stationIndex===3?'talk':
          plan.label==='Lendo'?'read':
          this.activityKey==='bowling' && useTime%4500>=850?'stand':
          (this.activityKey==='cafe'||plan.label.includes('café')) && useTime%8000>5000?'drink':
          this.activityKey==='parking'?'stand':seated?'sit':'use'):
        stationary && celebrating
          ? "cheer"
          : greeting
            ? "raise_hand"
            : stationary && time < actor.completedUntil
              ? "cheer"
              : stationary && !seat && agent.status === "review"
                ? "raise_hand"
                : moving
                  ? "walk"
                  : !stationary
                    ? "stand"
                    : atStation && agent.status === "working"
                      ? "type"
                      : seated
                        ? "sit"
                        : routine.pose));
      const together=!!(partner && this.reunion && starring && meetInPerson(starring.action)
        && Math.abs(partner.point.y-actor.point.y)<18 && Math.abs(partner.point.x-actor.point.x)<68);
      if(together && this.reunion)this.reunion.metAt??=time;
      const moment=together && this.reunion ? time-this.reunion.metAt! : starring?Math.max(0,Date.now()-starring.start):0;
      const acting=starring && stationary && arrived && !actor.lap && !seat && !celebrating
        ?storyBeat(starring.action,agent.id===starring.lead,together,moment):undefined;
      const handsFree=!usingKit&&!plan?.propId&&!seated;
      const propBeat=acting && (handsFree || (starring?.action==='phone' && !athletic && !usingKit)
        || (starring?.action==='coffee' && drinking) || (starring?.action==='read' && pose==='read'));
      if(propBeat && acting?.pose)pose=acting.pose;
      const furnishing = plan?.propId ? this.state.props.find((p) => p.id === plan.propId) : undefined;
      if (!held && !this.state.editing && this.state.animated && !still) {
        if(arrived && leisure && stationary && !departing && plan && this.state.cue){
          const accent=objectAccent(this.activityKey??furnishing?.kind??'',plan.stationIndex??0,useTime,plan.label);
          if(accent)this.state.cue(accent,actor.point);
        }
        if (moving) this.state.cue?.("step",actor.point);
        else if (pose === "type") this.state.cue?.("key",actor.point);
        else if (pose === "talk" || (arrived && plan?.label === "Gravando")) this.state.cue?.("voice",actor.point);
        if (
          arrived &&
          plan?.turn &&
          (plan.turnTime ?? 0) >= 2300 &&
          (plan.turnTime ?? 0) < 2440 &&
          furnishing?.kind === "pool-table"
        )
          this.state.cue?.("shot",actor.point);
      }
      // Pick up only after reaching a counter. Drop the prop immediately on real work.
      let item:HeldItem|undefined;
      if(!leisure || held || this.state.editing || departing)this.carried.delete(agent.id);
      else if(cafe&&lane!==undefined&&!departing){
        if(usingKit&&lane<2&&useTime>=950&&useTime<2250)item='phone';
        else if(drinking)item='coffee';
      }else if(!arrived){
        const previous=this.carried.get(agent.id);
        item=plan?.tray?'tray':previous && previous.until>time?previous.item:undefined;
      }else if(plan && !departing){
        const pickup:HeldItem|undefined=(usingKit?handoff(this.activityKey??'',plan.label,useTime):undefined)??(['Pegando água','Hidratação','Água de coco'].includes(plan.label)?'water':
          this.activityKey==='trucks' && useTime>1900 && ['Pedindo lanche','Lanche'].includes(plan.label)?'tray':
          plan.label==='Lendo'||plan.label==='Folheando revistas'||plan.label==='Escolhendo livro'&&useTime>1700||plan.label==='Devolvendo livro'&&useTime<1500?'book':
          plan.label==='Consultando rotas'||plan.label==='Bilhete'||plan.label==='Recarga'?'phone':
          plan.label==='Desenhando'?'papers':
          usingKit && this.activityKey==='market' && (plan.stationIndex??9)<6 && useTime>1800?'shopping':
          furnishing?.kind==='weights'?'dumbbell':
          pose==='drink'||(usingKit&&(this.activityKey==='cafe'||plan.label.includes('café'))&&useTime>=1800)?'coffee':undefined);
        if(pickup && !['coffee','phone','papers','sticks','dumbbell','controller','paddle'].includes(pickup))this.carried.set(agent.id,{item:pickup,until:time+(pickup==='book'||pickup==='tray'?28000:12000)});
        else if(useTime>3000||plan.label==="Devolvendo livro")this.carried.delete(agent.id);
        if(pickup!=='dumbbell')item=pickup;
        if(usingKit && this.activityKey==='music' && plan.stationIndex===1)item='sticks';
        if(usingKit && this.activityKey==='bowling' && useTime%4500<450)item='bowling';
        if(plan.label==='Assistindo'||plan.label==='Pipoca')item='popcorn';
      }
      if(propBeat&&acting?.item)item=acting.item;
      if(starring&&moving&&agent.id===starring.lead&&['deliver','gift'].includes(starring.action))item='box';
      if(briefing&&moving)item='papers';
      if(item==='coffee'&&pose!=='drink')item=undefined;
      const swim=arrived&&stationary&&leisure&&!held&&!departing&&!still&&plan?.label==='Nadando'?
        swimFrame(useTime,actor.point.x*this.viewport.stretch,actor.point.y,this.viewport.stretch):undefined;
      const dir: Facing =swim?swim.dir:
        greeting && pose === "raise_hand" ? greeting.facing :
        actor.lap || moving || !arrived
          ? actor.facing
          : seat
            ? seat.facing
            : partner
              ? heading(partner.point.x - actor.point.x, partner.point.y - actor.point.y)
              : pose === "read" || pose === "drink"
                ? "down"
                : (plan?.facing ?? actor.facing);
      const frame = still
        ? 0
        : pose === "type" ? typingFrame(time, agent.look)
        : pose === "walk"
          ? Math.floor(actor.stride / 4) % 8
          : item==='sticks' ? Math.floor(useTime/340)%2
          : item==='bowling' ? Number(useTime%4500>235)
          : Math.floor((usingKit ? useTime : time + agent.look * 173) / POSE_DURATION[pose]) % POSE_FRAMES[pose];
      const sitTarget = Number(seated || pose === "sit" || pose === "type" || pose === "wait");
      actor.sit = still
        ? sitTarget
        : Phaser.Math.Clamp(actor.sit + ((sitTarget ? 1 : -1) * delta) / 310, 0, 1);
      const expression = manner(agent, pose, still ? 0 : time, still, time < actor.turnUntil, celebrating);
      if(this.state.watchOnly && pause && pose==='stretch' && expression.expression!=='blink')
        expression.expression='sleepy';
      if(acting?.expression&&expression.expression!=='blink')expression.expression=acting.expression;
      if(acting?.gesture&&handsFree)expression.gesture=acting.gesture;
      if (greeting && pose === "raise_hand" && time - greeting.start < 180)
        expression.expression = "surprised";
      if (moving && leisure && companion?.route.length && !still && !agent.walking &&
          Math.hypot(companion.point.x-actor.point.x, companion.point.y-actor.point.y) < 86 &&
          (time + agent.look * 361) % 5500 < 1600) expression.expression = "happy";
      if (expression.gesture === "glasses" && appearance.accessory !== "glasses")
        expression.gesture = "breathe";
      let screenX = actor.point.x * this.viewport.stretch;
      // A wide viewport stretches the aisles more than furniture. Ease onto the actual seat.
      if (furnishing && plan && !departing && !this.state.editing) {
        const reach = Math.max(0, 1 - Math.hypot(actor.point.x - goal.x, actor.point.y - goal.y) / 48);
        const stretch = this.viewport.stretch;
        const anchor = furnishing.x * 10 * stretch + (plan.x - furnishing.x) * 10 * roomScale(stretch);
        screenX += (anchor - screenX) * reach;
      }
      if(usingKit&&lane!==undefined&&this.kit?.stations[lane]){
        const dx=this.kit.stations[lane].x-actor.point.x;
        if(Math.abs(dx)<13)screenX+=dx*this.viewport.stretch*Math.min(1,useTime/240);
      }
      // Ease into the pod while keeping the walk target in the clear aisle.
      const rest = this.activityKey==='nap' && plan?.stationIndex!==undefined && !held ? actor.sit : 0;
      const bed = rest ? this.kit?.stations[plan!.stationIndex!] : undefined;
      const drawX = swim?swim.x:bed ? Phaser.Math.Linear(screenX,bed.x*this.viewport.stretch+15,rest) : screenX;
      const align=arrived&&!held&&!departing&&(usingKit||!!furnishing)&&!actor.lap&&Math.abs(goal.y-actor.point.y)<=12?
        (goal.y-actor.point.y)*Math.min(1,useTime/220):0;
      const drawY = swim?swim.y:held ? actor.point.y + (1 - this.traffic.open) * (this.exterior?26:-10) :
        bed ? Phaser.Math.Linear(actor.point.y,bed.y-74,rest) : actor.point.y+align;
      actor.sprite
        .setAngle(-90*rest)
        .setScale((furnishing && isAmenity(furnishing.kind) ? .9 : .76) * roomScale(this.viewport.stretch))
        .setTexture(
          this.texture({
            appearance,
            costume,
            dir: rest ? "down" : dir,
            pose,
            frame,
            ...expression,
            held: cafe?item:item??social?.held??(moving && time<actor.completedUntil?'papers':undefined),
            seated,
            seatProgress: Math.round(actor.sit * 5) / 5,
          }),
        )
        .setPosition(Math.round(drawX), Math.round(drawY))
        .setDepth(actor.point.y + 10);
      if(swim)actor.sprite.setCrop(0,0,CHAR_W,CHAR_H-Math.round(swim.depth*24));
      else if(actor.sprite.isCropped)actor.sprite.setCrop();
      const selected = !this.state.watchOnly && this.state.selectedId === agent.id;
      if (atStation && pose === "type" && this.sun.daylight < 0.55 && !selected)
        actor.sprite.setTint(0xaff6ff, 0xaff6ff, 0xffffff, 0xffffff);
      else actor.sprite.setTint(selected ? 0xfff3c4 : 0xffffff);
      actor.aid.clear().setDepth(drawY + 12);
      if (actor.label) {
        const stateBadge = compactAgentState(agent.status, actor.hovered || this.state.selectedId === agent.id);
        if (
          arrived &&
          furnishing &&
          (isAmenity(furnishing.kind) || furnishing.id.startsWith("life-") || furnishing.kind === "fridge") &&
          routine.label
        )
          stateBadge.label = routine.label;
        if(arrived&&plan&&(usingKit||swim||plan.turn||!plan.propId&&!plan.social&&leisure))stateBadge.label=routine.label||plan.label;
        if(cafe&&usingKit&&lane!==undefined&&lane<2)stateBadge.label=useTime<950?'Pedindo café':useTime<2250?'Pagando':'Aguardando café';
        const signal =
          time < actor.completedUntil
            ? " ✓"
            : time < actor.signalUntil && agent.status !== "review" && agent.status !== "blocked"
              ? " •"
              : "";
        const meetings=partner&&plan?.partner&&plan.social&&stationary&&leisure&&!departing&&!held&&!this.state.editing?
          this.friends35.meet(this.state.friendScope||'',agent.id,plan.partner,time,Date.now()):0
        if(meetings>=2&&actor.hovered)stateBadge.label='Amizade · '+meetings+' dias de encontros'
        const bubble=!actor.hovered && (actor.profileUntil??0)<=time ? social?.bubble : undefined;
        const caption=bubble || (employee
          ? employee.support ? employee.name+" · Apoio local\n"+employee.role : employee.name+" · "+employee.role+"\nEquipe virtual de "+employee.supervisor+(employee.responding?" · Em apoio":briefing?" · Alinhamento":"")
          : (leader?"Líder · ":"")+agent.name+signal+(stateBadge.label?"\n"+stateBadge.label:""));
        actor.label
          .setText(caption)
          .setDepth(1800)
          .setVisible(
            !held && !departing && !this.state.editing && (!!bubble || actor.hovered || this.state.selectedId === agent.id || !!employee && (actor.profileUntil??0)>time),
          );
        const label = actor.label;
        const labelX = Phaser.Math.Clamp(
          drawX,
          label.width / 2 + 10,
          this.viewport.worldWidth - label.width / 2 - 4,
        );
        const below = drawY + 5;
        const overlaps = this.plaques.some(
          (p) =>
            Math.abs(p.x - labelX) < (p.width + label.width) / 2 + 5 &&
            below < p.y + p.height / 2 &&
            below + label.height > p.y - p.height / 2,
        );
        const labelY =
          overlaps || below + label.height > H
            ? Math.max(0, drawY - actor.sprite.displayHeight - label.height)
            : below;
        label.setPosition(labelX, labelY);
        if (label.visible)
          actor.aid
            .fillStyle(stateBadge.color)
            .fillCircle(labelX - label.width / 2 - 5, labelY + label.height / 2, 3);
      }
      if(!this.state.watchOnly&&employee?.responding&&atStation&&!departing&&!held){
        const a=still ? .88 : .7+.25*Math.sin(time/470);
        actor.aid.fillStyle(0x79ffcf,a).fillCircle(drawX+11,drawY-26,2.5);
      }
      if(!this.state.watchOnly&&leader&&!held&&!departing&&!this.state.editing){
        const y=drawY-actor.sprite.displayHeight-3;
        actor.aid.fillStyle(0x322b33,.88).fillCircle(drawX,y,6)
          .fillStyle(0xffda80).fillTriangle(drawX-4,y,drawX,y-4,drawX+4,y)
          .fillStyle(0xef9944).fillTriangle(drawX-4,y,drawX,y+4,drawX+4,y);
      }
      actor.shadow.clear().setDepth(-1.25).setAlpha(held?this.traffic.open:swim?0:1-rest);
      footShadow(actor.shadow,drawX,drawY,actor.sprite.scaleX,
        this.sun.daylight*(this.state.weather?.rain ? .12 : 1),this.sun.shadow,
        actor.stride,moving&&!still,seated);
      const x = drawX,
        y = drawY;
      if (
        !held &&
        !this.state.editing &&
        ((arrived && !departing && (!plan?.social || partner)) ||
          (departing && entrance && Math.hypot(actor.point.x - entrance.x, actor.point.y - entrance.y) < 43))
      )
        paintActivity(actor.aid, {
          x,
          y,
          moving: !arrived,
          skin: appearance.skin,
          stretch: this.viewport.stretch,
          time: still ? 0 : time,
          elapsed: still ? 0 : time - actor.arrivedAt,
          plan,
          prop: furnishing,
          meeting: !!seat,
          lift: departing && !this.exterior ? entrance : null,
          dir,
        });
      if(arrived && !held && !departing && plan?.label==='Na galeria' && !this.state.editing)stationGesture(actor.aid,plan.label,x,y,useTime);
      if(arrived&&leisure&&plan?.label==='Secando'&&!departing&&!held){
        const top=y-22+(still?0:Math.round(Math.sin(useTime/300)*4));
        actor.aid.fillStyle(0xffecc7).fillRoundedRect(x-8,top,16,10,2);
        actor.aid.fillStyle(0x439993).fillRect(x-6,top,2,10).fillRect(x+4,top,2,10);
      }
      if(this.state.watchOnly && this.exterior && leisure && !athletic && !item &&
          !seated && !held && agent.look%3===1 && (pose==='walk'||pose==='stand')){
        const g=actor.aid;
        const py=Math.round(y-19+(moving&&frame%4<2?1:0));
        const color=agent.look%2 ? 0xb66143 : 0x2b637a;
        if(dir==='down'){
          for(const edge of [-4,3])g.fillStyle(0x443448).fillRect(x+edge,py,2,7);
        }else{
          const side=dir.includes('left')?1:dir.includes('right')?-1:0;
          const width=side?6:10;
          const px=Math.round(x+side*6-width/2);
          g.fillStyle(0x2b2a42).fillRect(px,py,width,11)
            .fillStyle(color).fillRect(px+1,py+1,width-2,9)
            .fillStyle(0xefbc7d).fillRect(px+1,py+5,width-2,1)
            .fillStyle(0xf4cc91).fillRect(px+2,py+7,2,2);
        }
      }
      if(starring?.action==='find' && agent.id===starring.lead && together){
        const px=Math.round(x+(moment>2000?7:13)),py=Math.round(y-(moment>2000?24:10));
        actor.aid.fillStyle(0x281b37).fillRoundedRect(px,py,12,12,2)
          .fillStyle(0xc8643e).fillRoundedRect(px+1,py+1,10,10,2)
          .fillStyle(0xffdd91).fillRect(px+2,py+5,8,1).fillRect(px+7,py+6,2,2);
      }
      if(starring?.action==='cat' && agent.id===starring.lead && partner && together)
        storyCat(actor.aid,(x+partner.point.x*this.viewport.stretch)/2,y+6,moment);
      if(swim)swimWake(actor.aid,swim,appearance.skin);
      if(plan?.label==='Passeando com o cão'&&leisure&&!held&&!departing&&!this.state.editing)
        paintPetWalk(actor.aid,x,y,dir,still?0:time,moving);
      if(usingKit)stationGesture(actor.aid,plan.label,x,y,useTime);
      if(this.exterior && !held && !this.state.editing){
        outdoorGesture(actor.aid,x,y,agent.look,!!this.state.weather?.rain && !actor.lap,
          still?0:time,usingKit?plan.label:undefined,moving);
      }
      if (atStation && pose === "type")
        actor.aid.fillStyle(0x97ebff, 0.14 * (1 - this.sun.daylight)).fillEllipse(x, y - 22, 21, 14);
    }
    const points = [...this.actors.values()].map((actor) => actor.point);
    for(const post of this.lobby)post.update(this.state.reducedMotion||!this.state.animated?0:time,points);
    const instant = this.state.reducedMotion || !this.state.animated;
    if(this.kit && this.overlay){
      const frame=instant?0:Math.floor(time/66);
      const cue=this.state.editing?'off':currentCue();
      if(frame!==this.lastAnimation||this.lastCue!==cue){
        this.lastCue=cue;
        this.lastAnimation=frame;
        this.kit.animate(this.overlay.clear(),instant?0:time,occupied,this.state.signal?.online,elapsed,{
          daylight:this.sun.daylight,rain:!!this.state.weather?.rain,fog:!!this.state.weather?.fog,
        });
        venueCue(this.overlay,this.activityKey,cue,instant?0:time);
      }
    }
    const visibleActors=Array.from(this.actors.values()).filter(a=>a.sprite.visible&&a.sprite.alpha>0);
    for(const {image,w,h} of this.sceneryObjects){
      const hides=!this.state.editing && visibleActors.some(({sprite})=>
        sprite.depth<image.depth && faceHidden(sprite.x-image.x,sprite.y-image.y,sprite.displayHeight*.52,w,h));
      const target=hides ? .46 : 1;
      image.setAlpha(instant?target:Phaser.Math.Linear(image.alpha,target,Math.min(1,delta/110)));
    }
    for(const {graphic,image} of this.machines)graphic.setAlpha(image.alpha);
    for(const edge of this.cutaways){
      const near=points.some(p=>Math.abs(p.x-edge.x)<edge.w/2+15 && p.y<=edge.y+10 && p.y>edge.y-55);
      const target=near || this.state.editing ? .18 : 1;
      edge.wall.setAlpha(instant?target:Phaser.Math.Linear(edge.wall.alpha,target,Math.min(1,delta/95)));
    }
    for (const door of this.doors) {
      const previous = door.open;
      advanceDoor(door, points, time, delta, instant);
      if(!instant&&previous===0&&door.open>0)this.state.cue?.('door',door);
      if (previous !== door.open) paintDoor(door.graphic, door.open, this.viewport.stretch);
    }
    const published = this.state.signal?.online && this.state.signal.events?.some(event =>
      event.id.startsWith('publication-') && event.occurredAt <= Date.now() && Date.now()-event.occurredAt<120000);
    for (const station of this.stations) {
      const { prop, image, graphic } = station;
      graphic.setAlpha(image.alpha);
      const id = prop.agentId ?? "";
      const active = seatedIds.has(id);
      const step = instant ? 1 : delta / 350;
      station.amount = Phaser.Math.Clamp(station.amount + (active ? step : -step), 0, 1);
      const status = this.actors.get(id)?.agent.status;
      const working = active && status === "working";
      const notice = this.state.signal?.online && (status === "review" || status === "blocked") ? status : undefined;
      const frame = working && !instant ? Math.floor(time / 185) : 0;
      const key = [id, station.role, image.x, image.y, image.depth, station.amount, working, published, notice, frame].join(":");
      if (station.lastPaint === key) continue;
      station.lastPaint = key;
      paintStation(
        graphic.clear().setDepth(image.depth + 1),
        image.x,
        image.y,
        image.displayWidth,
        prop.workstationModel ?? "desktop",
        working,
        station.amount,
        instant ? 0 : time,
        image.angle,
        station.role, published, id, notice,
      );
    }
    if (this.sun.daylight < 1 && !this.exterior && !this.dedicatedSky) {
      const occupied = this.state.areas.map((area) => {
        const plan=this.suites.get(area.id);
        if(!plan)return this.lobby.length>0 || points.length>0;
        for(const actor of this.actors.values()){
          if(actor.agent.status==='offline')continue;
          const dy=actor.point.y-area.y*6.4;
          if(Math.abs(dy)>=100)continue;
          const dx=actor.point.x-area.x*10;
          if(plan.facade.inset && Math.abs(dx)<opening && dy>98-plan.facade.inset)continue;
          const cut=dy<94-plan.facade.depth?0:dx<0?plan.facade.left:plan.facade.right;
          if(Math.abs(dx)<plan.width/2-cut)return true;
        }
        return false;
      });
      const workingStations = this.state.props.filter(
        (prop) =>
          prop.kind === "workstation" &&
          seatedIds.has(prop.agentId ?? "") &&
          this.actors.get(prop.agentId ?? "")?.agent.status === "working",
      );
      const signature = JSON.stringify([
        this.state.areas,
        occupied,
        this.state.nightBrightness,
        workingStations,
      ]);
      if (!this.lamps) this.lamps = this.add.graphics().setDepth(2001);
      this.lamps
        .setScale(this.viewport.stretch, 1)
        .setVisible(true)
        .setAlpha(1 - this.sun.daylight);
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
        ? visibleActors[Math.floor(time / 14000) % Math.max(1, visibleActors.length)]
        : undefined;
    const star=story && visibleActors.find(a=>a.agent.id===story.lead);
    const followed = visibleActors.find(a=>a.agent.id===followKey) || star || automatic;
    const peer=star && visibleActors.find(a=>a.agent.id===story?.peer);
    const close=peer && star && followed===star && Math.hypot(peer.sprite.x-star.sprite.x,peer.sprite.y-star.sprite.y)<198;
    const tv=this.state.watchOnly;
    const wide=tv && (this.state.reducedMotion||time-this.shotStart<1800);
    const targetZoom=wide?1:this.cameras.main.width<700?(followed?1.12:1):tv&&close?1.84:tv&&star?1.67:followed?1.45:1;
    const ease=tv?1-Math.exp(-Math.min(100,delta)/940):.035;
    const camera = this.cameras.main;
    camera.setZoom(
      Phaser.Math.Linear(
        camera.zoom,
        this.manualCamera ? this.userZoom : targetZoom,
        this.state.reducedMotion ? 1 : tv ? ease : 0.04,
      ),
    );
    if (!this.manualCamera) {
      const cx = close ? (peer.sprite.x+star.sprite.x)/2 : followed?.sprite.x ?? this.viewport.worldWidth / 2,
        cy = close ? (peer.sprite.y+star.sprite.y)/2-18 : followed ? followed.sprite.y - followed.sprite.displayHeight * .4 : H / 2;
      camera.scrollX = Phaser.Math.Linear(
        camera.scrollX,
        cx - camera.width / 2,
        this.state.reducedMotion ? 1 : ease,
      );
      camera.scrollY = Phaser.Math.Linear(camera.scrollY, cy - H / 2, this.state.reducedMotion ? 1 : ease);
    }
  }
}
