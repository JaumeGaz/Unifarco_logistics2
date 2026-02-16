
import React, { useState, useEffect } from 'react';
import { User, UserReference } from '../types';
import { incidentService } from '../services/incidentService';

interface Props {
  user: User;
  onCancel: () => void;
  onCreated: () => void;
}

const CreateIncident: React.FC<Props> = ({ user, onCancel, onCreated }) => {
  const [loading, setLoading] = useState(false);
  const [allUsers, setAllUsers] = useState<UserReference[]>([]);
  const [formData, setFormData] = useState({
    numero_pedido: '',
    numero_seguimiento: '',
    ces_digits: '',
    descripcion: '',
    asignado_email: user.email,
    asignado_nombre: user.displayName
  });

  useEffect(() => {
    // Obtenemos todos los usuarios del sistema (Agentes y Responsables)
    incidentService.getUsers().then(users => {
      // Nos aseguramos de que el usuario actual esté en la lista para permitir auto-asignación
      const currentUserInList = users.find(u => u.email.toLowerCase() === user.email.toLowerCase());
      if (!currentUserInList) {
        setAllUsers([{ email: user.email, nombre_completo: user.displayName, rol: user.role }, ...users]);
      } else {
        setAllUsers(users);
      }
    }).catch(err => {
      console.error("Error al cargar lista de personal:", err);
      // Fallback: al menos permitir asignarse a uno mismo
      setAllUsers([{ email: user.email, nombre_completo: user.displayName, rol: user.role }]);
    });
  }, [user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (formData.ces_digits.length !== 4) {
      return alert("El código CES debe tener exactamente 4 dígitos numéricos.");
    }
    
    if (!formData.asignado_email) {
      return alert("Por favor, selecciona un responsable para la gestión de esta incidencia.");
    }

    setLoading(true);
    try {
      await incidentService.create(formData, user);
      onCreated();
    } catch (err: any) {
      alert(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto bg-white p-10 rounded-3xl shadow-xl border border-slate-100">
      <div className="mb-8 border-b border-slate-50 pb-6">
        <h2 className="text-2xl font-black text-slate-900 tracking-tighter">Reportar Incidencia</h2>
        <p className="text-slate-400 text-xs font-bold uppercase tracking-widest mt-2">Logística y Transporte Unifarco</p>
      </div>
      
      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Referencia Pedido</label>
            <input 
              required className="w-full px-5 py-3 rounded-2xl bg-slate-50 border-none focus:ring-2 focus:ring-[#00A4A6] outline-none text-sm font-medium"
              placeholder="F-998877"
              value={formData.numero_pedido}
              onChange={e => setFormData({...formData, numero_pedido: e.target.value.toUpperCase()})}
            />
          </div>
          <div>
            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Nº Seguimiento / Bulto</label>
            <input 
              required className="w-full px-5 py-3 rounded-2xl bg-slate-50 border-none focus:ring-2 focus:ring-[#00A4A6] outline-none text-sm font-medium"
              placeholder="123-ABC-99"
              value={formData.numero_seguimiento}
              onChange={e => setFormData({...formData, numero_seguimiento: e.target.value})}
            />
          </div>
        </div>

        <div>
          <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Código CES (Lote)</label>
          <div className="relative">
            <span className="absolute left-5 top-1/2 -translate-y-1/2 text-slate-400 font-black text-sm select-none tracking-widest">CES-</span>
            <input 
              required 
              maxLength={4} 
              pattern="[0-9]{4}"
              placeholder="0000"
              className={`w-full pl-16 pr-5 py-3 rounded-2xl bg-slate-50 border-2 focus:ring-2 focus:ring-[#00A4A6] outline-none text-sm font-black tracking-[0.3em] transition-all ${
                formData.ces_digits.length === 4 
                  ? 'border-emerald-100 text-[#00A4A6]' 
                  : 'border-transparent focus:border-[#00A4A6]/30 text-slate-700'
              }`}
              value={formData.ces_digits}
              onChange={e => setFormData({...formData, ces_digits: e.target.value.replace(/\D/g,'')})}
            />
          </div>
        </div>

        <div>
          <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Personal Asignado (Gestión)</label>
          <select 
            required className="w-full px-5 py-3 rounded-2xl bg-slate-50 border-none focus:ring-2 focus:ring-[#00A4A6] outline-none text-sm font-bold text-slate-700 appearance-none cursor-pointer"
            value={formData.asignado_email}
            onChange={e => {
              const selectedUser = allUsers.find(a => a.email === e.target.value);
              if(selectedUser) setFormData({...formData, asignado_email: selectedUser.email, asignado_nombre: selectedUser.nombre_completo});
            }}
          >
            {allUsers.map(a => (
              <option key={a.email} value={a.email}>
                {a.nombre_completo} {a.rol ? `[${a.rol}]` : ''} {a.email === user.email ? '(YO)' : ''}
              </option>
            ))}
          </select>
          <p className="mt-2 text-[9px] text-slate-400 font-bold uppercase tracking-wider">Puedes asignar la incidencia a cualquier miembro del equipo logístico.</p>
        </div>

        <div>
          <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Informe Detallado</label>
          <textarea 
            required rows={4} className="w-full px-5 py-3 rounded-2xl bg-slate-50 border-none focus:ring-2 focus:ring-[#00A4A6] outline-none text-sm font-medium"
            placeholder="Describe la incidencia en el transporte o estado del bulto..."
            value={formData.descripcion}
            onChange={e => setFormData({...formData, descripcion: e.target.value})}
          />
        </div>

        <div className="flex gap-4 pt-6">
          <button type="button" onClick={onCancel} className="flex-1 py-4 font-bold text-slate-400 hover:text-slate-600 transition-colors">
            Descartar
          </button>
          <button 
            type="submit" 
            disabled={loading} 
            className="flex-1 py-4 bg-slate-900 text-white font-black rounded-2xl hover:bg-slate-800 disabled:opacity-50 transition-all shadow-xl shadow-slate-200"
          >
            {loading ? 'Procesando...' : 'Registrar'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default CreateIncident;
