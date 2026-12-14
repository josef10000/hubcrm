import type { Pose } from "../../officeArt/art/api";

/** Stage durations start when the character reaches the activity, not during travel. */
export function officeActivity(
  label: string,
  elapsed: number,
): { pose: Pose; label: string } {
  if (label.includes("café"))
    return elapsed < 4500
      ? { pose: "use", label: "Preparando café" }
      : { pose: "drink", label: "Tomando café" };
  if (label.includes("tacada"))
    return { pose: "play", label: "Jogando sinuca" };
  if (label.includes("jogada"))
    return { pose: "stand", label: "Esperando a vez" };
  if (label.includes("Conversando"))
    return {
      pose: elapsed % 7000 < 4000 ? "talk" : "stand",
      label: "Conversando",
    };
  if (label === "Aguardando elevador") return { pose: "wait", label };
  if (label === "Passeando" && elapsed % 19000 < 1600)
    return {pose: "stretch", label};
  if (label === "Lendo") return { pose: "read", label };
  if (label.includes("ideias")) return { pose: "use", label };
  if (label === "Descansando") return { pose: "sit", label };
  return { pose: "stand", label };
}
