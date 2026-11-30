-- Cuánto entra y sale de cada cuenta por cada movimiento (una fila por cuenta afectada).
CREATE VIEW "fin"."v_flujos" AS
SELECT m.id, m.fecha, m.tipo, m.cuenta_id AS cuenta_id,
  CASE WHEN m.tipo IN ('ingreso', 'cobro_prestamo', 'recibo_prestamo') THEN m.monto ELSE -m.monto END AS monto
FROM "fin"."movimientos" m WHERE m.borrado_en IS NULL AND m.cuenta_id IS NOT NULL
UNION ALL
SELECT m.id, m.fecha, m.tipo, m.cuenta_destino_id, m.monto
FROM "fin"."movimientos" m WHERE m.borrado_en IS NULL AND m.tipo = 'traspaso' AND m.cuenta_destino_id IS NOT NULL;
--> statement-breakpoint
-- Saldo de cada cuenta.
CREATE VIEW "fin"."v_saldos" AS
SELECT c.id, c.nombre, c.tipo, c.persona_id, c.color, c.linea, c.dia_corte, c.dia_pago, c.archivada, c.orden,
  (c.saldo_inicial + coalesce((SELECT sum(f.monto) FROM "fin"."v_flujos" f WHERE f.cuenta_id = c.id), 0))::int AS saldo
FROM "fin"."cuentas" c WHERE c.borrado_en IS NULL;
