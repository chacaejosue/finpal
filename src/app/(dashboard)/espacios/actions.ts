"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { workspaceSchema } from "@/lib/validations/workspace";
import { checkRateLimit, QUOTAS } from "@/lib/rate-limit";
import { isValidUuid, sanitizeText } from "@/lib/security";

// ── Listar espacios del usuario autenticado ───────────────────────────────
export async function getEspacios() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/iniciar-sesion");

  const { data, error } = await supabase
    .from("espacios_trabajo")
    .select(`
      id, nombre, codigo_moneda, zona_horaria, tipo_espacio, created_at,
      miembros_espacio(rol),
      contactos(count),
      prestamos(count),
      cuentas_dinero(count),
      transacciones(count)
    `)
    .order("created_at", { ascending: true });

  if (error) {
    // Fallback retrocompatible si la migración 10 aún no fue aplicada
    const fallback = await supabase
      .from("espacios_trabajo")
      .select(`
        id, nombre, codigo_moneda, zona_horaria, created_at,
        miembros_espacio(rol),
        contactos(count),
        prestamos(count),
        cuentas_dinero(count),
        transacciones(count)
      `)
      .order("created_at", { ascending: true });
    if (fallback.error) throw new Error(fallback.error.message);
    return (fallback.data ?? []).map((e) => ({ ...e, tipo_espacio: "mixto" as const }));
  }
  return data ?? [];
}

// ── Crear un nuevo espacio de trabajo ────────────────────────────────────
export async function crearEspacio(formData: FormData) {
  const raw = {
    name: formData.get("name"),
    currencyCode: formData.get("currencyCode") ?? "BOB",
    timezone: formData.get("timezone") ?? "America/La_Paz",
    tipoEspacio: formData.get("tipoEspacio") ?? "mixto",
  };

  const parsed = workspaceSchema.safeParse(raw);
  if (!parsed.success) return { error: parsed.error.flatten().fieldErrors };

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/iniciar-sesion");

  const rl = await checkRateLimit({
    action: "mutation:workspace",
    limit: 10,
    windowMs: 60_000,
    identifier: user.id,
  });
  if (!rl.allowed) return { error: { _global: [rl.message!] } };

  const { count } = await supabase
    .from("espacios_trabajo")
    .select("id", { count: "exact", head: true })
    .eq("propietario_id", user.id);

  if ((count ?? 0) >= QUOTAS.MAX_WORKSPACES_PER_USER) {
    return {
      error: {
        _global: [
          `Has alcanzado el límite máximo de ${QUOTAS.MAX_WORKSPACES_PER_USER} espacios de trabajo por cuenta.`,
        ],
      },
    };
  }

  let { error } = await supabase.from("espacios_trabajo").insert({
    nombre: parsed.data.name,
    codigo_moneda: parsed.data.currencyCode,
    zona_horaria: parsed.data.timezone,
    tipo_espacio: parsed.data.tipoEspacio,
    propietario_id: user.id,
  });

  if (error && error.message.toLowerCase().includes("tipo_espacio")) {
    const retry = await supabase.from("espacios_trabajo").insert({
      nombre: parsed.data.name,
      codigo_moneda: parsed.data.currencyCode,
      zona_horaria: parsed.data.timezone,
      propietario_id: user.id,
    });
    error = retry.error;
  }

  if (error) return { error: { _global: [error.message] } };

  revalidatePath("/espacios");
  return { success: true };
}

// ── Eliminar un espacio (solo el propietario puede hacerlo) ──────────────
export async function eliminarEspacio(espacioId: string) {
  if (!isValidUuid(espacioId)) return { error: "Identificador de espacio no válido" };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/iniciar-sesion");

  const { error } = await supabase
    .from("espacios_trabajo")
    .delete()
    .eq("id", espacioId)
    .eq("propietario_id", user.id);

  if (error) return { error: error.message };

  revalidatePath("/espacios");
  return { success: true };
}

// ── Actualizar zona horaria del espacio de trabajo ────────────────────────
export async function actualizarZonaHorariaEspacio(espacioId: string, zonaHoraria: string) {
  if (!isValidUuid(espacioId)) return { error: "Identificador de espacio no válido" };
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/iniciar-sesion");

  const { error } = await supabase
    .from("espacios_trabajo")
    .update({ zona_horaria: zonaHoraria })
    .eq("id", espacioId);

  if (error) return { error: error.message };

  revalidatePath("/configuracion");
  revalidatePath("/inicio");
  revalidatePath("/espacios");
  return { success: true };
}

// ── Actualizar moneda o nombre del espacio de trabajo ─────────────────────
export async function actualizarMonedaEspacio(espacioId: string, codigoMoneda: string) {
  if (!isValidUuid(espacioId)) return { error: "Identificador de espacio no válido" };
  const validCurrencies = ["BOB", "USD", "PEN", "COP", "MXN", "ARS", "EUR", "BRL", "CLP"];
  const norm = codigoMoneda.trim().toUpperCase();
  if (!validCurrencies.includes(norm)) return { error: "Moneda no soportada" };

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/iniciar-sesion");

  const { error } = await supabase
    .from("espacios_trabajo")
    .update({ codigo_moneda: norm })
    .eq("id", espacioId);

  if (error) return { error: error.message };

  revalidatePath("/configuracion");
  revalidatePath("/inicio");
  revalidatePath("/espacios");
  return { success: true };
}

export async function actualizarNombreEspacio(espacioId: string, nuevoNombre: string) {
  if (!isValidUuid(espacioId)) return { error: "Identificador de espacio no válido" };
  const clean = sanitizeText(nuevoNombre, 100);
  if (!clean) return { error: "El nombre del espacio no puede estar vacío" };

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/iniciar-sesion");

  const { error } = await supabase
    .from("espacios_trabajo")
    .update({ nombre: clean })
    .eq("id", espacioId);

  if (error) return { error: error.message };

  revalidatePath("/configuracion");
  revalidatePath("/inicio");
  revalidatePath("/espacios");
  return { success: true };
}

export async function actualizarTipoEspacio(
  espacioId: string,
  tipoEspacio: "personal" | "prestamos" | "mixto",
) {
  if (!isValidUuid(espacioId)) return { error: "Identificador de espacio no válido" };
  if (!["personal", "prestamos", "mixto"].includes(tipoEspacio)) {
    return { error: "Tipo de espacio no válido" };
  }

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/iniciar-sesion");

  const { error } = await supabase
    .from("espacios_trabajo")
    .update({ tipo_espacio: tipoEspacio })
    .eq("id", espacioId);

  if (error) return { error: error.message };

  revalidatePath("/configuracion");
  revalidatePath("/inicio");
  revalidatePath("/espacios");
  return { success: true };
}
