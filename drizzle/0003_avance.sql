CREATE TABLE "progreso_clase" (
	"user_id" text NOT NULL,
	"clase_id" text NOT NULL,
	"vistos" text DEFAULT '' NOT NULL,
	"duracion_seg" integer DEFAULT 0 NOT NULL,
	"posicion_seg" integer DEFAULT 0 NOT NULL,
	"completada_en" timestamp with time zone,
	"actualizado_en" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "progreso_clase_user_id_clase_id_pk" PRIMARY KEY("user_id","clase_id")
);
--> statement-breakpoint
ALTER TABLE "progreso_clase" ADD CONSTRAINT "progreso_clase_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "progreso_clase" ADD CONSTRAINT "progreso_clase_clase_id_clase_id_fk" FOREIGN KEY ("clase_id") REFERENCES "public"."clase"("id") ON DELETE cascade ON UPDATE no action;