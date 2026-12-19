"use server";
import { redirect } from "next/navigation";
import { leerCarrito, guardarCarrito } from "@/lib/carrito";

export async function agregarAlCarrito(form: FormData) {
  const id = String(form.get("cursoId"));
  await guardarCarrito([...(await leerCarrito()), id]);
  redirect("/carrito");
}
export async function quitarDelCarrito(form: FormData) {
  const id = String(form.get("cursoId"));
  await guardarCarrito((await leerCarrito()).filter((x) => x !== id));
  redirect("/carrito");
}
