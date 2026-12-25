# Sincronizar equipos por Google Drive

`historiasclinicas.net` puede mantener al día los equipos de un médico por el Google Drive de ese médico. Esta academia solo canjea el permiso (`/api/google`): Google exige un secreto que no puede ir en una página pública. No guarda nada y nunca recibe datos del consultorio.

## Encenderlo (una vez, gratis)

1. En <https://console.cloud.google.com> crea un proyecto.
2. **APIs y servicios → Biblioteca**: habilita *Google Drive API*.
3. **Google Auth Platform**: tipo *Externo*, nombre `historiasclinicas.net`, tu correo, y dominio autorizado `historiasclinicas.net`.
4. **Acceso a datos**: agrega solo `https://www.googleapis.com/auth/drive.appdata` (no es un permiso sensible).
5. **Público**: pulsa *Publicar aplicación*. En modo de prueba, Google desconecta a los médicos cada 7 días.
6. **Clientes → Crear cliente**, tipo *Aplicación web*. URI de redirección autorizado, exacto: `https://www.historiasclinicas.net/google.html`.
7. En Netlify agrega `GOOGLE_CLIENT_ID` y `GOOGLE_CLIENT_SECRET` y vuelve a desplegar.

Comprobar: `https://academia.historiasclinicas.net/api/google` responde `{"cliente":"…"}`. Con `null`, falta una variable.
