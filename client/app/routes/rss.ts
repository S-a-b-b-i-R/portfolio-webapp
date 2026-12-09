// Resource route, prerendered to build/client/rss.xml.
import { rss } from "~/lib/feeds.server";

export const loader = rss;
