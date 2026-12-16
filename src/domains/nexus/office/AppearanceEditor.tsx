import { useState } from "react";
import { RotateCcw, RotateCw } from "lucide-react";
import { HubSelect } from "@/shared/components/HubSelect";
import { HabblaudCharacter, officeAppearance } from "../officeArt/HabblaudCharacter";
import { wardrobeOptions, type OfficeAppearance } from "../officeArt/wardrobe";
import type { Facing, Pose } from "../officeArt/art/api";
import "./AppearanceEditor.css";

const directions: Facing[] = [
  "down",
  "down-left",
  "left",
  "up-left",
  "up",
  "up-right",
  "right",
  "down-right",
];
const activities = {
  stand: "Em pé",
  walk: "Andando",
  type: "Digitando",
  sit: "Sentado",
  drink: "Tomando café",
  cheer: "Comemorando",
  talk: "Conversando",
};
const categories = ["Rosto", "Roupa", "Acessórios", "Corpo e gestos"] as const;

interface EditorProps {
  seed: number;
  name: string;
  color: string;
  changeColor: (color: string) => void;
  value: OfficeAppearance;
  onChange: (appearance: OfficeAppearance) => void;
  reset: () => void;
}

export function AppearanceEditor({ seed, name, color, changeColor, value, onChange, reset }: EditorProps) {
  const [section, selectSection] = useState<(typeof categories)[number]>("Rosto");
  const [angle, rotate] = useState(0);
  const [pose, setPose] = useState<Pose>("stand");
  const current = {
    gesture: "normal",
    costume: "none",
    ...officeAppearance(seed, color, value, name),
    ...value,
  };
  const select = (key: keyof typeof wardrobeOptions, label: string) => (
    <label>
      {label}
      <HubSelect
        aria-label={label}
        value={current[key]}
        onChange={(event) => onChange({ ...value, [key]: event.target.value })}
      >
        {Object.entries(wardrobeOptions[key]).map(([id, title]) => (
          <option key={id} value={id}>
            {title}
          </option>
        ))}
      </HubSelect>
    </label>
  );
  const swatch = (
    key: "hair" | "skin" | "eyes" | "top" | "topAccent" | "bottom" | "shoes" | "accessoryColor" | "lanyard",
    label: string,
  ) => (
    <label>
      {label}
      <input
        type="color"
        value={current[key] ?? "#ffd56f"}
        onChange={(e) =>
          key === "top" ? changeColor(e.target.value) : onChange({ ...value, [key]: e.target.value })
        }
      />
    </label>
  );
  return (
    <section aria-label="Personalizar personagem" className="office-outfit">
      <div className="office-outfit-view">
        <div>
          <button type="button" aria-label="Girar para a esquerda" onClick={() => rotate((angle + 7) % 8)}>
            <RotateCcw size={16} />
          </button>
          <HabblaudCharacter
            seed={seed}
            name={name}
            outfit={color}
            custom={value}
            facing={directions[angle]}
            pose={pose}
          />
          <button type="button" aria-label="Girar para a direita" onClick={() => rotate((angle + 1) % 8)}>
            <RotateCw size={16} />
          </button>
        </div>
        <div className="office-form-row">
          <label>
            Prévia
            <HubSelect value={pose} onChange={(event) => setPose(event.target.value as Pose)}>
              {Object.entries(activities).map(([key, title]) => (
                <option value={key} key={key}>
                  {title}
                </option>
              ))}
            </HubSelect>
          </label>
          <button type="button" onClick={reset}>
            Restaurar visual
          </button>
        </div>
      </div>
      <div className="office-look-nav" role="group" aria-label="Partes do visual">
        {categories.map((title) => (
          <button
            type="button"
            key={title}
            aria-pressed={section === title}
            onClick={() => selectSection(title)}
          >
            {title}
          </button>
        ))}
      </div>
      <div className="office-form-row office-look-choices">
        {section === "Rosto" && (
          <>
            {select("hairStyle", "Penteado")}
            {select("hairVariant", "Acabamento")}
            {select("face", "Formato do rosto")}
            {select("facialHair", "Barba")}
            {swatch("skin", "Pele")}
            {swatch("hair", "Cabelo")}
            {swatch("eyes", "Olhos")}
          </>
        )}
        {section === "Roupa" && (
          <>
            {select("topStyle", "Peça superior")}
            {select("pattern", "Estampa")}
            {select("bottomStyle", "Peça inferior")}
            {swatch("top", "Cor principal")}
            {swatch("topAccent", "Detalhes")}
            {swatch("bottom", "Cor inferior")}
            {swatch("shoes", "Calçados")}
            <label className="office-outfit-check">
              <input
                type="checkbox"
                checked={!!value.seasonal}
                onChange={(e) => onChange({ ...value, seasonal: e.target.checked })}
              />
              Adaptar ao clima
            </label>
          </>
        )}
        {section === "Acessórios" && (
          <>
            {select("accessory", "Acessório")}
            {swatch("accessoryColor", "Cor do acessório")}
            {select("costume", "Fantasia")}
            <label className="office-outfit-check">
              <input
                type="checkbox"
                checked={!!current.watch}
                onChange={(e) => onChange({ ...value, watch: e.target.checked })}
              />
              Relógio
            </label>
            <label className="office-outfit-check">
              <input
                type="checkbox"
                checked={!!current.lanyard}
                onChange={(e) => onChange({ ...value, lanyard: e.target.checked ? "#ffd56f" : null })}
              />
              Crachá
            </label>
            {current.lanyard && swatch("lanyard", "Cor do cordão")}
          </>
        )}
        {section === "Corpo e gestos" && (
          <>
            {select("height", "Altura")}
            {select("build", "Porte")}
            {select("look", "Silhueta")}
            {select("gesture", "Gestos")}
          </>
        )}
      </div>
      {section === "Roupa" && value.seasonal && (
        <p className="office-editor-note">
          No mapa, o agente usa jaqueta e calça abaixo de 17 °C e camiseta acima de 26 °C. A prévia mostra a
          roupa de base.
        </p>
      )}
      {section === "Corpo e gestos" && (
        <p className="office-editor-note">A personalidade na aba Agente define o ritmo da caminhada.</p>
      )}
    </section>
  );
}
