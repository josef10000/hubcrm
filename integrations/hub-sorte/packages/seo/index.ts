export const origin =
  process.env.SITE_URL || "https://hubsymples-sorte.vercel.app";
export const publicSite =
  process.env.PUBLIC_READY !== "false" && origin.startsWith("https://");
export const meta = (title: string, path: string, description: string) => ({
  title,
  description,
  alternates: { canonical: path },
  openGraph: {
    title,
    description,
    url: path,
    type: "website" as const,
    locale: "pt_BR",
  },
});
