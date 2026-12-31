import Link from "next/link";
export default function NotFound() {
  return (
    <>
      <h1>Página indisponível</h1>
      <Link href="/">Voltar aos resultados →</Link>
    </>
  );
}
