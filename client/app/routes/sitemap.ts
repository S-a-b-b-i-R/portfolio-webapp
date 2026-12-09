// Resource route, prerendered to build/client/sitemap.xml.
import { sitemap } from "~/lib/feeds.server";

export const loader = sitemap;
