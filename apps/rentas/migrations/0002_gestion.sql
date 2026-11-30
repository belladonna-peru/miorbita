CREATE TABLE "ren"."actas" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL,
	"actualizado_en" timestamp with time zone DEFAULT now() NOT NULL,
	"borrado_en" timestamp with time zone,
	"contrato_id" uuid NOT NULL,
	"tipo" text NOT NULL,
	"fecha" date NOT NULL,
	"items" jsonb NOT NULL,
	"notas" text
);
--> statement-breakpoint
CREATE TABLE "ren"."ajustes" (
	"clave" text PRIMARY KEY NOT NULL,
	"valor" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ren"."incidencias" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL,
	"actualizado_en" timestamp with time zone DEFAULT now() NOT NULL,
	"borrado_en" timestamp with time zone,
	"propiedad_id" uuid,
	"unidad_id" uuid,
	"titulo" text NOT NULL,
	"detalle" text,
	"prioridad" text DEFAULT 'normal' NOT NULL,
	"estado" text DEFAULT 'pendiente' NOT NULL,
	"costo" integer,
	"quien_paga" text DEFAULT 'propietario' NOT NULL,
	"resuelto_en" date
);
--> statement-breakpoint
CREATE TABLE "ren"."lecturas" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL,
	"actualizado_en" timestamp with time zone DEFAULT now() NOT NULL,
	"borrado_en" timestamp with time zone,
	"unidad_id" uuid NOT NULL,
	"servicio" text NOT NULL,
	"fecha" date NOT NULL,
	"lectura" numeric(12, 2) NOT NULL,
	"consumo" numeric(12, 2),
	"tarifa" numeric(10, 4),
	"monto" integer,
	"cargo_id" uuid
);
--> statement-breakpoint
ALTER TABLE "ren"."cargos" ADD COLUMN "origen_id" uuid;--> statement-breakpoint
ALTER TABLE "ren"."contratos" ADD COLUMN "incluye" text;--> statement-breakpoint
ALTER TABLE "ren"."contratos" ADD COLUMN "mora_tipo" text DEFAULT 'ninguna' NOT NULL;--> statement-breakpoint
ALTER TABLE "ren"."contratos" ADD COLUMN "mora_valor" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "ren"."contratos" ADD COLUMN "dias_gracia" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "ren"."contratos" ADD COLUMN "garantia_devuelta" integer;--> statement-breakpoint
ALTER TABLE "ren"."contratos" ADD COLUMN "garantia_descuento" integer;--> statement-breakpoint
ALTER TABLE "ren"."contratos" ADD COLUMN "garantia_nota" text;--> statement-breakpoint
ALTER TABLE "ren"."contratos" ADD COLUMN "garantia_devuelta_en" date;--> statement-breakpoint
ALTER TABLE "ren"."unidades" ADD COLUMN "caracteristicas" text;--> statement-breakpoint
ALTER TABLE "ren"."unidades" ADD COLUMN "libre_desde" date;--> statement-breakpoint
ALTER TABLE "ren"."actas" ADD CONSTRAINT "actas_contrato_id_contratos_id_fk" FOREIGN KEY ("contrato_id") REFERENCES "ren"."contratos"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ren"."incidencias" ADD CONSTRAINT "incidencias_propiedad_id_propiedades_id_fk" FOREIGN KEY ("propiedad_id") REFERENCES "ren"."propiedades"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ren"."incidencias" ADD CONSTRAINT "incidencias_unidad_id_unidades_id_fk" FOREIGN KEY ("unidad_id") REFERENCES "ren"."unidades"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ren"."lecturas" ADD CONSTRAINT "lecturas_unidad_id_unidades_id_fk" FOREIGN KEY ("unidad_id") REFERENCES "ren"."unidades"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ren"."lecturas" ADD CONSTRAINT "lecturas_cargo_id_cargos_id_fk" FOREIGN KEY ("cargo_id") REFERENCES "ren"."cargos"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "lecturas_unidad_idx" ON "ren"."lecturas" USING btree ("unidad_id","servicio","fecha");--> statement-breakpoint
CREATE INDEX "cargos_origen_idx" ON "ren"."cargos" USING btree ("origen_id");--> statement-breakpoint
-- Los espacios que hoy están libres: desde cuándo (último contrato terminado o, si nunca se alquiló, desde que se creó).
UPDATE "ren"."unidades" u SET "libre_desde" = coalesce(
  (SELECT max(k."terminado_en") FROM "ren"."contratos" k WHERE k."unidad_id" = u."id" AND k."borrado_en" IS NULL),
  u."creado_en"::date)
WHERE NOT EXISTS (SELECT 1 FROM "ren"."contratos" k WHERE k."unidad_id" = u."id" AND k."estado" = 'activo' AND k."borrado_en" IS NULL);
