CREATE TABLE "constancia" (
	"id" text PRIMARY KEY NOT NULL,
	"codigo" text NOT NULL,
	"user_id" text NOT NULL,
	"curso_id" text NOT NULL,
	"ciclo" integer NOT NULL,
	"intento_id" text,
	"nombres" text NOT NULL,
	"apellidos" text NOT NULL,
	"tipo_documento" text NOT NULL,
	"numero_documento" text NOT NULL,
	"documento_hash" text NOT NULL,
	"curso_titulo" text NOT NULL,
	"intensidad_horas" integer NOT NULL,
	"fecha_realizacion" text NOT NULL,
	"version_plantilla" text NOT NULL,
	"reemplaza_id" text,
	"reemplazada_por_id" text,
	"motivo_reemision" text,
	"emitida_en" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "constancia_codigo_unique" UNIQUE("codigo")
);
--> statement-breakpoint
CREATE TABLE "consulta_publica" (
	"id" bigint PRIMARY KEY GENERATED ALWAYS AS IDENTITY (sequence name "consulta_publica_id_seq" INCREMENT BY 1 MINVALUE 1 MAXVALUE 9223372036854775807 START WITH 1 CACHE 1),
	"documento_hash" text NOT NULL,
	"ip_hash" text NOT NULL,
	"resultados" integer NOT NULL,
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "intento_examen" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"curso_id" text NOT NULL,
	"ciclo" integer NOT NULL,
	"preguntas" jsonb NOT NULL,
	"respuestas" jsonb,
	"nota" integer,
	"aprobado" boolean,
	"iniciado_en" timestamp with time zone DEFAULT now() NOT NULL,
	"enviado_en" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "solicitud" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"tipo" text NOT NULL,
	"detalle" text NOT NULL,
	"estado" text DEFAULT 'pendiente' NOT NULL,
	"respuesta" text,
	"resuelta_por" text,
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL,
	"resuelta_en" timestamp with time zone
);
--> statement-breakpoint
ALTER TABLE "perfil" ADD COLUMN "ocultar_consulta" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "constancia" ADD CONSTRAINT "constancia_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "constancia" ADD CONSTRAINT "constancia_curso_id_curso_id_fk" FOREIGN KEY ("curso_id") REFERENCES "public"."curso"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "constancia" ADD CONSTRAINT "constancia_intento_id_intento_examen_id_fk" FOREIGN KEY ("intento_id") REFERENCES "public"."intento_examen"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "intento_examen" ADD CONSTRAINT "intento_examen_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "intento_examen" ADD CONSTRAINT "intento_examen_curso_id_curso_id_fk" FOREIGN KEY ("curso_id") REFERENCES "public"."curso"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "solicitud" ADD CONSTRAINT "solicitud_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "constancia_doc_idx" ON "constancia" USING btree ("documento_hash");--> statement-breakpoint
CREATE UNIQUE INDEX "constancia_ciclo_idx" ON "constancia" USING btree ("user_id","curso_id","ciclo","reemplaza_id");--> statement-breakpoint
CREATE INDEX "consulta_ip_idx" ON "consulta_publica" USING btree ("ip_hash","creado_en");--> statement-breakpoint
CREATE INDEX "consulta_doc_idx" ON "consulta_publica" USING btree ("documento_hash","creado_en");--> statement-breakpoint
CREATE INDEX "intento_usuario_curso_idx" ON "intento_examen" USING btree ("user_id","curso_id");