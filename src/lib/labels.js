export const QUEEN_STATUS = {
  virgen: { label: "Virgen", className: "bg-secondary text-foreground/70" },
  inseminada: { label: "Inseminada", className: "bg-[hsl(var(--honey-soft))] text-[hsl(32_65%_30%)]" },
  en_postura: { label: "En postura", className: "bg-[hsl(150_40%_93%)] text-[hsl(155_45%_26%)]" },
  retenida: { label: "Retenida", className: "bg-[hsl(203_30%_93%)] text-[hsl(203_35%_32%)]" },
  descartada: { label: "Descartada", className: "bg-[hsl(4_70%_95%)] text-[hsl(4_65%_40%)]" },
};

export const QUEEN_STATUS_OPTIONS = Object.entries(QUEEN_STATUS).map(([value, item]) => ({
  value,
  label: item.label,
}));

export const MOTHER_QUEEN_STATUS = {
  activa: { label: "Activa", className: "bg-[hsl(150_40%_93%)] text-[hsl(155_45%_26%)]" },
  retenida: { label: "Retenida", className: "bg-[hsl(var(--honey-soft))] text-[hsl(32_65%_30%)]" },
  retirada: { label: "Retirada", className: "bg-secondary text-foreground/70" },
};

export const MOTHER_QUEEN_STATUS_OPTIONS = Object.entries(MOTHER_QUEEN_STATUS).map(([value, item]) => ({
  value,
  label: item.label,
}));

export const RESULT = {
  pendiente: { label: "Pendiente", className: "bg-[hsl(var(--honey-soft))] text-[hsl(32_65%_30%)]" },
  aceptada: { label: "Aceptada", className: "bg-[hsl(150_40%_93%)] text-[hsl(155_45%_26%)]" },
  rechazada: { label: "Rechazada", className: "bg-[hsl(4_70%_95%)] text-[hsl(4_65%_40%)]" },
};

export const RESULT_OPTIONS = Object.entries(RESULT).map(([value, item]) => ({ value, label: item.label }));

export const NUC_STATUS = {
  libre: { label: "Libre", className: "bg-[hsl(150_40%_93%)] text-[hsl(155_45%_26%)]" },
  ocupado: { label: "Ocupado", className: "bg-[hsl(203_30%_93%)] text-[hsl(203_35%_32%)]" },
  mantenimiento: { label: "Mantenimiento", className: "bg-[hsl(var(--honey-soft))] text-[hsl(32_65%_30%)]" },
};

export const NUC_STATUS_OPTIONS = Object.entries(NUC_STATUS).map(([value, item]) => ({ value, label: item.label }));

export const NUC_TYPE = {
  fecundacion: { label: "Fecundación", className: "bg-[hsl(203_30%_93%)] text-[hsl(203_35%_32%)]" },
  banco: { label: "Banco de reinas", className: "bg-[hsl(270_35%_94%)] text-[hsl(270_35%_38%)]" },
  cria: { label: "Cría", className: "bg-[hsl(150_40%_93%)] text-[hsl(155_45%_26%)]" },
  produccion: { label: "Producción", className: "bg-secondary text-foreground/70" },
};

export const NUC_TYPE_OPTIONS = Object.entries(NUC_TYPE).map(([value, item]) => ({ value, label: item.label }));

export const DRONE_STATUS = {
  disponible: { label: "Disponible", className: "bg-[hsl(150_40%_93%)] text-[hsl(155_45%_26%)]" },
  colectado: { label: "Colectado", className: "bg-[hsl(var(--honey-soft))] text-[hsl(32_65%_30%)]" },
  descartado: { label: "Descartado", className: "bg-[hsl(4_70%_95%)] text-[hsl(4_65%_40%)]" },
};

export const DRONE_STATUS_OPTIONS = Object.entries(DRONE_STATUS).map(([value, item]) => ({
  value,
  label: item.label,
}));

export const DRONE_TYPE = {
  rubio: { label: "Rubio", className: "bg-[hsl(var(--honey-soft))] text-[hsl(32_65%_30%)]" },
  negro: { label: "Negro", className: "bg-secondary text-foreground/70" },
  rayado: { label: "Rayado", className: "bg-[hsl(203_30%_93%)] text-[hsl(203_35%_32%)]" },
};

export const DRONE_TYPE_OPTIONS = Object.entries(DRONE_TYPE).map(([value, item]) => ({
  value,
  label: item.label,
}));

