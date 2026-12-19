CREATE TABLE "evento_pago" (
	"id" text PRIMARY KEY NOT NULL,
	"huella" text NOT NULL,
	"referencia" text NOT NULL,
	"transaccion_id" text NOT NULL,
	"estado" text NOT NULL,
	"monto_centavos" bigint NOT NULL,
	"moneda" text NOT NULL,
	"origen" text NOT NULL,
	"resultado" text NOT NULL,
	"cuerpo" jsonb,
	"recibido_en" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "evento_pago_huella_unique" UNIQUE("huella")
);
--> statement-breakpoint
CREATE TABLE "orden" (
	"id" text PRIMARY KEY NOT NULL,
	"referencia" text NOT NULL,
	"estado" text DEFAULT 'pendiente' NOT NULL,
	"total_cop" integer NOT NULL,
	"moneda" text DEFAULT 'COP' NOT NULL,
	"comprador_id" text,
	"usuario_id" text,
	"facturacion" jsonb NOT NULL,
	"matricula_datos" jsonb NOT NULL,
	"version_terminos" text NOT NULL,
	"version_datos" text NOT NULL,
	"aceptado_en" timestamp with time zone NOT NULL,
	"ip_aceptacion" text,
	"transaccion_id" text,
	"medio_pago" text,
	"aprobada_en" timestamp with time zone,
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL,
	"actualizado_en" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "orden_referencia_unique" UNIQUE("referencia")
);
--> statement-breakpoint
CREATE TABLE "orden_item" (
	"id" text PRIMARY KEY NOT NULL,
	"orden_id" text NOT NULL,
	"curso_id" text NOT NULL,
	"titulo_curso" text NOT NULL,
	"precio_cop" integer NOT NULL,
	"ya_tenia" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
ALTER TABLE "matricula" ADD COLUMN "orden_id" text;--> statement-breakpoint
ALTER TABLE "orden" ADD CONSTRAINT "orden_comprador_id_user_id_fk" FOREIGN KEY ("comprador_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "orden" ADD CONSTRAINT "orden_usuario_id_user_id_fk" FOREIGN KEY ("usuario_id") REFERENCES "public"."user"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "orden_item" ADD CONSTRAINT "orden_item_orden_id_orden_id_fk" FOREIGN KEY ("orden_id") REFERENCES "public"."orden"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "orden_item" ADD CONSTRAINT "orden_item_curso_id_curso_id_fk" FOREIGN KEY ("curso_id") REFERENCES "public"."curso"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "orden_estado_idx" ON "orden" USING btree ("estado");--> statement-breakpoint
CREATE UNIQUE INDEX "orden_item_unico_idx" ON "orden_item" USING btree ("orden_id","curso_id");