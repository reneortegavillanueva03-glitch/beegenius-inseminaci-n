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