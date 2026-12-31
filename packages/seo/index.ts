export const origin = process.env.SITE_URL || "http://localhost:3000";
export const publicSite =
  process.env.PUBLIC_READY === "true" && origin.startsWith("https://");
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