export const HIVE_STATUS = {
  activa: { label: "Activa", className: "bg-[hsl(150_40%_93%)] text-[hsl(155_45%_26%)]" },
  en_revision: { label: "En revisión", className: "bg-[hsl(var(--honey-soft))] text-[hsl(32_65%_30%)]" },
  debil: { label: "Débil", className: "bg-[hsl(4_70%_95%)] text-[hsl(4_65%_40%)]" },
  sin_reina: { label: "Sin reina", className: "bg-[hsl(270_35%_94%)] text-[hsl(270_35%_38%)]" },
  descartada: { label: "Descartada", className: "bg-secondary text-foreground/70" },
};

export const HIVE_STATUS_OPTIONS = Object.entries(HIVE_STATUS).map(([value, item]) => ({
  value,
  label: item.label,
}));

export const APIARY_STATUS = {
  activo: { label: "Activo", className: "bg-[hsl(150_40%_93%)] text-[hsl(155_45%_26%)]" },
  en_revision: { label: "En revisión", className: "bg-[hsl(var(--honey-soft))] text-[hsl(32_65%_30%)]" },
  inactivo: { label: "Inactivo", className: "bg-secondary text-foreground/70" },
};

export const APIARY_STATUS_OPTIONS = Object.entries(APIARY_STATUS).map(([value, item]) => ({
  value,
  label: item.label,
}));

export const LAYING = {
  sin_postura: { label: "Sin postura", className: "bg-secondary text-foreground/70" },
  postura_inicial: { label: "Postura inicial", className: "bg-[hsl(var(--honey-soft))] text-[hsl(32_65%_30%)]" },
  postura_consolidada: { label: "Postura consolidada", className: "bg-[hsl(150_40%_93%)] text-[hsl(155_45%_26%)]" },
};

export const LAYING_OPTIONS = Object.entries(LAYING).map(([value, item]) => ({ value, label: item.label }));

export const TASK_TYPE = {
  revision: { label: "Revisión", className: "bg-[hsl(203_30%_93%)] text-[hsl(203_35%_32%)]" },
  inseminacion: { label: "Inseminación", className: "bg-[hsl(var(--honey-soft))] text-[hsl(32_65%_30%)]" },
  traslarve: { label: "Traslarve", className: "bg-[hsl(270_35%_94%)] text-[hsl(270_35%_38%)]" },
  alimentacion: { label: "Alimentación", className: "bg-[hsl(150_40%_93%)] text-[hsl(155_45%_26%)]" },
  otro: { label: "Otro", className: "bg-secondary text-foreground/70" },
};

export const TASK_TYPE_OPTIONS = Object.entries(TASK_TYPE).map(([value, item]) => ({ value, label: item.label }));

export const INSPECTION_TYPE = {
  rutina: { label: "Rutina", className: "bg-[hsl(203_30%_93%)] text-[hsl(203_35%_32%)]" },
  postura: { label: "Postura", className: "bg-[hsl(150_40%_93%)] text-[hsl(155_45%_26%)]" },
  sanidad: { label: "Sanidad", className: "bg-[hsl(4_70%_95%)] text-[hsl(4_65%_40%)]" },
  alimentacion: { label: "Alimentación", className: "bg-[hsl(var(--honey-soft))] text-[hsl(32_65%_30%)]" },
  otro: { label: "Otro", className: "bg-secondary text-foreground/70" },
};

export const INSPECTION_TYPE_OPTIONS = Object.entries(INSPECTION_TYPE).map(([value, item]) => ({
  value,
  label: item.label,
}));

export const COLONY = {
  fuerte: { label: "Fuerte", className: "bg-[hsl(150_40%_93%)] text-[hsl(155_45%_26%)]" },
  media: { label: "Media", className: "bg-[hsl(var(--honey-soft))] text-[hsl(32_65%_30%)]" },
  debil: { label: "Débil", className: "bg-[hsl(4_70%_95%)] text-[hsl(4_65%_40%)]" },
};

export const COLONY_OPTIONS = Object.entries(COLONY).map(([value, item]) => ({ value, label: item.label }));

