-- ============================================================================
-- FINPAL - Migración 9: Soporte para Ventas a Crédito / Cobros sin Desembolso
-- ============================================================================
-- Script 100% retrocompatible y no destructivo.
-- Todos los registros existentes en public.prestamos quedan automáticamente
-- marcados como 'prestamo' sin alterar saldos, pagos ni transacciones.
-- ============================================================================

ALTER TABLE public.prestamos
  ADD COLUMN IF NOT EXISTS tipo_registro TEXT NOT NULL DEFAULT 'prestamo';

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'chk_prestamo_tipo_registro'
  ) THEN
    ALTER TABLE public.prestamos
      ADD CONSTRAINT chk_prestamo_tipo_registro
      CHECK (tipo_registro IN ('prestamo', 'venta_credito'));
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_prestamos_espacio_tipo
  ON public.prestamos(espacio_id, tipo_registro);
