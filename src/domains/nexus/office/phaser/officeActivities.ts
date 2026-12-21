import type { Pose } from "../../officeArt/art/api";

/** Stage durations start when the character reaches the activity, not during travel. */
export function officeActivity(label: string, elapsed: number): { pose: Pose; label: string } {
  if (label === "Hidratação") return { pose: elapsed < 600 ? "use" : "drink", label };
  if (label === "Devolvendo a bandeja") return { pose: "use", label };
  if (label === "Regando") return {pose:"use",label:elapsed<4000?"Podando":elapsed<8000?"Plantando":elapsed<13500?label:"Brotando"};
  if (["Com halteres","Na puxada","No supino"].includes(label)) {
    const pose = label === "Com halteres" ? "use" : "sit";
    return {pose,label:elapsed<2500?"Ajustando a carga":label+" · "+Math.min(8,1+Math.floor((elapsed-2500)/2000))+"/8"};
  }
  if (label === "Cuidando do cão" || label === "Alimentando o gato") return {pose:"use",label:elapsed<6500?label:"Fazendo carinho"};
  if (/Observando estrelas|Explorando a Lua|Observando planetas/.test(label) && elapsed < 3000) return {pose:"use",label:"Ajustando o telescópio"};
  if(label==='Na recepção')return {pose:'talk',label};
  if(label==='Validando crachá')return {pose:'use',label};
  if(label==='Editando áudio')return {pose:elapsed%4300<3600?'type':'sit',label};
  if(label==='Folheando revistas')return {pose:'read',label};
  if(['Regando','Cuidando das flores','No lavatório','Desenhando','Mixando áudio','Escolhendo livro','Devolvendo livro','Consultando rotas'].includes(label))return {pose:'use',label};
  if (label === "Na ducha"  || label === "Pegando água")
    return { pose: label === "Pegando água" && elapsed > 3000 ? "drink" : "use", label };
  if (label === "Assistindo") return { pose: "sit", label };
  if (label === "Gravando") return { pose: elapsed % 4400 < 3400 ? "talk" : "stand", label };
  if (label === "No terraço" || label === "No jardim")
    return { pose: elapsed % 10000 > 8500 ? "stretch" : "stand", label };
  if (["Pedalando", "Remando", "No supino", "Na puxada"].includes(label)) return { pose: "sit", label };
  if (label === "Na esteira" || label === "No elíptico") return { pose: "run", label };
  if (label === "Com halteres" || label === "Treino de boxe") return { pose: "use", label };
  if (label === "Escolhendo o lanche")
    return { pose: "use", label: elapsed < 2600 ? label : elapsed < 4200 ? "Pagando" : "Pegando a bandeja" };
  if (label === "Almoçando") return { pose: "sit", label };
  if (label === "Jogando") return { pose: elapsed % 9000 > 8200 ? "cheer" : "play", label };
  if (label === "Em pausa") return { pose: elapsed % 14500 > 12800 ? "stretch" : "stand", label };
  if (label === "Observando a tacada") return { pose: "stand", label };
  if (label.includes("café")) {
    if (elapsed < 4500) return { pose: "use", label: "Preparando café" };
    const sip = (elapsed - 4500) % 12500;
    return sip < 3000
      ? { pose: "drink", label: "Tomando café" }
      : { pose: "stand", label: "Pausa para café" };
  }
  if (label.includes("tacada")) return { pose: "play", label: "Jogando sinuca" };
  if (label.includes("jogada")) return { pose: "stand", label: "Esperando a vez" };
  if (label.startsWith("Conversando")) return { pose: "talk", label: "Conversando" };
  if (label.startsWith("Ouvindo")) return { pose: "stand", label: "Ouvindo" };
  if (label === "Aguardando elevador") return { pose: "wait", label };
  if (label === "Passeando" && elapsed % 19000 < 1600) return { pose: "stretch", label };
  if (label === "Lendo") return { pose: "read", label };
  if (label.includes("ideias")) {
    const stage = elapsed % 16000;
    return stage >= 3500 && stage < 8000
      ? { pose: "use", label: "Anotando" }
      : { pose: "stand", label: "Consultando o quadro" };
  }
  if (label === "Descansando") return { pose: "sit", label };
  return { pose: "stand", label };
}
