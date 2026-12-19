export function BotonWhatsapp() {
  const n = process.env.NEXT_PUBLIC_WHATSAPP?.replace(/\D/g, "");
  if (!n) return null;
  const texto = encodeURIComponent("Hola, quiero información sobre los cursos de la Academia.");
  return <a className="whatsapp" href={`https://wa.me/${n}?text=${texto}`} target="_blank" rel="noopener noreferrer">WhatsApp</a>;
}
