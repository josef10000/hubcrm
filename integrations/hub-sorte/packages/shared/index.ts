export const money = (n: number | null) =>
  n === null
    ? "Não informado"
    : (n / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
export const date = (s: string) => s.split("-").reverse().join("/");
export const pad = (n: number) => String(n).padStart(2, "0");
