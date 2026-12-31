import { Install } from "./install";
export const viewport = { themeColor: "#112f2c" };
import "./style.css";
import { origin, publicSite } from "../packages/seo";
import Link from "next/link";
export const metadata = {
  manifest: "/manifest.webmanifest",
  icons: { icon: "/192.png", apple: "/180.png" },
  metadataBase: new URL(origin),
  title: { default: "Hub Sorte", template: "%s · Hub Sorte" },
  robots: { index: publicSite, follow: publicSite },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR">
      <body>
        <header>
          <div className="wrap top">
            <Link className="brand" href="/">
              <svg
                width="34"
                height="34"
                viewBox="0 0 40 40"
                fill="currentColor"
                aria-hidden
              >
                {[0, 90, 180, 270].map((a) => (
                  <path
                    key={a}
                    transform={"rotate(" + a + " 20 20)"}
                    d="M18 18H9C-1 18-1 5 6 6C5 -1 18 -1 18 9Z"
                  />
                ))}
              </svg>
              Hub<span>Sorte</span>
            </Link>
            <nav>
              <Link href="/">Resultados</Link>
              <Link href="/calendario">Calendário</Link>
              <Link href="/ferramentas/probabilidades">Probabilidades</Link>
            </nav>
            <Link href="/ferramentas/conferidor" className="check">
              ✓ Conferir jogo
            </Link>
          </div>
        </header>
        <main className="wrap">
          {!publicSite && (
            <div className="demo">
              Prévia independente · Acervo parcial, sem atualização ao vivo
            </div>
          )}
          {children}
          <Install />
        </main>
        <footer>
          <div className="wrap">
            <b>Hub Sorte</b> · Portal independente, sem vínculo com a CAIXA.
            Confirme os resultados no{" "}
            <a href="https://loterias.caixa.gov.br/">portal oficial</a>.
            <p>
              18+ · Jogue com responsabilidade. Resultados passados não alteram
              as chances de um sorteio independente.
            </p>
            <div className="flex flex-wrap gap-5">
              {["Metodologia", "Privacidade", "Termos", "Contato"].map((t) => (
                <Link href={"/" + t.toLowerCase()} key={t}>
                  {t}
                </Link>
              ))}
            </div>
          </div>
        </footer>
      </body>
    </html>
  );
}
