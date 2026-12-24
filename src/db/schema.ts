import { primaryKey, pgTable, text, timestamp, boolean, integer, bigint, uniqueIndex, jsonb, index } from "drizzle-orm/pg-core";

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
    // El titular pidió no aparecer en la consulta pública por documento.
    ocultarConsulta: boolean("ocultar_consulta").notNull().default(false),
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
    ordenId: text("orden_id"), // la orden que la creó (para revertir si se anula el pago)
    creadoEn: timestamp("creado_en", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("matricula_usuario_curso_idx").on(t.userId, t.cursoId)],
);

// --- Compras ---
export const orden = pgTable("orden", {
  id: text("id").primaryKey(),
  referencia: text("referencia").notNull().unique(), // la que viaja a la pasarela
  estado: text("estado").notNull().default("pendiente"), // pendiente | aprobada | rechazada | anulada | error
  totalCop: integer("total_cop").notNull(),
  moneda: text("moneda").notNull().default("COP"),
  compradorId: text("comprador_id").references(() => user.id, { onDelete: "set null" }), // sesión al comprar, si había
  usuarioId: text("usuario_id").references(() => user.id, { onDelete: "set null" }), // cuenta que recibe los cursos
  facturacion: jsonb("facturacion").notNull(),
  matriculaDatos: jsonb("matricula_datos").notNull(),
  versionTerminos: text("version_terminos").notNull(),
  versionDatos: text("version_datos").notNull(),
  aceptadoEn: timestamp("aceptado_en", { withTimezone: true }).notNull(),
  ipAceptacion: text("ip_aceptacion"),
  transaccionId: text("transaccion_id"),
  medioPago: text("medio_pago"),
  aprobadaEn: timestamp("aprobada_en", { withTimezone: true }),
  creadoEn: timestamp("creado_en", { withTimezone: true }).notNull().defaultNow(),
  actualizadoEn: timestamp("actualizado_en", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("orden_estado_idx").on(t.estado)]);

export const ordenItem = pgTable("orden_item", {
  id: text("id").primaryKey(),
  ordenId: text("orden_id").notNull().references(() => orden.id, { onDelete: "cascade" }),
  cursoId: text("curso_id").notNull().references(() => curso.id, { onDelete: "restrict" }),
  tituloCurso: text("titulo_curso").notNull(),
  precioCop: integer("precio_cop").notNull(),
  yaTenia: boolean("ya_tenia").notNull().default(false), // la cuenta ya tenía el curso al aprobarse
}, (t) => [uniqueIndex("orden_item_unico_idx").on(t.ordenId, t.cursoId)]);

/** Cada aviso recibido de la pasarela. La huella única evita procesar dos veces el mismo aviso. */
export const eventoPago = pgTable("evento_pago", {
  id: text("id").primaryKey(),
  huella: text("huella").notNull().unique(), // transacción + estado
  referencia: text("referencia").notNull(),
  transaccionId: text("transaccion_id").notNull(),
  estado: text("estado").notNull(),
  montoCentavos: bigint("monto_centavos", { mode: "number" }).notNull(),
  moneda: text("moneda").notNull(),
  origen: text("origen").notNull(), // webhook | consulta
  resultado: text("resultado").notNull(), // aplicado | ignorado | rechazado: motivo
  cuerpo: jsonb("cuerpo"),
  recibidoEn: timestamp("recibido_en", { withTimezone: true }).notNull().defaultNow(),
});

// --- Avance ---
/** Avance por clase. En video, `vistos` es un mapa de tramos de 5 s ("0"/"1"): cuenta segundos realmente vistos. */
export const progresoClase = pgTable("progreso_clase", {
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  claseId: text("clase_id").notNull().references(() => clase.id, { onDelete: "cascade" }),
  vistos: text("vistos").notNull().default(""),
  duracionSeg: integer("duracion_seg").notNull().default(0),
  posicionSeg: integer("posicion_seg").notNull().default(0),
  completadaEn: timestamp("completada_en", { withTimezone: true }),
  actualizadoEn: timestamp("actualizado_en", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [primaryKey({ columns: [t.userId, t.claseId] })]);

// --- Examen y constancias ---
/** Un intento del examen. `ciclo` es la realización del curso (1, 2, … cuando el estudiante actualiza la fecha). */
export const intentoExamen = pgTable("intento_examen", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  cursoId: text("curso_id").notNull().references(() => curso.id, { onDelete: "cascade" }),
  ciclo: integer("ciclo").notNull(),
  preguntas: jsonb("preguntas").notNull(), // [{ preguntaId, opciones: [opcionId…] }] en el orden mostrado
  respuestas: jsonb("respuestas"),
  nota: integer("nota"),
  aprobado: boolean("aprobado"),
  iniciadoEn: timestamp("iniciado_en", { withTimezone: true }).notNull().defaultNow(),
  enviadoEn: timestamp("enviado_en", { withTimezone: true }),
}, (t) => [index("intento_usuario_curso_idx").on(t.userId, t.cursoId)]);

export const constancia = pgTable("constancia", {
  id: text("id").primaryKey(),
  codigo: text("codigo").notNull().unique(),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "restrict" }),
  cursoId: text("curso_id").notNull().references(() => curso.id, { onDelete: "restrict" }),
  ciclo: integer("ciclo").notNull(),
  intentoId: text("intento_id").references(() => intentoExamen.id, { onDelete: "set null" }),
  // Copia de los datos al emitir: la constancia no cambia si luego cambian curso o perfil.
  nombres: text("nombres").notNull(),
  apellidos: text("apellidos").notNull(),
  tipoDocumento: text("tipo_documento").notNull(),
  numeroDocumento: text("numero_documento").notNull(),
  documentoHash: text("documento_hash").notNull(), // HMAC del número, para la consulta pública
  cursoTitulo: text("curso_titulo").notNull(),
  intensidadHoras: integer("intensidad_horas").notNull(),
  fechaRealizacion: text("fecha_realizacion").notNull(), // AAAA-MM-DD en America/Bogota, la pone el sistema
  versionPlantilla: text("version_plantilla").notNull(),
  reemplazaId: text("reemplaza_id"), // reemisión por corrección
  reemplazadaPorId: text("reemplazada_por_id"),
  motivoReemision: text("motivo_reemision"),
  emitidaEn: timestamp("emitida_en", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("constancia_doc_idx").on(t.documentoHash), uniqueIndex("constancia_ciclo_idx").on(t.userId, t.cursoId, t.ciclo, t.reemplazaId)]);

export const solicitud = pgTable("solicitud", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull().references(() => user.id, { onDelete: "cascade" }),
  tipo: text("tipo").notNull(), // correccion | ocultar_consulta | mostrar_consulta
  detalle: text("detalle").notNull(),
  estado: text("estado").notNull().default("pendiente"), // pendiente | resuelta | rechazada
  respuesta: text("respuesta"),
  resueltaPor: text("resuelta_por"),
  creadoEn: timestamp("creado_en", { withTimezone: true }).notNull().defaultNow(),
  resueltaEn: timestamp("resuelta_en", { withTimezone: true }),
});

