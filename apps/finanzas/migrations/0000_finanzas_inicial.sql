CREATE SCHEMA "fin";
--> statement-breakpoint
CREATE TABLE "fin"."ajustes" (
	"clave" text PRIMARY KEY NOT NULL,
	"valor" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "fin"."categorias" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL,
	"actualizado_en" timestamp with time zone DEFAULT now() NOT NULL,
	"borrado_en" timestamp with time zone,
	"nombre" text NOT NULL,
	"tipo" text NOT NULL,
	"emoji" text DEFAULT '•' NOT NULL,
	"presupuesto" integer,
	"palabras" text,
	"orden" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "fin"."cuentas" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL,
	"actualizado_en" timestamp with time zone DEFAULT now() NOT NULL,
	"borrado_en" timestamp with time zone,
	"nombre" text NOT NULL,
	"tipo" text NOT NULL,
	"persona_id" uuid,
	"saldo_inicial" integer DEFAULT 0 NOT NULL,
	"color" text,
	"linea" integer,
	"dia_corte" integer,
	"dia_pago" integer,
	"archivada" boolean DEFAULT false NOT NULL,
	"orden" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "fin"."fijos" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL,
	"actualizado_en" timestamp with time zone DEFAULT now() NOT NULL,
	"borrado_en" timestamp with time zone,
	"nombre" text NOT NULL,
	"tipo" text DEFAULT 'gasto' NOT NULL,
	"monto" integer NOT NULL,
	"dia" integer DEFAULT 1 NOT NULL,
	"categoria_id" uuid,
	"cuenta_id" uuid,
	"persona_id" uuid,
	"activo" boolean DEFAULT true NOT NULL
);
--> statement-breakpoint
CREATE TABLE "fin"."metas" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL,
	"actualizado_en" timestamp with time zone DEFAULT now() NOT NULL,
	"borrado_en" timestamp with time zone,
	"nombre" text NOT NULL,
	"emoji" text DEFAULT '🎯' NOT NULL,
	"objetivo" integer NOT NULL,
	"fecha_objetivo" date,
	"cuenta_id" uuid NOT NULL,
	"cumplida" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE "fin"."movimientos" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL,
	"actualizado_en" timestamp with time zone DEFAULT now() NOT NULL,
	"borrado_en" timestamp with time zone,
	"tipo" text NOT NULL,
	"monto" integer NOT NULL,
	"fecha" date NOT NULL,
	"cuenta_id" uuid,
	"cuenta_destino_id" uuid,
	"categoria_id" uuid,
	"persona_id" uuid,
	"nota" text,
	"fijo_id" uuid,
	"prestamo_id" uuid
);
--> statement-breakpoint
CREATE TABLE "fin"."perfil" (
	"id" text PRIMARY KEY NOT NULL,
	"nombre" text NOT NULL,
	"pin_hash" text,
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "fin"."personas" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL,
	"actualizado_en" timestamp with time zone DEFAULT now() NOT NULL,
	"borrado_en" timestamp with time zone,
	"nombre" text NOT NULL,
	"color" text DEFAULT '#10b981' NOT NULL,
	"es_yo" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
CREATE TABLE "fin"."prestamos" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL,
	"actualizado_en" timestamp with time zone DEFAULT now() NOT NULL,
	"borrado_en" timestamp with time zone,
	"direccion" text NOT NULL,
	"contraparte" text NOT NULL,
	"celular" text,
	"tipo" text DEFAULT 'persona' NOT NULL,
	"monto" integer NOT NULL,
	"total" integer NOT NULL,
	"fecha" date NOT NULL,
	"cuotas" integer DEFAULT 1 NOT NULL,
	"dia_pago" integer,
	"nota" text,
	"cerrado" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
ALTER TABLE "fin"."cuentas" ADD CONSTRAINT "cuentas_persona_id_personas_id_fk" FOREIGN KEY ("persona_id") REFERENCES "fin"."personas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fin"."fijos" ADD CONSTRAINT "fijos_categoria_id_categorias_id_fk" FOREIGN KEY ("categoria_id") REFERENCES "fin"."categorias"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fin"."fijos" ADD CONSTRAINT "fijos_cuenta_id_cuentas_id_fk" FOREIGN KEY ("cuenta_id") REFERENCES "fin"."cuentas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fin"."fijos" ADD CONSTRAINT "fijos_persona_id_personas_id_fk" FOREIGN KEY ("persona_id") REFERENCES "fin"."personas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fin"."metas" ADD CONSTRAINT "metas_cuenta_id_cuentas_id_fk" FOREIGN KEY ("cuenta_id") REFERENCES "fin"."cuentas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fin"."movimientos" ADD CONSTRAINT "movimientos_cuenta_id_cuentas_id_fk" FOREIGN KEY ("cuenta_id") REFERENCES "fin"."cuentas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fin"."movimientos" ADD CONSTRAINT "movimientos_cuenta_destino_id_cuentas_id_fk" FOREIGN KEY ("cuenta_destino_id") REFERENCES "fin"."cuentas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fin"."movimientos" ADD CONSTRAINT "movimientos_categoria_id_categorias_id_fk" FOREIGN KEY ("categoria_id") REFERENCES "fin"."categorias"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "fin"."movimientos" ADD CONSTRAINT "movimientos_persona_id_personas_id_fk" FOREIGN KEY ("persona_id") REFERENCES "fin"."personas"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "movimientos_fecha_idx" ON "fin"."movimientos" USING btree ("fecha");--> statement-breakpoint
CREATE INDEX "movimientos_cuenta_idx" ON "fin"."movimientos" USING btree ("cuenta_id");--> statement-breakpoint
CREATE INDEX "movimientos_prestamo_idx" ON "fin"."movimientos" USING btree ("prestamo_id");