export const TREATMENT_TYPE = {
  varroa: { label: "Varroa", className: "bg-[hsl(4_70%_95%)] text-[hsl(4_65%_40%)]" },
  nosema: { label: "Nosema", className: "bg-[hsl(270_35%_94%)] text-[hsl(270_35%_38%)]" },
  loque: { label: "Loque", className: "bg-[hsl(var(--honey-soft))] text-[hsl(32_65%_30%)]" },
  alimentacion: { label: "Alimentación", className: "bg-[hsl(150_40%_93%)] text-[hsl(155_45%_26%)]" },
  otro: { label: "Otro", className: "bg-secondary text-foreground/70" },
};

export const TREATMENT_TYPE_OPTIONS = Object.entries(TREATMENT_TYPE).map(([value, item]) => ({
  value,
  label: item.label,
}));

export const TREATMENT_STATUS = {
  programado: { label: "Programado", className: "bg-[hsl(var(--honey-soft))] text-[hsl(32_65%_30%)]" },
  aplicado: { label: "Aplicado", className: "bg-[hsl(203_30%_93%)] text-[hsl(203_35%_32%)]" },
  completado: { label: "Completado", className: "bg-[hsl(150_40%_93%)] text-[hsl(155_45%_26%)]" },
  suspendido: { label: "Suspendido", className: "bg-[hsl(4_70%_95%)] text-[hsl(4_65%_40%)]" },
};

export const TREATMENT_STATUS_OPTIONS = Object.entries(TREATMENT_STATUS).map(([value, item]) => ({
  value,
  label: item.label,
}));

export const BREEDING_BATCH_STATUS = {
  en_cria: { label: "En cría", className: "bg-[hsl(var(--honey-soft))] text-[hsl(32_65%_30%)]" },
  enjaulado: { label: "Enjaulado", className: "bg-[hsl(203_30%_93%)] text-[hsl(203_35%_32%)]" },
  nacidas: { label: "Nacidas", className: "bg-[hsl(150_40%_93%)] text-[hsl(155_45%_26%)]" },
  cerrado: { label: "Cerrado", className: "bg-secondary text-foreground/70" },
};

export const BREEDING_BATCH_STATUS_OPTIONS = Object.entries(BREEDING_BATCH_STATUS).map(([value, item]) => ({
  value,
  label: item.label,
}));

export const QUEEN_ORDER_STATUS = {
  pendiente: { label: "Pendiente", className: "bg-[hsl(var(--honey-soft))] text-[hsl(32_65%_30%)]" },
  reservado: { label: "Reservado", className: "bg-[hsl(203_30%_93%)] text-[hsl(203_35%_32%)]" },
  entregado: { label: "Entregado", className: "bg-[hsl(150_40%_93%)] text-[hsl(155_45%_26%)]" },
  cancelado: { label: "Cancelado", className: "bg-[hsl(4_70%_95%)] text-[hsl(4_65%_40%)]" },
};

export const QUEEN_ORDER_STATUS_OPTIONS = Object.entries(QUEEN_ORDER_STATUS).map(([value, item]) => ({
  value,
  label: item.label,
}));

export const TEAM_ROLE = {
  tecnico: { label: "Técnico de inseminación", className: "bg-[hsl(var(--honey-soft))] text-[hsl(32_65%_30%)]" },
  laboratorio: { label: "Laboratorio", className: "bg-[hsl(203_30%_93%)] text-[hsl(203_35%_32%)]" },
  campo: { label: "Campo", className: "bg-[hsl(150_40%_93%)] text-[hsl(155_45%_26%)]" },
  comercial: { label: "Comercial", className: "bg-[hsl(270_35%_94%)] text-[hsl(270_35%_38%)]" },
};

export const TEAM_ROLE_OPTIONS = Object.entries(TEAM_ROLE).map(([value, item]) => ({
  value,
  label: item.label,
}));

export const FINANCE_KIND = {
  ingreso: { label: "Ingreso", className: "bg-[hsl(150_40%_93%)] text-[hsl(155_45%_26%)]" },
  egreso: { label: "Egreso", className: "bg-[hsl(4_70%_95%)] text-[hsl(4_65%_40%)]" },
};

export const FINANCE_CATEGORY = {
  reinas: { label: "Venta de reinas" },
  miel: { label: "Miel" },
  material_vivo: { label: "Material vivo" },
  insumos: { label: "Insumos" },
  alimentacion: { label: "Alimentación" },
  equipo: { label: "Equipo" },
  mano_obra: { label: "Mano de obra" },
  otro: { label: "Otro" },
};

export const FINANCE_KIND_OPTIONS = Object.entries(FINANCE_KIND).map(([value, item]) => ({
  value,
  label: item.label,
}));

