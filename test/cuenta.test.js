import { describe, expect, it } from "vitest";
import { conCuenta, enlaceCuenta, mensajeCuenta } from "../src/lib/cuenta.js";

describe("hablar con tu cuenta de Claude", () => {
  it("va apagado hasta que lo enciendes", () => {
    expect(conCuenta({})).toBe(false);
    expect(conCuenta({ "cfg/claude": { v: { cuenta: true }, t: 1 } })).toBe(true);
  });
  it("lleva lo que has dicho y con quién hablas", () => {
    const t = mensajeCuenta("¿Ceno pizza & cerveza?", { con: "nutricion" }), e = enlaceCuenta(t);
    expect(t).toMatch(/^¿Ceno pizza & cerveza\?/);
    expect(t).toContain("papel nutricion");
    expect(e.entero).toBe(true);
    expect(new URL(e.url).searchParams.get("q")).toBe(t);
  });
  it("si es muy largo no lo manda cortado", () => {
    expect(enlaceCuenta(mensajeCuenta("a".repeat(7000), {}))).toEqual({ url: "https://claude.ai/new", entero: false });
  });
  it("la noche y la semana dicen a qué contestan", () => {
    expect(mensajeCuenta("Bien", { modo: "noche", pregunta: "¿Cómo ha ido?" })).toContain("«¿Cómo ha ido?»");
    expect(mensajeCuenta("Vamos", { con: "plan", modo: "semana" })).toContain("informe");
  });
});
