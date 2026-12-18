// Módulos que entran en el respaldo completo del sistema.
// `unique` indica los campos que identifican un registro para no duplicarlo al cargar un respaldo.
export const BACKUP_ENTITIES = [
  { key: "BreedingLine", label: "Líneas", unique: ["code"] },
  { key: "MotherQueen", label: "Reinas madres", unique: ["code"] },
  { key: "Queen", label: "Reinas", unique: ["code"] },
  { key: "Drone", label: "Zánganos", unique: ["code"] },
  { key: "Insemination", label: "Inseminaciones", unique: ["date", "queenCode"] },
  { key: "FollowUp", label: "Revisiones de reina", unique: ["queenCode", "date"] },
  { key: "MatingNuc", label: "Núcleos", unique: ["number"] },
  { key: "Hive", label: "Colmenas", unique: ["code"] },
  { key: "HiveInspection", label: "Revisiones de campo", unique: ["hiveCode", "date"] },
  { key: "Harvest", label: "Cosechas", unique: ["hiveCode", "date"] },
  { key: "Treatment", label: "Tratamientos", unique: ["code"] },
  { key: "Apiary", label: "Apiarios", unique: ["code"] },
  { key: "Place", label: "Lugares", unique: ["code"] },
  { key: "BreedingBatch", label: "Lotes de cría", unique: ["code"] },
  { key: "SemenCollection", label: "Banco de semen", unique: ["code"] },
  { key: "Task", label: "Tareas", unique: ["title", "dueDate"] },
  { key: "QueenOrder", label: "Pedidos", unique: ["code"] },
  { key: "GeneticHealthSnapshot", label: "Salud genética", unique: ["month", "line"] },
  { key: "LocalUser", label: "Usuarios locales", unique: ["first_name", "last_name"] },
  { key: "AppSettings", label: "Ajustes", unique: [] },
];