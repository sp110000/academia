import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { twoFactor } from "better-auth/plugins";
import { nextCookies } from "better-auth/next-js";
import { db, schema } from "@/db";
import { enviarCorreo } from "./correo";

export const auth = betterAuth({
  appName: "Academia Historias Clínicas",
  baseURL: process.env.BETTER_AUTH_URL,
  secret: process.env.BETTER_AUTH_SECRET,
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: {
      user: schema.user,
      session: schema.session,
      account: schema.account,
      verification: schema.verification,
      twoFactor: schema.twoFactor,
      rateLimit: schema.rateLimit,
    },
  }),
  user: {
    additionalFields: { role: { type: "string", input: false, defaultValue: "estudiante" } },
  },
  emailAndPassword: {
    enabled: true,
    // Las cuentas las crea el sistema al aprobarse un pago; no hay registro abierto.
    disableSignUp: true,
    minPasswordLength: 10,
    revokeSessionsOnPasswordReset: true,
    resetPasswordTokenExpiresIn: 60 * 60 * 24, // 24 h
    sendResetPassword: async ({ user, url }) => {
      await enviarCorreo({
        para: user.email,
        asunto: "Define o restablece tu contraseña",
        texto:
          `Hola, ${user.name}.\n\nUsa este enlace para definir tu contraseña (vence en 24 horas):\n${url}\n\n` +
          `Si no lo solicitaste, ignora este mensaje. Nunca te enviaremos una contraseña por correo.`,
      });
    },
  },
  session: { expiresIn: 60 * 60 * 24 * 30, updateAge: 60 * 60 * 24 },
  rateLimit: {
    enabled: true,
    storage: "database",
    window: 60,
    max: 60,
    customRules: {
      "/sign-in/email": { window: 300, max: 5 },
      "/request-password-reset": { window: 900, max: 3 },
      "/reset-password": { window: 900, max: 5 },
      "/two-factor/verify-totp": { window: 300, max: 5 },
    },
  },
  advanced: { ipAddress: { ipAddressHeaders: ["x-nf-client-connection-ip", "x-forwarded-for"] } },
  plugins: [twoFactor({ issuer: "Academia HC" }), nextCookies()],
});

export type Sesion = typeof auth.$Infer.Session;
