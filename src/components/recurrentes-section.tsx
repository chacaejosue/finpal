"use client";

import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  CalendarClock,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Loader2,
  Pause,
  Play,
  Plus,
  Repeat,
  Trash2,
  ArrowDownLeft,
  ArrowUpRight,
  X,
} from "lucide-react";
import { money, rel, useDashboard } from "@/lib/dashboard-context";
import { useEspacio } from "@/lib/espacio-context";
import {
  getMovimientosRecurrentes,
  crearMovimientoRecurrente,
  toggleMovimientoRecurrente,
  eliminarMovimientoRecurrente,
  ejecutarMovimientoRecurrente,
  type MovimientoRecurrente,
} from "@/app/(dashboard)/movimientos/recurrentes-actions";

const FREQ_LABELS: Record<MovimientoRecurrente["frecuencia"], string> = {
  semanal: "Semanal",
  quincenal: "Quincenal",
  mensual: "Mensual",
  anual: "Anual",
};

export function RecurrentesSection({
  espacioId,
  onExecuted,
}: {
  espacioId: string;
  onExecuted: () => Promise<void>;
}) {
  const { cuentas, setSuccessNotice } = useDashboard();
  const { zonaHoraria } = useEspacio();
  const [items, setItems] = useState<MovimientoRecurrente[]>([]);
  const [loading, setLoading] = useState(true);
  const [migrationPending, setMigrationPending] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [saving, setSaving] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);

  // Form state
  const [tipo, setTipo] = useState<"ingreso" | "gasto">("ingreso");
  const [nombre, setNombre] = useState("");
  const [monto, setMonto] = useState("");
  const [cuentaId, setCuentaId] = useState("");
  const [categoriaNombre, setCategoriaNombre] = useState("");
  const [frecuencia, setFrecuencia] = useState<"semanal" | "quincenal" | "mensual" | "anual">("mensual");
  const [diaEjecucion, setDiaEjecucion] = useState("1");

  const load = useCallback(async () => {
    if (!espacioId) return;
    setLoading(true);
    try {
      const res = await getMovimientosRecurrentes(espacioId);
      setItems(res.items);
      setMigrationPending(Boolean(res.migrationPending));
    } finally {
      setLoading(false);
    }
  }, [espacioId]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    if (!cuentaId && cuentas.length > 0) {
      setCuentaId(cuentas[0].id);
    }
  }, [cuentas, cuentaId]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!espacioId || !cuentaId) return;
    setSaving(true);
    try {
      const res = await crearMovimientoRecurrente(espacioId, {
        tipo,
        nombre,
        monto: Number(monto),
        cuenta_dinero_id: cuentaId,
        categoria_nombre: categoriaNombre,
        frecuencia,
        dia_ejecucion: Number(diaEjecucion) || 1,
      });
      if (res.error) {
        setSuccessNotice(res.error);
      } else {
        setSuccessNotice("Ingreso/gasto fijo guardado.");
        setNombre("");
        setMonto("");
        setCategoriaNombre("");
        setShowAdd(false);
        await load();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleEjecutar = async (item: MovimientoRecurrente) => {
    setBusyId(item.id);
    try {
      const res = await ejecutarMovimientoRecurrente(item.id, espacioId, zonaHoraria);
      if (res.error) {
        setSuccessNotice(res.error);
      } else {
        setSuccessNotice(res.message ?? "Movimiento registrado");
        await Promise.all([load(), onExecuted()]);
      }
    } finally {
      setBusyId(null);
    }
  };

  const handleToggle = async (item: MovimientoRecurrente) => {
    setBusyId(item.id);
    try {
      await toggleMovimientoRecurrente(item.id, espacioId, !item.activo);
      await load();
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (item: MovimientoRecurrente) => {
    setBusyId(item.id);
    try {
      await eliminarMovimientoRecurrente(item.id, espacioId);
      setSuccessNotice("Recurrente eliminado.");
      await load();
    } finally {
      setBusyId(null);
    }
  };

  const currentMonthPrefix = new Date().toISOString().slice(0, 7);

  if (migrationPending) {
    return null;
  }

  return (
    <div className="bg-surface-container-lowest rounded-2xl border border-surface-container-high/60 px-4 py-3 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="flex items-center gap-2 text-left cursor-pointer group"
        >
          <div className="w-7 h-7 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
            <Repeat className="w-3.5 h-3.5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-heading text-xs sm:text-sm font-bold text-on-surface group-hover:text-primary transition-colors">
                Ingresos y gastos fijos
              </span>
              {!loading && (
                <span className="font-mono text-[10px] px-1.5 py-0.5 rounded-md bg-surface-container text-on-surface-variant">
                  {items.length}
                </span>
              )}
              {expanded ? (
                <ChevronUp className="w-3.5 h-3.5 text-on-surface-variant" />
              ) : (
                <ChevronDown className="w-3.5 h-3.5 text-on-surface-variant" />
              )}
            </div>
          </div>
        </button>

        <button
          type="button"
          onClick={() => {
            setExpanded(true);
            setShowAdd((v) => !v);
          }}
          disabled={cuentas.length === 0}
          className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-lg bg-primary/10 hover:bg-primary/20 text-primary text-[11px] font-semibold transition-colors cursor-pointer disabled:opacity-50"
        >
          {showAdd ? <X className="w-3 h-3" /> : <Plus className="w-3 h-3" />}
          <span>{showAdd ? "Cerrar" : "Agregar fijo"}</span>
        </button>
      </div>

      <AnimatePresence initial={false}>
        {expanded && (
          <motion.div
            key="recurrentes-body"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden space-y-3"
          >
            <AnimatePresence initial={false}>
              {showAdd && (
                <motion.form
                  key="recurrentes-add-form"
                  initial={{ height: 0, opacity: 0, y: -4 }}
                  animate={{ height: "auto", opacity: 1, y: 0 }}
                  exit={{ height: 0, opacity: 0, y: -4 }}
                  transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                  onSubmit={handleCreate}
                  className="overflow-hidden p-3.5 rounded-xl bg-surface-container-low/70 border border-surface-container-high/70 space-y-3"
                >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5">
            <div className="flex rounded-xl overflow-hidden border border-surface-container-high/80 bg-surface-container-lowest">
              <button
                type="button"
                onClick={() => setTipo("ingreso")}
                className={`flex-1 py-2 text-xs font-semibold cursor-pointer transition-colors ${
                  tipo === "ingreso" ? "bg-emerald-600 text-white" : "text-on-surface-variant hover:text-on-surface"
                }`}
              >
                Ingreso
              </button>
              <button
                type="button"
                onClick={() => setTipo("gasto")}
                className={`flex-1 py-2 text-xs font-semibold cursor-pointer transition-colors ${
                  tipo === "gasto" ? "bg-rose-600 text-white" : "text-on-surface-variant hover:text-on-surface"
                }`}
              >
                Gasto
              </button>
            </div>

            <input
              type="text"
              required
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              placeholder={tipo === "ingreso" ? "Ej. Sueldo mensual" : "Ej. Alquiler, Internet"}
              className="lg:col-span-2 h-9 px-3 rounded-xl bg-surface-container-lowest border border-surface-container-high/80 text-xs text-on-surface focus:outline-none focus:border-primary"
            />

            <input
              type="number"
              step="0.01"
              min="0.01"
              required
              value={monto}
              onChange={(e) => setMonto(e.target.value)}
              placeholder="Monto"
              className="h-9 px-3 rounded-xl bg-surface-container-lowest border border-surface-container-high/80 text-xs text-on-surface focus:outline-none focus:border-primary"
            />

            <select
              value={cuentaId}
              onChange={(e) => setCuentaId(e.target.value)}
              className="h-9 px-2.5 rounded-xl bg-surface-container-lowest border border-surface-container-high/80 text-xs text-on-surface focus:outline-none focus:border-primary"
            >
              {cuentas.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nombre}
                </option>
              ))}
            </select>

            <div className="flex gap-1.5">
              <select
                value={frecuencia}
                onChange={(e) => setFrecuencia(e.target.value as MovimientoRecurrente["frecuencia"])}
                className="flex-1 h-9 px-2 rounded-xl bg-surface-container-lowest border border-surface-container-high/80 text-xs text-on-surface focus:outline-none focus:border-primary"
              >
                <option value="mensual">Mensual</option>
                <option value="quincenal">Quincenal</option>
                <option value="semanal">Semanal</option>
                <option value="anual">Anual</option>
              </select>
              <input
                type="number"
                min={1}
                max={31}
                value={diaEjecucion}
                onChange={(e) => setDiaEjecucion(e.target.value)}
                title="Día del mes"
                className="w-14 h-9 px-2 rounded-xl bg-surface-container-lowest border border-surface-container-high/80 text-xs text-center text-on-surface focus:outline-none focus:border-primary"
              />
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <input
              type="text"
              value={categoriaNombre}
              onChange={(e) => setCategoriaNombre(e.target.value)}
              placeholder="Categoría opcional (ej. Sueldo, Vivienda, Servicios)"
              className="sm:w-72 h-9 px-3 rounded-xl bg-surface-container-lowest border border-surface-container-high/80 text-xs text-on-surface focus:outline-none focus:border-primary"
            />
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-2 rounded-xl bg-primary hover:bg-primary-container text-on-primary text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              {saving && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>Guardar recurrente</span>
            </button>
          </div>
                </motion.form>
              )}
            </AnimatePresence>

            {loading ? (
          <div className="py-4 flex items-center justify-center text-xs text-on-surface-variant gap-2">
            <Loader2 className="w-4 h-4 animate-spin text-primary" />
            <span>Cargando movimientos fijos...</span>
          </div>
        ) : items.length === 0 ? (
          <div className="py-3 px-4 rounded-xl bg-surface-container-low/50 border border-dashed border-surface-container-high/70 text-xs text-on-surface-variant flex items-center gap-2">
            <CalendarClock className="w-4 h-4 text-primary shrink-0" />
            <span>Aún no tienes ingresos o gastos fijos configurados. Agrega tu sueldo o gastos mensuales para registrarlos en 1 clic.</span>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {items.map((item) => {
              const isIncome = item.tipo === "ingreso";
              const cuentaObj = rel(item.cuentas_dinero);
              const registradoEsteMes =
                item.frecuencia === "mensual" &&
                Boolean(item.ultima_ejecucion?.startsWith(currentMonthPrefix));
              const isBusy = busyId === item.id;

              return (
                <div
                  key={item.id}
                  className={`p-3 rounded-xl border transition-all flex flex-col justify-between gap-2.5 ${
                    item.activo
                      ? "bg-surface-container-low/40 border-surface-container-high/70"
                      : "bg-surface-container-low/20 border-surface-container-high/40 opacity-60"
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <div
                        className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                          isIncome ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400" : "bg-rose-500/15 text-rose-600 dark:text-rose-400"
                        }`}
                      >
                        {isIncome ? <ArrowDownLeft className="w-4 h-4" /> : <ArrowUpRight className="w-4 h-4" />}
                      </div>
                      <div className="min-w-0">
                        <div className="text-xs font-bold text-on-surface truncate">{item.nombre}</div>
                        <div className="text-[10px] text-on-surface-variant truncate">
                          {FREQ_LABELS[item.frecuencia]} · Día {item.dia_ejecucion}
                          {cuentaObj?.nombre ? ` · ${cuentaObj.nombre}` : ""}
                        </div>
                      </div>
                    </div>

                    <div className={`font-mono text-xs font-extrabold shrink-0 ${isIncome ? "text-emerald-600 dark:text-emerald-400" : "text-rose-600 dark:text-rose-400"}`}>
                      {isIncome ? "+" : "-"}{money(Number(item.monto))}
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-1.5 pt-2 border-t border-surface-container-high/40">
                    <button
                      type="button"
                      disabled={isBusy || !item.activo}
                      onClick={() => handleEjecutar(item)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer disabled:opacity-50 ${
                        registradoEsteMes
                          ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                          : "bg-primary text-on-primary hover:bg-primary-container"
                      }`}
                    >
                      {isBusy ? (
                        <Loader2 className="w-3 h-3 animate-spin" />
                      ) : registradoEsteMes ? (
                        <CheckCircle2 className="w-3 h-3" />
                      ) : (
                        <Play className="w-3 h-3" />
                      )}
                      <span>{registradoEsteMes ? "Registrado este mes" : "Registrar ahora"}</span>
                    </button>

                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleToggle(item)}
                        title={item.activo ? "Pausar" : "Activar"}
                        className="p-1.5 rounded-lg text-on-surface-variant hover:text-on-surface hover:bg-surface-container transition-colors cursor-pointer"
                      >
                        {item.activo ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleDelete(item)}
                        title="Eliminar"
                        className="p-1.5 rounded-lg text-on-surface-variant hover:text-error hover:bg-error/10 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )
      }
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
