import fs from "node:fs";
import { execSync } from "node:child_process";

export function ultimoEnlace(correo: string) {
  const lineas = fs.readFileSync(".correos/buzon.jsonl", "utf8").trim().split("\n").map((l) => JSON.parse(l));
  const m = lineas.filter((l) => l.para === correo).pop();
  return m.texto.match(/https?:\/\/\S+/)[0] as string;
}
export function crear(script: string, correo: string, nombre: string) {
  execSync(`npm run -s ${script} -- ${correo} "${nombre}"`, { stdio: "pipe" });
}
export function sql(q: string) {
  return execSync(`psql postgresql://academia:academia@localhost:5432/academia -Atc "${q}"`).toString().trim();
}
