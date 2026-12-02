import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const dateOf = (value) => (typeof value === "string" ? value : "");

// Ficha pública de trazabilidad: solo datos verificables de la reina, sin acceso al resto del sistema.
export const getPublicQueen = createServerFn({ method: "GET" })
  .validator(z.object({ code: z.string().trim().min(1).max(80) }))
  .handler(async ({ data, context }) => {
    const service = context.getBase44().asServiceRole;
    const escaped = data.code.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const page = await service.entities.Queen.filter(
      { code: { $regex: `^${escaped}$`, $options: "i" } },
      { limit: 1 }
    );
    const queen = page.items?.[0];
    if (!queen) return null;

    // Cadena materna hasta tres generaciones, para acreditar la genealogía.
    const chain = [];
    let motherCode = (queen.motherCode ?? "").trim();
    while (motherCode && chain.length < 3) {
      const found = await service.entities.Queen.filter({ code: motherCode }, { limit: 1 });
      const mother = found.items?.[0];
      if (!mother) break;
      chain.push({ code: mother.code, line: mother.line ?? "", apiary: mother.apiary ?? "" });
      motherCode = (mother.motherCode ?? "").trim();
    }
    // Si la madre está registrada solo como reina madre, se acredita igual su código.
    if (chain.length === 0 && (queen.motherCode ?? "").trim()) {
      chain.push({ code: queen.motherCode.trim(), line: "", apiary: "" });
    }

    return {
      code: queen.code,
      line: queen.line ?? "",
      type: queen.type ?? "",
      status: queen.status ?? "",
      apiary: queen.apiary ?? "",
      motherCode: queen.motherCode ?? "",
      graftDate: dateOf(queen.graftDate),
      cageDate: dateOf(queen.cageDate),
      emergenceDate: dateOf(queen.emergenceDate),
      inseminationDate: dateOf(queen.inseminationDate),
      layingDate: dateOf(queen.layingDate),
      chain,
    };
  });