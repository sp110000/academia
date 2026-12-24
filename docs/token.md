# Venta del token de historiasclinicas.net

historiasclinicas.net es un sitio estático que funciona sin internet. Esta academia cobra su token con el mismo Wompi y lo entrega firmado. Costo fijo: $0.

1. La app abre `/token?equipo=<identificador del navegador>`.
2. Se paga en Wompi. El aviso llega a `/api/pagos/wompi`, como en los cursos.
3. `/token/resultado` devuelve a la persona a la app con el token en la dirección, y la app se activa sola. Una copia va al correo.

Si se cae internet en cualquier punto, basta con volver a `/token/resultado?equipo=…` (en la app, «Ya pagué»). No se cobra dos veces por el mismo equipo.

## Variables en Netlify

| Variable | Valor |
|---|---|
| `TOKEN_PRECIO_COP` | Precio en pesos, sin puntos: `60000` |
| `TOKEN_LLAVE_PRIVADA` | **Secreta.** En `emitir.html` de la app: «Copiar llave para Netlify» |
| `WOMPI_PRIVATE_KEY` | **Secreta.** Llave `prv_…` de Wompi: confirma el pago aunque el aviso se demore |

Sin precio o sin llave, la venta queda cerrada y no se cobra. `TOKEN_RETORNO` (opcional) cambia la dirección de regreso.

Una anulación en Wompi marca la orden, pero no apaga una app ya activada: funciona sin internet.
