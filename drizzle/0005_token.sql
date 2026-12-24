CREATE TABLE "orden_token" (
	"id" text PRIMARY KEY NOT NULL,
	"referencia" text NOT NULL,
	"equipo" text NOT NULL,
	"correo" text NOT NULL,
	"celular" text NOT NULL,
	"estado" text DEFAULT 'pendiente' NOT NULL,
	"total_cop" integer NOT NULL,
	"transaccion_id" text,
	"medio_pago" text,
	"version_terminos" text NOT NULL,
	"version_datos" text NOT NULL,
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL,
	"aprobada_en" timestamp with time zone,
	CONSTRAINT "orden_token_referencia_unique" UNIQUE("referencia")
);
--> statement-breakpoint
CREATE INDEX "orden_token_equipo_idx" ON "orden_token" USING btree ("equipo","creado_en");