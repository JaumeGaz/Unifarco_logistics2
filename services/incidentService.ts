
import { Incident, User, IncidentStatus, UserReference, AuditEntry, KPIReport } from '../types';
import { postRequest } from './config';

export const incidentService = {
  async getKpiReport(month: number, year: number, user: User): Promise<KPIReport> {
    const res = await postRequest({ 
      action: 'get_kpi_report', 
      month, 
      year, 
      user: { role: user.role, email: user.email } 
    });
    return res.data;
  },

  async list(user: User): Promise<Incident[]> {
    try {
      const res = await postRequest({ action: 'list_incidents', user });
      return res.incidents || [];
    } catch (err) {
      console.error("Error en llistat d'incidències:", err);
      throw err;
    }
  },

  async getUsers(): Promise<UserReference[]> {
    try {
      const res = await postRequest({ action: 'get_users_list' });
      return res.users || [];
    } catch (err) {
      console.error("Error al obtenir llista d'usuaris:", err);
      return [];
    }
  },

  async getLogs(id: string): Promise<AuditEntry[]> {
    try {
      const res = await postRequest({ action: 'get_incident_logs', id });
      return res.logs || [];
    } catch (err) {
      console.error(`Error al obtenir logs per a ${id}:`, err);
      return [];
    }
  },

  async create(data: any, user: User): Promise<string> {
    const res = await postRequest({ 
      action: 'create_incident', 
      ...data, 
      user: { email: user.email, nombre_completo: user.displayName } 
    }, 0);
    return res.id;
  },

  async markAsSent(id: string, user: User): Promise<void> {
    await postRequest({ 
      action: 'mark_mail_sent', 
      id, 
      user: { email: user.email, nombre_completo: user.displayName } 
    });
  },

  async finalize(id: string, motivo: string, nota: string, user: User): Promise<void> {
    await postRequest({ 
      action: 'finalize_incident', 
      id, 
      motivo, 
      nota, 
      user: { email: user.email, nombre_completo: user.displayName } 
    });
  },

  async updateComment(id: string, comentario: string, user: User): Promise<void> {
    await postRequest({
      action: 'update_incident_comment',
      id,
      comentario,
      user: { email: user.email, nombre_completo: user.displayName }
    });
  }
};
