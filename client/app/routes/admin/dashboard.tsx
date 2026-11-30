import { redirect } from "react-router";

// Projects is the only section so far; blog and messages join it later.
export function clientLoader() {
  return redirect("/admin/projects");
}

export default function Dashboard() {
  return null;
}