/** Registro de consultas públicas: nunca guarda la cédula en claro. */
export const consultaPublica = pgTable("consulta_publica", {
  id: bigint("id", { mode: "number" }).primaryKey().generatedAlwaysAsIdentity(),
  documentoHash: text("documento_hash").notNull(),
  ipHash: text("ip_hash").notNull(),
  resultados: integer("resultados").notNull(),
  creadoEn: timestamp("creado_en", { withTimezone: true }).notNull().defaultNow(),
}, (t) => [index("consulta_ip_idx").on(t.ipHash, t.creadoEn), index("consulta_doc_idx").on(t.documentoHash, t.creadoEn)]);

// --- Token de acceso de historiasclinicas.net ---
/** Compra del token que activa la app en un equipo. No guarda nada clínico. El token se firma al vuelo, no se guarda. */
export const ordenToken = pgTable("orden_token", {
  id: text("id").primaryKey(),
  referencia: text("referencia").notNull().unique(), // HCT-…
  equipo: text("equipo").notNull(), // identificador al azar del navegador
  correo: text("correo").notNull(),
  celular: text("celular").notNull(),
  estado: text("estado").notNull().default("pendiente"), // pendiente | aprobada | rechazada | anulada | error
  totalCop: integer("total_cop").notNull(),
  transaccionId: text("transaccion_id"),
  medioPago: text("medio_pago"),
  versionTerminos: text("version_terminos").notNull(),
  versionDatos: text("version_datos").notNull(),
  creadoEn: timestamp("creado_en", { withTimezone: true }).notNull().defaultNow(),
  aprobadaEn: timestamp("aprobada_en", { withTimezone: true }),
}, (t) => [index("orden_token_equipo_idx").on(t.equipo, t.creadoEn)]);
