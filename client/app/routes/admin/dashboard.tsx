import { redirect } from "react-router";

// No overview page yet: start on projects (posts are one link away).
export function clientLoader() {
  return redirect("/admin/projects");
}

export default function Dashboard() {
  return null;
}
