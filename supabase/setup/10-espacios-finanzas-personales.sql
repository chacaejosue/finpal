-- ============================================================================
-- FINPAL - Migración 10: Enfoque de Espacios y Movimientos Recurrentes
-- ============================================================================
-- Script 100% retrocompatible y no destructivo.
-- 1. Todos los espacios existentes en public.espacios_trabajo quedan marcados
--    automáticamente como 'mixto' (mantiene préstamos + finanzas personales)
--    sin alterar cuentas, préstamos, cobros, contactos ni movimientos.
-- 2. Crea la tabla public.movimientos_recurrentes para sueldos, ingresos fijos
--    y gastos periódicos, con políticas RLS consistentes con el resto del sistema.
-- ============================================================================

-- 1. Tipo de espacio de trabajo
ALTER TABLE public.espacios_trabajo
  ADD COLUMN IF NOT EXISTS tipo_espacio TEXT NOT NULL DEFAULT 'mixto';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'chk_espacios_tipo_espacio'
  ) THEN
    ALTER TABLE public.espacios_trabajo
      ADD CONSTRAINT chk_espacios_tipo_espacio
      CHECK (tipo_espacio IN ('personal', 'prestamos', 'mixto'));
  END IF;
END $$;

-- 2. Movimientos recurrentes (ingresos y gastos fijos / mensuales)
CREATE TABLE IF NOT EXISTS public.movimientos_recurrentes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  espacio_id UUID NOT NULL REFERENCES public.espacios_trabajo(id) ON DELETE CASCADE,
  cuenta_dinero_id UUID NOT NULL REFERENCES public.cuentas_dinero(id) ON DELETE CASCADE,
  categoria_id UUID REFERENCES public.categorias(id) ON DELETE SET NULL,
  tipo TEXT NOT NULL CHECK (tipo IN ('ingreso', 'gasto')),
  nombre TEXT NOT NULL CHECK (char_length(trim(nombre)) BETWEEN 1 AND 120),
  monto NUMERIC(18,2) NOT NULL CHECK (monto > 0),
  frecuencia TEXT NOT NULL DEFAULT 'mensual' CHECK (frecuencia IN ('semanal', 'quincenal', 'mensual', 'anual')),
  dia_ejecucion SMALLINT NOT NULL DEFAULT 1 CHECK (dia_ejecucion BETWEEN 1 AND 31),
  activo BOOLEAN NOT NULL DEFAULT TRUE,
  ultima_ejecucion DATE,
  notas TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_mov_recurrentes_espacio
  ON public.movimientos_recurrentes(espacio_id, activo);

ALTER TABLE public.movimientos_recurrentes ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'movimientos_recurrentes' AND policyname = 'Miembros ven movimientos recurrentes'
  ) THEN
    CREATE POLICY "Miembros ven movimientos recurrentes"
      ON public.movimientos_recurrentes FOR SELECT
      USING (public.es_miembro_espacio(espacio_id));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'movimientos_recurrentes' AND policyname = 'Miembros crean movimientos recurrentes'
  ) THEN
    CREATE POLICY "Miembros crean movimientos recurrentes"
      ON public.movimientos_recurrentes FOR INSERT
      WITH CHECK (public.es_miembro_espacio(espacio_id));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'movimientos_recurrentes' AND policyname = 'Miembros actualizan movimientos recurrentes'
  ) THEN
    CREATE POLICY "Miembros actualizan movimientos recurrentes"
      ON public.movimientos_recurrentes FOR UPDATE
      USING (public.es_miembro_espacio(espacio_id))
      WITH CHECK (public.es_miembro_espacio(espacio_id));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'movimientos_recurrentes' AND policyname = 'Miembros eliminan movimientos recurrentes'
  ) THEN
    CREATE POLICY "Miembros eliminan movimientos recurrentes"
      ON public.movimientos_recurrentes FOR DELETE
      USING (public.es_miembro_espacio(espacio_id));
  END IF;
END $$;
