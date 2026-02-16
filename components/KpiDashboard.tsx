
import React, { useState, useEffect, useMemo } from 'react';
import { User, KPIReport, Incident } from '../types';
import { incidentService } from '../services/incidentService';

interface Props {
  user: User;
}

const KpiDashboard: React.FC<Props> = ({ user }) => {
  const [report, setReport] = useState<KPIReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [firstActivityYear, setFirstActivityYear] = useState<number>(2024);
  
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1;

  const [filter, setFilter] = useState({
    month: currentMonth,
    year: currentYear
  });

  const months = [
    "Gener", "Febrer", "Març", "Abril", "Maig", "Juny",
    "Juliol", "Agost", "Setembre", "Octubre", "Novembre", "Desembre"
  ];

  useEffect(() => {
    const fetchRange = async () => {
      try {
        const incidents = await incidentService.list(user);
        if (incidents.length > 0) {
          const years = incidents.map(i => new Date(i.creado_en).getFullYear());
          const minYear = Math.min(...years);
          setFirstActivityYear(minYear);
        }
      } catch (err) {
        console.error("Error calculant rang de dates:", err);
      }
    };
    fetchRange();
  }, [user]);

  useEffect(() => {
    load();
  }, [filter]);

  const load = async () => {
    setLoading(true);
    try {
      const data = await incidentService.getKpiReport(filter.month, filter.year, user);
      setReport(data);
    } catch (err) {
      console.error("Error carregant KPIs:", err);
    }
    setLoading(false);
  };

  const availableYears = useMemo(() => {
    const years = [];
    for (let y = firstActivityYear; y <= currentYear; y++) {
      years.push(y);
    }
    return years.reverse();
  }, [firstActivityYear, currentYear]);

  const availableMonths = useMemo(() => {
    if (filter.year === currentYear) {
      return months.slice(0, currentMonth).map((m, i) => ({ name: m, value: i + 1 }));
    }
    return months.map((m, i) => ({ name: m, value: i + 1 }));
  }, [filter.year, currentYear, currentMonth]);

  // Formateadores seguros para evitar errores .toFixed()
  const formatHours = (h: number | undefined | null) => {
    const val = typeof h === 'number' ? h : 0;
    return val.toFixed(1) + 'h';
  };
  
  const formatPct = (p: number | undefined | null) => {
    const val = typeof p === 'number' ? p : 0;
    return val.toFixed(1) + '%';
  };

  if (loading && !report) return (
    <div className="flex flex-col items-center justify-center p-20 space-y-4">
      <div className="animate-spin rounded-full h-12 w-12 border-b-4 border-[#00A4A6]"></div>
      <p className="text-xs font-black uppercase tracking-widest text-slate-400">Analitzant dades històriques...</p>
    </div>
  );

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div>
          <h2 className="text-4xl font-black text-slate-900 tracking-tighter">KPI Incidències</h2>
          <p className="text-[#00A4A6] text-xs font-bold uppercase tracking-[0.2em] mt-1">Analytics i Rendiment Logístic</p>
        </div>
        
        <div className="flex items-center gap-0 bg-white p-1.5 rounded-2xl border border-slate-200 shadow-sm overflow-hidden min-w-[280px]">
          <div className="flex-1 relative border-r border-slate-100">
            <select 
              className="w-full bg-transparent text-[11px] font-black uppercase tracking-widest pl-4 pr-8 py-3 outline-none cursor-pointer appearance-none hover:bg-slate-50 transition-colors"
              value={filter.month}
              onChange={e => setFilter({...filter, month: parseInt(e.target.value)})}
            >
              {availableMonths.map((m) => (
                <option key={m.value} value={m.value}>{m.name}</option>
              ))}
            </select>
            <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M19 9l-7 7-7-7" /></svg>
            </div>
          </div>
          <div className="flex-1 relative">
            <select 
              className="w-full bg-transparent text-[11px] font-black uppercase tracking-widest pl-4 pr-8 py-3 outline-none cursor-pointer appearance-none hover:bg-slate-50 transition-colors"
              value={filter.year}
              onChange={e => {
                const newYear = parseInt(e.target.value);
                let newMonth = filter.month;
                if (newYear === currentYear && filter.month > currentMonth) {
                  newMonth = currentMonth;
                }
                setFilter({ year: newYear, month: newMonth });
              }}
            >
              {availableYears.map(y => <option key={y} value={y}>{y}</option>)}
            </select>
            <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M19 9l-7 7-7-7" /></svg>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <KpiCard 
          label="Creades" 
          value={report?.summary?.created ?? 0} 
          icon={<path d="M12 4v16m8-8H4" />}
        />
        <KpiCard 
          label="Resoltes" 
          value={report?.summary?.finished ?? 0} 
          icon={<path d="M5 13l4 4L19 7" />}
          color="emerald"
        />
        <KpiCard 
          label="MTTR Mitjà" 
          value={formatHours(report?.summary?.mttr ?? 0)} 
          sub="Temps resolució"
          icon={<path d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />}
          color="teal"
        />
        <KpiCard 
          label="Bult Perdut" 
          value={formatPct(report?.summary?.lostPercent ?? 0)} 
          sub="Taxa d'error"
          icon={<path d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />}
          color="red"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm">
          <h3 className="text-xs font-black uppercase tracking-widest text-slate-400 mb-8">Activitat Diària ({months[filter.month-1]})</h3>
          <div className="h-64 flex items-end gap-1">
            {report?.trends?.map(t => (
              <div key={t.day} className="flex-1 group relative flex flex-col items-center gap-1">
                <div 
                  className="w-full bg-[#00A4A6]/20 rounded-t-sm transition-all group-hover:bg-[#00A4A6]" 
                  style={{height: `${Math.min((t.created || 0) * 15, 100)}%`}}
                ></div>
                <div 
                  className="w-full bg-emerald-500/40 rounded-t-sm transition-all group-hover:bg-emerald-500" 
                  style={{height: `${Math.min((t.finished || 0) * 15, 100)}%`}}
                ></div>
                <span className="text-[8px] text-slate-300 font-bold mt-2 opacity-0 group-hover:opacity-100">{t.day}</span>
              </div>
            )) || <div className="w-full text-center text-slate-300 text-xs italic">Sense dades de tendència</div>}
          </div>
          <div className="flex justify-center gap-6 mt-8">
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 bg-[#00A4A6] rounded-full"></div>
              <span className="text-[10px] font-black uppercase text-slate-400">Creades</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 bg-emerald-500/40 rounded-full"></div>
              <span className="text-[10px] font-black uppercase text-slate-400">Finalitzades</span>
            </div>
          </div>
        </div>

        <div className="bg-slate-900 p-8 rounded-[2.5rem] text-white shadow-xl shadow-slate-200">
          <h3 className="text-xs font-black uppercase tracking-widest text-[#00A4A6] mb-8">Estat de la Xarxa</h3>
          <div className="space-y-6">
            {Object.entries(report?.statusDistribution || {}).map(([status, count]) => (
              <div key={status} className="space-y-2">
                <div className="flex justify-between text-[10px] font-black uppercase tracking-wider">
                  <span>{status.replace('_', ' ')}</span>
                  <span>{count}</span>
                </div>
                <div className="h-1.5 bg-white/10 rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-[#00A4A6] rounded-full" 
                    style={{width: `${(Number(count) / (Math.max(report?.summary?.created || 0, report?.summary?.active || 1))) * 100}%`}}
                  ></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="bg-white rounded-[2.5rem] border border-slate-100 overflow-hidden shadow-sm">
        <div className="p-8 border-b border-slate-50">
          <h3 className="text-xs font-black uppercase tracking-widest text-slate-400">Rànquing de Gestió per Agent</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="bg-slate-50/50 text-slate-400 text-[9px] font-black uppercase tracking-widest">
              <tr>
                <th className="px-8 py-5">Agent Logístic</th>
                <th className="px-6 py-5">Actives</th>
                <th className="px-6 py-5">Resoltes</th>
                <th className="px-6 py-5">MTTR</th>
                <th className="px-6 py-5">% &lt;48h</th>
                <th className="px-6 py-5">Urgents</th>
                <th className="px-6 py-5 text-right">Pèrdues</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {!report?.agentRanking || report.agentRanking.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-8 py-10 text-center text-slate-300 font-bold italic text-sm">Sense activitat aquest període</td>
                </tr>
              ) : report.agentRanking.sort((a,b) => b.active - a.active).map(agent => (
                <tr key={agent.email} className="hover:bg-slate-50/50 transition-colors">
                  <td className="px-8 py-5">
                    <p className="font-black text-slate-900 text-sm">{agent.name}</p>
                    <p className="text-[10px] text-slate-400 font-medium">{agent.email}</p>
                  </td>
                  <td className="px-6 py-5 font-black text-slate-700">{agent.active ?? 0}</td>
                  <td className="px-6 py-5 font-bold text-slate-500">{agent.finished ?? 0}</td>
                  <td className="px-6 py-5 font-bold text-slate-500">{formatHours(agent.mttr)}</td>
                  <td className="px-6 py-5">
                    <span className={`px-2 py-1 rounded-lg text-[10px] font-black border ${(agent.under48h ?? 0) > 80 ? 'bg-emerald-50 text-emerald-600 border-emerald-100' : 'bg-amber-50 text-amber-600 border-amber-100'}`}>
                      {formatPct(agent.under48h)}
                    </span>
                  </td>
                  <td className="px-6 py-5 text-red-500 font-black">{agent.urgents ?? 0}</td>
                  <td className="px-8 py-5 text-right font-black text-slate-400">{agent.lost ?? 0}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

const KpiCard: React.FC<{label: string, value: any, delta?: number, sub?: string, icon: any, color?: string}> = ({ label, value, delta, sub, icon, color = "teal" }) => {
  return (
    <div className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm hover:shadow-md transition-all group">
      <div className={`w-12 h-12 flex items-center justify-center rounded-2xl mb-6 transition-colors ${color === 'red' ? 'bg-red-50 text-red-500' : color === 'emerald' ? 'bg-emerald-50 text-emerald-500' : 'bg-[#00A4A6]/10 text-[#00A4A6]'}`}>
        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
          {icon}
        </svg>
      </div>
      <p className="text-3xl font-black text-slate-900 tracking-tighter mb-1">{value}</p>
      <div className="flex items-center gap-2">
        <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">{label}</span>
      </div>
      {sub && <p className="text-[9px] text-slate-300 font-bold uppercase tracking-wider mt-2">{sub}</p>}
    </div>
  );
};

export default KpiDashboard;
