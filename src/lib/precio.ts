/** Precios de historiasclinicas.net. Se cobra siempre en pesos; las demás monedas son la equivalencia del día. */

// PRUEBA TEMPORAL (24/12/2026): primera compra real. Al terminar, volver a 290_000, el precio de lanzamiento.
export const PRECIO_TOKEN = 9_999; // TOKEN_PRECIO_COP lo cambia sin tocar el código
export const PRECIO_TOKEN_NORMAL = 390_000;

/** Salario mínimo mensual de Colombia. 2027: acuerdo del 15/12/2026; VERIFICAR con el decreto y agregar cada año. */
const SMMLV: Record<number, number> = { 2026: 1_750_905, 2027: 1_927_746 };

/** Integración de los computadores de una clínica: 2 salarios mínimos del año en curso (hora de Colombia). */
export function precioClinica(hoy = new Date()) {
  const anio = Number(hoy.toLocaleDateString("sv-SE", { timeZone: "America/Bogota" }).slice(0, 4));
  return 2 * (SMMLV[anio] ?? SMMLV[Math.max(...Object.keys(SMMLV).map(Number))]);
}

// País (ISO 3166) → moneda (ISO 4217).
const POR_MONEDA: Record<string, string> = {
  USD: "US PR EC SV PA VI GU AS MP UM TC VG FM MH PW TL BQ IO",
  EUR: "AD AT BE BG CY DE EE ES FI FR GR HR IE IT LT LU LV MC ME MT NL PT SI SK SM VA XK GP MQ GF RE YT PM BL MF AX TF",
  COP: "CO", MXN: "MX", PEN: "PE", CLP: "CL", ARS: "AR", BRL: "BR", BOB: "BO", PYG: "PY", UYU: "UY", VES: "VE", GTQ: "GT", HNL: "HN", NIO: "NI",
  CRC: "CR", DOP: "DO", CUP: "CU", HTG: "HT", JMD: "JM", TTD: "TT", BBD: "BB", BSD: "BS", BZD: "BZ", GYD: "GY", SRD: "SR", XCD: "AG DM GD KN LC VC AI MS",
  AWG: "AW", XCG: "CW SX", KYD: "KY", BMD: "BM", CAD: "CA", GBP: "GB GG JE IM", CHF: "CH LI", DKK: "DK GL FO", NOK: "NO SJ BV", SEK: "SE", ISK: "IS",
  PLN: "PL", CZK: "CZ", HUF: "HU", RON: "RO", RSD: "RS", ALL: "AL", MKD: "MK", BAM: "BA", MDL: "MD", UAH: "UA", BYN: "BY", RUB: "RU", TRY: "TR",
  GEL: "GE", AMD: "AM", AZN: "AZ", KZT: "KZ", UZS: "UZ", KGS: "KG", TJS: "TJ", TMT: "TM", MNT: "MN", CNY: "CN", HKD: "HK", MOP: "MO", TWD: "TW",
  JPY: "JP", KRW: "KR", KPW: "KP", INR: "IN", PKR: "PK", BDT: "BD", LKR: "LK", NPR: "NP", BTN: "BT", MVR: "MV", AFN: "AF", THB: "TH", VND: "VN",
  LAK: "LA", KHR: "KH", MMK: "MM", MYR: "MY", SGD: "SG", IDR: "ID", PHP: "PH", BND: "BN", AED: "AE", SAR: "SA", QAR: "QA", KWD: "KW", BHD: "BH",
  OMR: "OM", YER: "YE", IQD: "IQ", IRR: "IR", JOD: "JO", LBP: "LB", SYP: "SY", ILS: "IL PS", EGP: "EG", LYD: "LY", TND: "TN", DZD: "DZ", MAD: "MA EH",
  MRU: "MR", XOF: "BJ BF CI GW ML NE SN TG", XAF: "CM CF TD CG GQ GA", NGN: "NG", GHS: "GH", GMD: "GM", GNF: "GN", SLE: "SL", LRD: "LR", CVE: "CV",
  STN: "ST", CDF: "CD", AOA: "AO", ZAR: "ZA", NAD: "NA", BWP: "BW", LSL: "LS", SZL: "SZ", MZN: "MZ", ZMW: "ZM", ZWG: "ZW", MWK: "MW", TZS: "TZ",
  KES: "KE", UGX: "UG", RWF: "RW", BIF: "BI", ETB: "ET", ERN: "ER", DJF: "DJ", SOS: "SO", SSP: "SS", SDG: "SD", MGA: "MG", KMF: "KM", MUR: "MU",
  SCR: "SC", SHP: "SH AC", FKP: "FK", GIP: "GI", AUD: "AU KI NR TV NF CX CC HM", NZD: "NZ CK NU PN TK", FJD: "FJ", PGK: "PG", SBD: "SB", VUV: "VU",
  WST: "WS", TOP: "TO", XPF: "PF NC WF",
};
const MONEDA_DE = Object.fromEntries(Object.entries(POR_MONEDA).flatMap(([m, paises]) => paises.split(" ").map((p) => [p, m])));
export const MONEDAS = Object.keys(POR_MONEDA).sort();

/** País de la visita: el que informa Netlify y, si falta, la región del idioma del navegador. */
export function paisDeVisita(h: Headers): string | null {
  try {
    const p = JSON.parse(Buffer.from(h.get("x-nf-geo") ?? "", "base64").toString("utf8"))?.country?.code;
    if (typeof p === "string" && MONEDA_DE[p]) return p;
  } catch {}
  const region = /^[a-z]{2,3}(?:-[a-z]{4})?-([a-z]{2})\b/i.exec(h.get("accept-language") ?? "")?.[1]?.toUpperCase();
  return region && MONEDA_DE[region] ? region : null;
}

/** Moneda elegida a mano o la del país. Sin país conocido, dólares. */
export function monedaDeVisita(h: Headers, elegida?: string) {
  if (elegida && MONEDAS.includes(elegida)) return elegida;
  const pais = paisDeVisita(h);
  return pais ? MONEDA_DE[pais] : "USD";
}

// Tasas diarias, gratis y sin clave (currency-api, dominio público); la segunda es su respaldo oficial.
const FUENTES = process.env.TASAS_URL ? [process.env.TASAS_URL] : [
  "https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/cop.min.json",
  "https://latest.currency-api.pages.dev/v1/currencies/cop.min.json",
];

/** Unidades de cada moneda por un peso, o null si ninguna fuente responde. */
async function tasas(): Promise<{ fecha: string; cop: Record<string, number> } | null> {
  for (const url of FUENTES) {
    try {
      const r = await fetch(url, { next: { revalidate: 6 * 3600 }, signal: AbortSignal.timeout(3000) });
      const j = await r.json();
      if (r.ok && typeof j?.cop?.usd === "number" && typeof j.date === "string") return { fecha: j.date, cop: j.cop };
    } catch {}
  }
  return null;
}

/** Convierte pesos a texto en `moneda`. Null si es COP o no hay tasa: entonces solo se muestran los pesos. */
export async function conversor(moneda: string) {
  if (moneda === "COP") return null;
  const t = await tasas();
  const tasa = t?.cop[moneda.toLowerCase()];
  if (!t || typeof tasa !== "number" || !(tasa > 0)) return null;
  const f = new Intl.NumberFormat("es-CO", { style: "currency", currency: moneda, currencyDisplay: "code" });
  return { fecha: t.fecha, texto: (cop: number) => f.format(cop * tasa) };
}
