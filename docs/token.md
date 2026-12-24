# Venta del token de historiasclinicas.net

historiasclinicas.net es un sitio estático que funciona sin internet. Esta academia cobra su token con el mismo Wompi y lo entrega firmado. Costo fijo: $0.

1. La app abre `/token?equipo=<identificador del navegador>`.
2. Se paga en Wompi. El aviso llega a `/api/pagos/wompi`, como en los cursos.
3. `/token/resultado` devuelve a la persona a la app con el token en la dirección, y la app se activa sola. Una copia va al correo.

Si se cae internet en cualquier punto, basta con volver a `/token/resultado?equipo=…` (en la app, «Ya pagué»). No se cobra dos veces por el mismo equipo.

## Precios

Aprobados el 24/12/2026, en `src/lib/precio.ts`:

- **Un navegador:** $290.000 de lanzamiento; después, $390.000. Un solo pago.
- **Toda la clínica:** 2 salarios mínimos legales mensuales vigentes en Colombia. En desarrollo: se muestra, no se cobra. **Cada enero** hay que agregar el salario nuevo a `SMMLV`; si falta, usa el último.

**Otras monedas.** Wompi cobra siempre en pesos. La página muestra la equivalencia en la moneda del país de la visita, con la tasa del día de currency-api (gratis, sin clave), y permite elegir otra. Si no hay tasa, muestra solo pesos.

## Variables en Netlify

| Variable | Valor |
|---|---|
| `TOKEN_PRECIO_COP` | Opcional. Cambia el precio sin tocar el código, en pesos y sin puntos: `390000` |
| `TOKEN_LLAVE_PRIVADA` | **Secreta.** En `emitir.html` de la app: «Copiar llave para Netlify» |
| `WOMPI_PRIVATE_KEY` | **Secreta.** Llave `prv_…` de Wompi: confirma el pago aunque el aviso se demore |

Sin llave, la venta queda cerrada y no se cobra. En el sitio público también queda cerrada mientras `WOMPI_ENV` no sea `production`: una tarjeta de prueba daría un token de verdad. `TOKEN_RETORNO` (opcional) cambia la dirección de regreso.

Una anulación en Wompi marca la orden, pero no apaga una app ya activada: funciona sin internet.
