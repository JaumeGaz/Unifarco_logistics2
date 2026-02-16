
export type Role = 'RESPONSABLE' | 'AGENTE';

export interface User {
  uid: string;
  email: string;
  displayName: string;
  role: Role;
}

export type IncidentStatus = 'PENDIENTE' | 'GESTIONADO' | 'REVISAR_URGENTE' | 'FINALIZADO' | 'FINALIZADO_PERDIDA';

export interface ReasonOption {
  id: string;
  label: string;
}

export interface Comment {
  id: string;
  text: string;
  userId: string;
  userName: string;
  timestamp: number;
  isInternal: boolean;
}

export interface KPISummary {
  created: number;
  createdDelta: number;
  finished: number;
  finishedDelta: number;
  active: number;
  lostPercent: number;
  mttr: number;
  firstResponse: number;
  percentUnder48h: number;
}

export interface KPIAgent {
  name: string;
  email: string;
  active: number;
  created: number;
  finished: number;
  mttr: number;
  under48h: number;
  urgents: number;
  lost: number;
}

export interface KPITrend {
  day: number;
  created: number;
  finished: number;
}

export interface KPIReport {
  summary: KPISummary;
  trends: KPITrend[];
  agentRanking: KPIAgent[];
  statusDistribution: Record<string, number>;
}

export interface Incident {
  incidencia_id: string;
  numero_pedido: string;
  numero_seguimiento: string;
  ces: string;
  descripcion: string;
  estado: IncidentStatus;
  creado_en: number | string;
  creado_por_email: string;
  creado_por_nombre: string;
  asignado_a_email: string;
  asignado_a_nombre: string;
  ultima_actualizacion: number | string;
  finalizado_motivo?: string;
  nota_final?: string;
  comentario?: string; // Columna O
  userId: string;
  reason: string;
  comments: Comment[];
  auditLog: AuditEntry[];
}

export interface AuditEntry {
  log_id: string;
  incidencia_id: string;
  evento: string;
  de_estado: string | null;
  a_estado: string | null;
  usuario_email: string;
  usuario_nombre: string;
  timestamp: number | string;
  detalle: string;
  comentario?: string;
}

export interface UserReference {
  email: string;
  nombre_completo: string;
  rol?: string;
}
