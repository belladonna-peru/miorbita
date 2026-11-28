-- Vista con el saldo de cada cargo y a quién pertenece. La usa casi toda la app.
CREATE VIEW "ren"."v_cargos" AS
SELECT
  c.id, c.periodo, c.concepto, c.detalle, c.monto, c.vence, c.contrato_id,
  coalesce((SELECT sum(p.monto) FROM "ren"."pagos" p WHERE p.cargo_id = c.id AND p.borrado_en IS NULL), 0)::int AS pagado,
  (c.monto - coalesce((SELECT sum(p.monto) FROM "ren"."pagos" p WHERE p.cargo_id = c.id AND p.borrado_en IS NULL), 0))::int AS saldo,
  k.inquilino_id, i.nombre AS inquilino, i.celular,
  k.unidad_id, u.nombre AS unidad, u.propiedad_id, pr.nombre AS propiedad,
  k.estado AS contrato_estado
FROM "ren"."cargos" c
JOIN "ren"."contratos" k ON k.id = c.contrato_id AND k.borrado_en IS NULL
JOIN "ren"."inquilinos" i ON i.id = k.inquilino_id
JOIN "ren"."unidades" u ON u.id = k.unidad_id
JOIN "ren"."propiedades" pr ON pr.id = u.propiedad_id
WHERE c.borrado_en IS NULL;
