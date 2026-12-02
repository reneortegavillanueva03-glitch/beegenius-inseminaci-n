import { base44 } from "@/api/base44Client";

let cachedActor = null;

async function actorName() {
  if (cachedActor !== null) return cachedActor;
  try {
    const me = await base44.auth.me();
    cachedActor = me?.full_name || me?.email || "";
  } catch {
    cachedActor = "";
  }
  return cachedActor;
}

// Elimina un registro y deja constancia en la auditoría con su código.
export async function deleteWithAudit(entity, id, module) {
  let record = null;
  try {
    record = await entity.get(id);
  } catch {
    record = null;
  }
  await entity.delete(id);
  const code = record?.code || record?.number || record?.title || record?.customer || record?.hiveCode || "";
  await logAudit({
    module,
    recordCode: code,
    action: "eliminado",
    detail: code ? `Registro ${code} eliminado` : "Registro eliminado",
  });
}

// Deja constancia de un cambio. Nunca bloquea el registro principal si falla.
export async function logAudit({ module, recordCode = "", action = "creado", detail = "" }) {
  try {
    await base44.entities.AuditLog.create({
      module,
      recordCode,
      action,
      detail,
      actor: await actorName(),
    });
  } catch {
    // Sin auditoría el registro principal sigue siendo válido
  }
}