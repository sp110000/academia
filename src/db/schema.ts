import { pgTable, text, timestamp, boolean, integer, bigint, uniqueIndex } from "drizzle-orm/pg-core";

// --- Tablas de Better Auth (nombres exigidos por la biblioteca) ---
export const user = pgTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  role: text("role").notNull().default("estudiante"), // estudiante | admin
  twoFactorEnabled: boolean("two_factor_enabled").notNull().default(false),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const session = pgTable("session", {
  id: text("id").primaryKey(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  token: text("token").notNull().unique(),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const account = pgTable("account", {
  id: text("id").primaryKey(),
  accountId: text("account_id").notNull(),
  providerId: text("provider_id").notNull(),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  idToken: text("id_token"),
  accessTokenExpiresAt: timestamp("access_token_expires_at", { withTimezone: true }),
  refreshTokenExpiresAt: timestamp("refresh_token_expires_at", { withTimezone: true }),
  scope: text("scope"),
  password: text("password"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const verification = pgTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

export const twoFactor = pgTable("two_factor", {
  id: text("id").primaryKey(),
  secret: text("secret").notNull(),
  backupCodes: text("backup_codes").notNull(),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  verified: boolean("verified").default(true),
  failedVerificationCount: integer("failed_verification_count").notNull().default(0),
  lockedUntil: timestamp("locked_until", { withTimezone: true }),
});

export const rateLimit = pgTable("rate_limit", {
  id: text("id").primaryKey(),
  key: text("key").notNull().unique(),
  count: integer("count").notNull(),
  lastRequest: bigint("last_request", { mode: "number" }).notNull(),
});

// --- Tablas propias ---
export const perfil = pgTable(
  "perfil",
  {
    userId: text("user_id").primaryKey().references(() => user.id, { onDelete: "cascade" }),
    nombres: text("nombres").notNull(),
    apellidos: text("apellidos").notNull(),
    tipoDocumento: text("tipo_documento").notNull(), // CC | TI | CE | PPT | PA
    numeroDocumento: text("numero_documento").notNull(),
    ciudadExpedicion: text("ciudad_expedicion").notNull().default(""),
    whatsapp: text("whatsapp").notNull().default(""),
    // Se fija al emitir la primera constancia; desde ahí nombre y documento no se editan.
    bloqueadoEn: timestamp("bloqueado_en", { withTimezone: true }),
    actualizadoEn: timestamp("actualizado_en", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("perfil_documento_idx").on(t.tipoDocumento, t.numeroDocumento)],
);

export const auditoria = pgTable("auditoria", {
  id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
  actorId: text("actor_id"),
  accion: text("accion").notNull(),
  entidad: text("entidad").notNull(),
  entidadId: text("entidad_id"),
  detalle: text("detalle"),
  creadoEn: timestamp("creado_en", { withTimezone: true }).notNull().defaultNow(),
});

// --- Catálogo ---
export const categoria = pgTable("categoria", {
  id: text("id").primaryKey(),
  nombre: text("nombre").notNull(),
  slug: text("slug").notNull().unique(),
  orden: integer("orden").notNull().default(0),
});

export const curso = pgTable("curso", {
  id: text("id").primaryKey(),
  slug: text("slug").notNull().unique(),
  titulo: text("titulo").notNull(),
  resumen: text("resumen").notNull().default(""),
  descripcion: text("descripcion").notNull().default(""),
  objetivos: text("objetivos").notNull().default(""), // uno por línea
  docente: text("docente").notNull().default(""),
  categoriaId: text("categoria_id").references(() => categoria.id, { onDelete: "set null" }),
  precioCop: integer("precio_cop").notNull().default(0), // pesos enteros, IVA incluido si aplica
  intensidadHoras: integer("intensidad_horas").notNull().default(0),
  justificacionIntensidad: text("justificacion_intensidad").notNull().default(""),
  notaMinima: integer("nota_minima").notNull().default(80),
  preguntasPorIntento: integer("preguntas_por_intento").notNull().default(10),
  publicado: boolean("publicado").notNull().default(false),
  orden: integer("orden").notNull().default(0),
  creadoEn: timestamp("creado_en", { withTimezone: true }).notNull().defaultNow(),
  actualizadoEn: timestamp("actualizado_en", { withTimezone: true }).notNull().defaultNow(),
});

export const unidad = pgTable("unidad", {
  id: text("id").primaryKey(),
  cursoId: text("curso_id").notNull().references(() => curso.id, { onDelete: "cascade" }),
  titulo: text("titulo").notNull(),
  orden: integer("orden").notNull().default(0),
});

export const clase = pgTable("clase", {
  id: text("id").primaryKey(),
  unidadId: text("unidad_id").notNull().references(() => unidad.id, { onDelete: "cascade" }),
  titulo: text("titulo").notNull(),
  tipo: text("tipo").notNull(), // video | texto | pdf
  youtubeId: text("youtube_id"), // solo se entrega a quien compró
  contenido: text("contenido").notNull().default(""), // texto de la clase
  pdfUrl: text("pdf_url"),
  duracionMin: integer("duracion_min").notNull().default(0),
  orden: integer("orden").notNull().default(0),
});

export const pregunta = pgTable("pregunta", {
  id: text("id").primaryKey(),
  cursoId: text("curso_id").notNull().references(() => curso.id, { onDelete: "cascade" }),
  enunciado: text("enunciado").notNull(),
  activa: boolean("activa").notNull().default(true),
  orden: integer("orden").notNull().default(0),
});

export const opcion = pgTable("opcion", {
  id: text("id").primaryKey(),
  preguntaId: text("pregunta_id").notNull().references(() => pregunta.id, { onDelete: "cascade" }),
  texto: text("texto").notNull(),
  correcta: boolean("correcta").notNull().default(false),
  orden: integer("orden").notNull().default(0),
});

// Acceso permanente a un curso. La crea el pago aprobado (fase 3); única por usuario y curso.
export const matricula = pgTable(
  "matricula",
  {
    id: text("id").primaryKey(),
    userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
    cursoId: text("curso_id").notNull().references(() => curso.id, { onDelete: "restrict" }),
    origen: text("origen").notNull(), // pago | cortesia
    creadoEn: timestamp("creado_en", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("matricula_usuario_curso_idx").on(t.userId, t.cursoId)],
);
