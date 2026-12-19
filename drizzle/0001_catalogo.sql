CREATE TABLE "categoria" (
	"id" text PRIMARY KEY NOT NULL,
	"nombre" text NOT NULL,
	"slug" text NOT NULL,
	"orden" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "categoria_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "clase" (
	"id" text PRIMARY KEY NOT NULL,
	"unidad_id" text NOT NULL,
	"titulo" text NOT NULL,
	"tipo" text NOT NULL,
	"youtube_id" text,
	"contenido" text DEFAULT '' NOT NULL,
	"pdf_url" text,
	"duracion_min" integer DEFAULT 0 NOT NULL,
	"orden" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "curso" (
	"id" text PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"titulo" text NOT NULL,
	"resumen" text DEFAULT '' NOT NULL,
	"descripcion" text DEFAULT '' NOT NULL,
	"objetivos" text DEFAULT '' NOT NULL,
	"docente" text DEFAULT '' NOT NULL,
	"categoria_id" text,
	"precio_cop" integer DEFAULT 0 NOT NULL,
	"intensidad_horas" integer DEFAULT 0 NOT NULL,
	"justificacion_intensidad" text DEFAULT '' NOT NULL,
	"nota_minima" integer DEFAULT 80 NOT NULL,
	"preguntas_por_intento" integer DEFAULT 10 NOT NULL,
	"publicado" boolean DEFAULT false NOT NULL,
	"orden" integer DEFAULT 0 NOT NULL,
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL,
	"actualizado_en" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "curso_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "matricula" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"curso_id" text NOT NULL,
	"origen" text NOT NULL,
	"creado_en" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "opcion" (
	"id" text PRIMARY KEY NOT NULL,
	"pregunta_id" text NOT NULL,
	"texto" text NOT NULL,
	"correcta" boolean DEFAULT false NOT NULL,
	"orden" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "pregunta" (
	"id" text PRIMARY KEY NOT NULL,
	"curso_id" text NOT NULL,
	"enunciado" text NOT NULL,
	"activa" boolean DEFAULT true NOT NULL,
	"orden" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "unidad" (
	"id" text PRIMARY KEY NOT NULL,
	"curso_id" text NOT NULL,
	"titulo" text NOT NULL,
	"orden" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
ALTER TABLE "clase" ADD CONSTRAINT "clase_unidad_id_unidad_id_fk" FOREIGN KEY ("unidad_id") REFERENCES "public"."unidad"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "curso" ADD CONSTRAINT "curso_categoria_id_categoria_id_fk" FOREIGN KEY ("categoria_id") REFERENCES "public"."categoria"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "matricula" ADD CONSTRAINT "matricula_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "matricula" ADD CONSTRAINT "matricula_curso_id_curso_id_fk" FOREIGN KEY ("curso_id") REFERENCES "public"."curso"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "opcion" ADD CONSTRAINT "opcion_pregunta_id_pregunta_id_fk" FOREIGN KEY ("pregunta_id") REFERENCES "public"."pregunta"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pregunta" ADD CONSTRAINT "pregunta_curso_id_curso_id_fk" FOREIGN KEY ("curso_id") REFERENCES "public"."curso"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "unidad" ADD CONSTRAINT "unidad_curso_id_curso_id_fk" FOREIGN KEY ("curso_id") REFERENCES "public"."curso"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "matricula_usuario_curso_idx" ON "matricula" USING btree ("user_id","curso_id");