export const FINANCE_CATEGORY_OPTIONS = Object.entries(FINANCE_CATEGORY).map(([value, item]) => ({
  value,
  label: item.label,
}));

export const INVENTORY_CATEGORY = {
  equipo: { label: "Equipo" },
  insumo: { label: "Insumo" },
};

export const INVENTORY_CATEGORY_OPTIONS = Object.entries(INVENTORY_CATEGORY).map(([value, item]) => ({
  value,
  label: item.label,
}));

export function fmtDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("es-PE", { day: "2-digit", month: "short", year: "numeric", timeZone: "UTC" });
}

export function fmtShortDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString("es-PE", { day: "2-digit", month: "short", timeZone: "UTC" });
}

export const REJECTION_REASON = {
  reina_no_acepto: { label: "La reina no fue aceptada" },
  semen_insuficiente: { label: "Semen insuficiente" },
  dano_aparato: { label: "Daño en el aparato reproductor" },
  temperatura_fuera_rango: { label: "Temperatura fuera de rango" },
  co2_excesivo: { label: "Narcosis con CO₂ excesiva" },
  dosis_perdida: { label: "Dosis perdida en la maniobra" },
  contaminacion: { label: "Contaminación del semen" },
  otro: { label: "Otro motivo" },
};

export const REJECTION_REASON_OPTIONS = Object.entries(REJECTION_REASON).map(([value, item]) => ({
  value,
  label: item.label,
}));

export const BROOD_PATTERN = {
  compacta: { label: "Compacta", className: "bg-[hsl(150_40%_93%)] text-[hsl(155_45%_26%)]" },
  irregular: { label: "Irregular", className: "bg-[hsl(var(--honey-soft))] text-[hsl(32_65%_30%)]" },
  sin_cria: { label: "Sin cría", className: "bg-secondary text-foreground/70" },
};

export const BROOD_PATTERN_OPTIONS = Object.entries(BROOD_PATTERN).map(([value, item]) => ({
  value,
  label: item.label,
}));

export const LAB_SESSION_STATUS = {
  planificada: { label: "Planificada", className: "bg-[hsl(var(--honey-soft))] text-[hsl(32_65%_30%)]" },
  en_curso: { label: "En curso", className: "bg-[hsl(203_30%_93%)] text-[hsl(203_35%_32%)]" },
  cerrada: { label: "Cerrada", className: "bg-[hsl(150_40%_93%)] text-[hsl(155_45%_26%)]" },
};

export const LAB_SESSION_STATUS_OPTIONS = Object.entries(LAB_SESSION_STATUS).map(([value, item]) => ({
  value,
  label: item.label,
}));

export const QUEEN_CHANGE_REASON = {
  fallo_postura: { label: "Fallo de postura" },
  supersedura: { label: "Supersedura natural" },
  muerte: { label: "Muerte o pérdida" },
  enjambre: { label: "Enjambrazón" },
  agresividad: { label: "Agresividad" },
  reemplazo_programado: { label: "Reemplazo programado" },
  otro: { label: "Otro motivo" },
};

export const QUEEN_CHANGE_REASON_OPTIONS = Object.entries(QUEEN_CHANGE_REASON).map(([value, item]) => ({
  value,
  label: item.label,
}));

export const VARROA_METHOD = {
  alcohol: { label: "Lavado con alcohol" },
  azucar_glas: { label: "Azúcar glas" },
  otro: { label: "Otro método" },
};

export const VARROA_METHOD_OPTIONS = Object.entries(VARROA_METHOD).map(([value, item]) => ({
  value,
  label: item.label,
}));

export const FEEDING_TYPE = {
  jarabe: { label: "Jarabe de azúcar", className: "bg-[hsl(var(--honey-soft))] text-[hsl(32_65%_30%)]" },
  torta_proteica: { label: "Torta proteica", className: "bg-[hsl(150_40%_93%)] text-[hsl(155_45%_26%)]" },
  otro: { label: "Otro estímulo", className: "bg-secondary text-foreground/70" },
};

export const FEEDING_TYPE_OPTIONS = Object.entries(FEEDING_TYPE).map(([value, item]) => ({
  value,
  label: item.label,
}));

// Unidad habitual de cada alimento.
export const FEEDING_UNIT = { jarabe: "L", torta_proteica: "kg", otro: "u" };