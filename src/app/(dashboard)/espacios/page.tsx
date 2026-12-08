import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import EspaciosClient from "./espacios-client";

export default async function EspaciosPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/iniciar-sesion");

  let espaciosData: {
    id: string;
    nombre: string;
    codigo_moneda: string;
    created_at: string;
    zona_horaria?: string;
    tipo_espacio?: string;
    contactos: { count: number }[];
    prestamos: { count: number }[];
    cuentas_dinero?: { count: number }[];
    transacciones?: { count: number }[];
  }[] = [];

  const [espaciosRes, perfilRes] = await Promise.all([
    supabase
      .from("espacios_trabajo")
      .select(
        `id, nombre, codigo_moneda, zona_horaria, tipo_espacio, created_at,
         contactos(count),
         prestamos(count),
         cuentas_dinero(count),
         transacciones(count)`
      )
      .order("created_at", { ascending: true }),
    supabase
      .from("perfiles")
      .select("color_acento")
      .eq("id", user.id)
      .maybeSingle(),
  ]);

  if (espaciosRes.error) {
    const fallbackRes = await supabase
      .from("espacios_trabajo")
      .select(
        `id, nombre, codigo_moneda, zona_horaria, created_at,
         contactos(count),
         prestamos(count),
         cuentas_dinero(count),
         transacciones(count)`
      )
      .order("created_at", { ascending: true });
    espaciosData = (fallbackRes.data ?? []).map((e) => ({ ...e, tipo_espacio: "mixto" }));
  } else {
    espaciosData = espaciosRes.data ?? [];
  }

  return (
    <EspaciosClient
      espacios={espaciosData}
      userEmail={user.email ?? ""}
      initialColorAcento={perfilRes.data?.color_acento ?? "verde"}
    />
  );
}
