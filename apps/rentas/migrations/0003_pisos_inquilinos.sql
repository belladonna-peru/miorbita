ALTER TABLE "ren"."inquilinos" ADD COLUMN "tipo_documento" text DEFAULT 'dni' NOT NULL;--> statement-breakpoint
ALTER TABLE "ren"."inquilinos" ADD COLUMN "ocupacion" text;--> statement-breakpoint
ALTER TABLE "ren"."inquilinos" ADD COLUMN "trabajo" text;--> statement-breakpoint
ALTER TABLE "ren"."inquilinos" ADD COLUMN "ocupantes" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "ren"."inquilinos" ADD COLUMN "mascotas" text;--> statement-breakpoint
ALTER TABLE "ren"."inquilinos" ADD COLUMN "procedencia" text;--> statement-breakpoint
ALTER TABLE "ren"."inquilinos" ADD COLUMN "referencia" text;--> statement-breakpoint
ALTER TABLE "ren"."inquilinos" ADD COLUMN "emergencia_nombre" text;--> statement-breakpoint
ALTER TABLE "ren"."inquilinos" ADD COLUMN "emergencia_relacion" text;--> statement-breakpoint
ALTER TABLE "ren"."inquilinos" ADD COLUMN "emergencia_celular" text;--> statement-breakpoint
ALTER TABLE "ren"."propiedades" ADD COLUMN "pisos" integer DEFAULT 1 NOT NULL;--> statement-breakpoint
ALTER TABLE "ren"."unidades" ADD COLUMN "piso" integer;--> statement-breakpoint
ALTER TABLE "ren"."unidades" ADD COLUMN "bano" text;--> statement-breakpoint
ALTER TABLE "ren"."unidades" ADD COLUMN "orden" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
-- Lo que antes era la característica «baño propio» pasa al nuevo campo.
UPDATE "ren"."unidades" SET "bano" = 'propio', "caracteristicas" = nullif(array_to_string(array_remove(string_to_array("caracteristicas", ','), 'bano-propio'), ','), '') WHERE "caracteristicas" LIKE '%bano-propio%';
--> statement-breakpoint
-- Los espacios que ya existían quedan en el piso 1 (los locales, sin piso).
UPDATE "ren"."unidades" SET "piso" = 1 WHERE "piso" IS NULL AND "tipo" <> 'local';
