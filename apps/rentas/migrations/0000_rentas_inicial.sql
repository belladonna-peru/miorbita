CREATE SCHEMA "ren";
--> statement-breakpoint
CREATE TABLE "ren"."cargos" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL,
	"actualizado_en" timestamp with time zone DEFAULT now() NOT NULL,
	"borrado_en" timestamp with time zone,
	"contrato_id" uuid NOT NULL,
	"periodo" text NOT NULL,
	"concepto" text NOT NULL,
	"detalle" text,
	"monto" integer NOT NULL,
	"vence" date NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ren"."contratos" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL,
	"actualizado_en" timestamp with time zone DEFAULT now() NOT NULL,
	"borrado_en" timestamp with time zone,
	"unidad_id" uuid NOT NULL,
	"inquilino_id" uuid NOT NULL,
	"inicio" date NOT NULL,
	"fin" date,
	"renta" integer NOT NULL,
	"garantia" integer DEFAULT 0 NOT NULL,
	"dia_pago" integer DEFAULT 1 NOT NULL,
	"estado" text DEFAULT 'activo' NOT NULL,
	"terminado_en" date,
	"notas" text
);
--> statement-breakpoint
CREATE TABLE "ren"."gastos" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL,
	"actualizado_en" timestamp with time zone DEFAULT now() NOT NULL,
	"borrado_en" timestamp with time zone,
	"propiedad_id" uuid,
	"fecha" date NOT NULL,
	"concepto" text NOT NULL,
	"categoria" text DEFAULT 'otro' NOT NULL,
	"monto" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ren"."inquilinos" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL,
	"actualizado_en" timestamp with time zone DEFAULT now() NOT NULL,
	"borrado_en" timestamp with time zone,
	"nombre" text NOT NULL,
	"documento" text,
	"celular" text,
	"correo" text,
	"notas" text
);
--> statement-breakpoint
CREATE TABLE "ren"."pagos" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL,
	"actualizado_en" timestamp with time zone DEFAULT now() NOT NULL,
	"borrado_en" timestamp with time zone,
	"cargo_id" uuid NOT NULL,
	"monto" integer NOT NULL,
	"fecha" date NOT NULL,
	"metodo" text DEFAULT 'efectivo' NOT NULL,
	"nota" text
);
--> statement-breakpoint
CREATE TABLE "ren"."perfil" (
	"id" text PRIMARY KEY NOT NULL,
	"nombre" text NOT NULL,
	"firma" text,
	"celular" text,
	"pin_hash" text,
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ren"."propiedades" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL,
	"actualizado_en" timestamp with time zone DEFAULT now() NOT NULL,
	"borrado_en" timestamp with time zone,
	"nombre" text NOT NULL,
	"tipo" text DEFAULT 'casa' NOT NULL,
	"direccion" text,
	"notas" text
);
--> statement-breakpoint
CREATE TABLE "ren"."unidades" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL,
	"actualizado_en" timestamp with time zone DEFAULT now() NOT NULL,
	"borrado_en" timestamp with time zone,
	"propiedad_id" uuid NOT NULL,
	"nombre" text NOT NULL,
	"tipo" text DEFAULT 'cuarto' NOT NULL,
	"renta_sugerida" integer DEFAULT 0 NOT NULL,
	"notas" text
);
--> statement-breakpoint
ALTER TABLE "ren"."cargos" ADD CONSTRAINT "cargos_contrato_id_contratos_id_fk" FOREIGN KEY ("contrato_id") REFERENCES "ren"."contratos"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ren"."contratos" ADD CONSTRAINT "contratos_unidad_id_unidades_id_fk" FOREIGN KEY ("unidad_id") REFERENCES "ren"."unidades"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ren"."contratos" ADD CONSTRAINT "contratos_inquilino_id_inquilinos_id_fk" FOREIGN KEY ("inquilino_id") REFERENCES "ren"."inquilinos"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ren"."gastos" ADD CONSTRAINT "gastos_propiedad_id_propiedades_id_fk" FOREIGN KEY ("propiedad_id") REFERENCES "ren"."propiedades"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ren"."pagos" ADD CONSTRAINT "pagos_cargo_id_cargos_id_fk" FOREIGN KEY ("cargo_id") REFERENCES "ren"."cargos"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ren"."unidades" ADD CONSTRAINT "unidades_propiedad_id_propiedades_id_fk" FOREIGN KEY ("propiedad_id") REFERENCES "ren"."propiedades"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "cargos_contrato_idx" ON "ren"."cargos" USING btree ("contrato_id");--> statement-breakpoint
CREATE INDEX "cargos_periodo_idx" ON "ren"."cargos" USING btree ("periodo");--> statement-breakpoint
CREATE UNIQUE INDEX "cargos_renta_unica" ON "ren"."cargos" USING btree ("contrato_id","periodo") WHERE concepto = 'renta' and borrado_en is null;--> statement-breakpoint
CREATE INDEX "contratos_unidad_idx" ON "ren"."contratos" USING btree ("unidad_id");--> statement-breakpoint
CREATE INDEX "contratos_inquilino_idx" ON "ren"."contratos" USING btree ("inquilino_id");--> statement-breakpoint
CREATE INDEX "gastos_fecha_idx" ON "ren"."gastos" USING btree ("fecha");--> statement-breakpoint
CREATE INDEX "pagos_cargo_idx" ON "ren"."pagos" USING btree ("cargo_id");--> statement-breakpoint
CREATE INDEX "pagos_fecha_idx" ON "ren"."pagos" USING btree ("fecha");--> statement-breakpoint
CREATE INDEX "unidades_propiedad_idx" ON "ren"."unidades" USING btree ("propiedad_id");