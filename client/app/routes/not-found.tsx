import { NotFound } from "~/components/not-found";
import { site } from "~/content/site";

export function meta() {
  return [
    { title: `Page not found · ${site.name}` },
    { name: "robots", content: "noindex" },
  ];
}

export default NotFound;
