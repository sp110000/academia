import { exigirSesion } from "@/lib/sesion";
export const dynamic = "force-dynamic";
export default async function LayoutCampus({ children }: { children: React.ReactNode }) {
  await exigirSesion();
  return <>{children}</>;
}
