import { test, expect } from "vitest";
import { estadoConstancia, vencimiento, hoyBogota } from "../src/lib/fechas";

test("vigencia por realización y día local, incluso si se reexpide", () => {
  const k = { fechaRealizacion: "2026-12-21" };
  expect(vencimiento(k.fechaRealizacion)).toBe("2028-12-21");
  expect(estadoConstancia(k, hoyBogota(new Date("2028-12-22T04:59Z")))).toBe("Vigente");
  expect(estadoConstancia(k, hoyBogota(new Date("2028-12-22T05:00Z")))).toBe("Vencida");
  expect(estadoConstancia({ ...k, reemplazadaPorId: "otra" }, "2029-01-01")).toBe("Reemplazada");
  expect(vencimiento("2024-02-29")).toBe("2026-02-28");
});
