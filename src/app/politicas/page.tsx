import { DatosVendedor } from "@/components/datos-vendedor";
import { VERSION_TERMINOS } from "@/lib/legal";
export const dynamic = "force-dynamic";
export const metadata = { title: "Términos y políticas" };
export default function Politicas() {
  return (<>
    <h1>Términos y políticas</h1>
    <p className="ayuda">Versión del {VERSION_TERMINOS}.</p>

    <h2>Quién vende</h2>
    <DatosVendedor />

    <h2>Precio y pago</h2>
    <p>El precio publicado es el total en pesos colombianos. El valor en otras monedas es informativo: tu banco aplica su tasa y puede sumar comisiones. El pago lo procesa Wompi (Bancolombia); no recibimos ni guardamos los datos de tu tarjeta o cuenta. La entrega ocurre al confirmarse el pago, normalmente en minutos.</p>

    <h2 id="token">Token de historiasclinicas.net</h2>
    <ul>
      <li>Es un producto digital de pago único que activa la app. No vence.</li>
      <li><strong>Activa únicamente el navegador desde el que se compra.</strong> Para abrir tu propio consultorio en otros equipos tuyos no pagas otro token: los conectas entre sí, hasta 5, con tu misma frase de acceso. El token es para un solo médico.</li>
      <li>Se entrega en pantalla y por correo. Se fabrica a la medida de ese navegador y activa la app de inmediato.</li>
      <li>Si borras los datos del navegador o cambias de equipo, el token deja de servir ahí. Tu respaldo te permite recuperar tu consultorio.</li>
      <li>Necesitas internet para comprar y activar. Después la app funciona sin conexión en un navegador actualizado. Otras herramientas y enlaces pueden necesitar internet.</li>
      <li>Las historias clínicas se guardan solo en tu equipo. Su custodia, los respaldos y la frase de acceso son responsabilidad tuya: no tenemos copia ni podemos recuperarlas.</li>
      <li>La app es una herramienta de registro. No reemplaza el criterio del profesional.</li>
    </ul>

    <h2>Cursos</h2>
    <p>Son de educación informal (Decreto 1075 de 2015, art. 2.6.6.8). No conducen a título ni a certificado de aptitud ocupacional. Al terminarlos se expide una constancia de asistencia.</p>

    <h2 id="devoluciones">Devoluciones</h2>
    <p><strong>Token activado: no hay devolución por cambio de opinión.</strong> Antes de pagar aceptas que la entrega y la activación empiecen de inmediato y que el token se haga a la medida de tu navegador; por eso no aplica el derecho de retracto (Ley 1480 de 2011, art. 47, numerales 1 y 3).</p>
    <p><strong>Sí devolvemos el dinero</strong> si:</p>
    <ul>
      <li>pagaste y el token no llegó, o no activa la app y no logramos solucionarlo;</li>
      <li>se cobró dos veces o por un valor distinto;</li>
      <li>no activaste el token y lo pides dentro de los 5 días hábiles siguientes a la compra;</li>
      <li>la ley lo ordena en otro caso, incluida la garantía legal.</li>
    </ul>
    <p>En los cursos puedes retractarte dentro de los 5 días hábiles siguientes a la compra, si no has empezado a verlos.</p>
    <p>Para pedirlo, escríbenos con la referencia de compra. Devolvemos el dinero en máximo 15 días calendario, por el mismo medio de pago cuando sea posible.</p>

    <h2>Reversión del pago</h2>
    <p>Si hubo fraude, no pediste la compra, no la recibiste, no corresponde o es defectuosa, puedes pedir la reversión (Ley 1480 de 2011, art. 51). Escríbenos y avisa a tu banco dentro de los 5 días hábiles siguientes a enterarte.</p>

    <h2>Quejas y reclamos</h2>
    <p>Escríbenos por los canales de «Quién vende». También puedes acudir a la <a href="https://www.sic.gov.co" target="_blank" rel="noopener noreferrer">Superintendencia de Industria y Comercio</a>.</p>

    <h2 id="datos">Tratamiento de datos personales</h2>
    <p>El responsable es quien figura en «Quién vende» (Ley 1581 de 2012).</p>
    <ul>
      <li><strong>Al comprar un token</strong> guardamos tu correo, tu celular, un identificador al azar de tu navegador y el estado del pago. Sirven para entregarte el token, atenderte y cumplir obligaciones contables.</li>
      <li><strong>Al comprar un curso</strong> guardamos además tus datos de facturación y matrícula, y tu avance, para darte acceso y expedir tu constancia.</li>
      <li><strong>Consulta pública de constancias:</strong> con el número de documento se ven el primer nombre, las iniciales de los apellidos, el curso, la intensidad, la fecha y el código.</li>
      <li><strong>Pacientes:</strong> sus datos se quedan en tu equipo. No los recibimos.</li>
      <li><strong>Proveedores:</strong> Wompi (pagos), Netlify (sitio), Neon (base de datos) y Google (correo) tratan los datos necesarios para su servicio, y pueden hacerlo fuera de Colombia. No vendemos tus datos.</li>
      <li><strong>Conservación:</strong> el tiempo necesario para esos fines y el que exija la ley.</li>
    </ul>
    <p>Puedes conocer, actualizar, corregir o eliminar tus datos, pedir prueba de tu autorización y revocarla, cuando la ley no obligue a conservarlos. Escríbenos por los mismos canales: respondemos consultas en 10 días hábiles y reclamos en 15. También puedes presentar una queja ante la Superintendencia de Industria y Comercio.</p>
  </>);
}
