import { origin, publicSite } from "../../../packages/seo";
export default function robots() {
  return {
    rules: { userAgent: "*", disallow: publicSite ? "/api/" : "/" },
    sitemap: origin + "/sitemap.xml",
  };
}
