import type { LiftRegistry } from "./liftTraffic";
import type { Conditions } from "./sky";
import type {
  OfficeAgent,
  OfficeArea,
  OfficeProp,
  OfficeMeeting,
} from "../officeModel";
export interface OfficeSceneState {
  openLift?: () => void;
  furnitureArt?:Record<string,HTMLImageElement>;
  agents: OfficeAgent[];
  areas: OfficeArea[];
  props: OfficeProp[];
  cameraKey?: string;
  floorId: string;
  registry?: LiftRegistry;
  floorColor: string;
  floorStyle: string;
  editing: boolean;
  animated: boolean;
  reducedMotion: boolean;
  selectedId: string;
  followId?: string;
  autoCamera?: boolean;
  selectedProps?: string[];
  selectProp?: (id: string, multiple: boolean) => void;
  lighting: string;
  weather?: Conditions;
  saleUntil?: number;
  nightBrightness?: number;
  season?: string;
  celebration?: string;
  meeting?: OfficeMeeting | null;
  select: (agent: OfficeAgent) => void;
  move: (positions: Array<{ id: string; x: number; y: number }>) => void;
}
