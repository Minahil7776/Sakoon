import SakoonHome from "@/components/home/SakoonHome";
import { currentUser } from "@/lib/booking";
import { homeForRole } from "@/lib/role-routes";
import { SPECIALIZATIONS } from "@/lib/options.mjs";
import { redirect } from "next/navigation";
import "./dashboard/client.css";

export const metadata = { title: "Sakoon: find a psychologist online" };

export default async function Page() {
  const user = await currentUser();
  if (user) redirect(homeForRole(user.role));
  return <SakoonHome specializations={SPECIALIZATIONS} />;
}
