'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Search, Filter, ArrowUpDown, Download, Trash2, Calendar, User, Cpu } from 'lucide-react';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';

interface HistoryRecord {
  id: number;
  timestamp: string;
  pcb_code: string;
  status: 'OK' | 'NG';
  defect_type: string;
  operator_name: string;
  details: string;
}

export default function HistoryView() {
  const [data, setData] = useState<HistoryRecord[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<'ALL' | 'OK' | 'NG'>('ALL');
  const [sortConfig, setSortConfig] = useState<{ key: keyof HistoryRecord, direction: 'asc' | 'desc' }>({ key: 'timestamp', direction: 'desc' });

  const [expandedId, setExpandedId] = useState<number | null>(null);

  const fetchHistory = async () => {
    try {
      const response = await fetch('/api/inspection');
      if (response.ok) {
        const historyData = await response.json();
        setData(Array.isArray(historyData) ? historyData : []);
      }
    } catch (error) {
      console.error('Failed to fetch history:', error);
    }
  };

  const [selectedHistoryIds, setSelectedHistoryIds] = useState<Set<number>>(new Set());

  const toggleSelect = (id: number) => {
    const next = new Set(selectedHistoryIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelectedHistoryIds(next);
  };

  const deleteRecord = async (id: number) => {
    if (!confirm('Hapus log inspeksi ini?')) return;
    try {
      const response = await fetch(`/api/inspection/delete?id=${id}`, { method: 'DELETE' });
      if (response.ok) {
        setData(prev => prev.filter(r => r.id !== id));
        const nextSelected = new Set(selectedHistoryIds);
        nextSelected.delete(id);
        setSelectedHistoryIds(nextSelected);
      }
    } catch (error) {
      console.error('Failed to delete record:', error);
    }
  };

  const batchDelete = async () => {
    if (!confirm(`Hapus ${selectedHistoryIds.size} log terpilih?`)) return;
    const ids = Array.from(selectedHistoryIds);
    for (const id of ids) {
      try {
        await fetch(`/api/inspection/delete?id=${id}`, { method: 'DELETE' });
      } catch (e) {
        console.error('Failed to delete id:', id);
      }
    }
    setData(prev => prev.filter(r => !selectedHistoryIds.has(r.id)));
    setSelectedHistoryIds(new Set());
  };

  const resetAll = async () => {
    if (!confirm('PERINGATAN: Hapus SEMUA riwayat inspeksi? Tindakan ini tidak dapat dibatalkan.')) return;
    try {
      const response = await fetch('/api/inspection', { method: 'DELETE' });
      if (response.ok) {
        setData([]);
        setSelectedHistoryIds(new Set());
      }
    } catch (error) {
      console.error('Failed to reset history:', error);
    }
  };

  const downloadCsv = () => {
    window.location.href = '/api/export';
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  const handleSort = (key: keyof HistoryRecord) => {
    setSortConfig(prev => ({
      key,
      direction: prev.key === key && prev.direction === 'asc' ? 'desc' : 'asc'
    }));
  };

  const filteredData = data
    .filter(item => {
      const pcbCode = item.pcb_code || '';
      const operatorName = item.operator_name || '';
      const matchesSearch = pcbCode.toLowerCase().includes(searchTerm.toLowerCase()) || 
                           operatorName.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesStatus = filterStatus === 'ALL' || item.status === filterStatus;
      return matchesSearch && matchesStatus;
    })
    .sort((a, b) => {
      const aVal = a[sortConfig.key];
      const bVal = b[sortConfig.key];
      if (aVal < bVal) return sortConfig.direction === 'asc' ? -1 : 1;
      if (aVal > bVal) return sortConfig.direction === 'asc' ? 1 : -1;
      return 0;
    });

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-indigo-500/10 flex items-center justify-center border border-indigo-500/20">
            <Search className="h-5 w-5 text-indigo-500" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-white tracking-tight">Log Riwayat Inspeksi</h2>
            <p className="text-xs text-slate-500 font-mono italic">Total: {data.length} records</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          {selectedHistoryIds.size > 0 && (
            <motion.button
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              onClick={batchDelete}
              className="bg-rose-600 hover:bg-rose-500 text-white px-4 py-2.5 rounded-lg flex items-center gap-2 text-sm font-bold border border-rose-400/30 transition-all font-sans"
            >
              <Trash2 className="h-4 w-4" />
              Hapus Group ({selectedHistoryIds.size})
            </motion.button>
          )}
          <button 
            onClick={downloadCsv}
            className="bg-[#1e293b] hover:bg-indigo-600 text-white px-4 py-2.5 rounded-lg flex items-center gap-2 text-sm font-mono border border-slate-700 transition-all"
          >
            <Download className="h-4 w-4" />
            Export CSV
          </button>
          
          <button 
            onClick={resetAll}
            className="bg-rose-950/30 hover:bg-rose-600 text-rose-500 hover:text-white px-4 py-2.5 rounded-lg flex items-center gap-2 text-sm font-mono border border-rose-500/20 transition-all font-bold"
            title="Hapus Semua Riwayat"
          >
            <Trash2 className="h-4 w-4" />
            Reset All Log
          </button>
        </div>
      </div>

      <div className="flex gap-4 p-4 bg-slate-900/50 rounded-xl border border-slate-800">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-500" />
          <input 
            type="text" 
            placeholder="Cari kode PCB atau operator..."
            className="w-full bg-slate-900 border border-slate-800 rounded-lg py-2 pl-10 pr-4 text-sm text-white focus:outline-none focus:border-indigo-500 transition-all font-mono"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="flex bg-black/40 p-1 rounded-lg border border-slate-800 shrink-0">
          {(['ALL', 'OK', 'NG'] as const).map((s) => (
            <button
              key={s}
              onClick={() => setFilterStatus(s)}
              className={cn(
                "px-4 py-1.5 rounded-md text-[10px] font-black tracking-widest transition-all",
                filterStatus === s ? "bg-indigo-600 text-white shadow-lg" : "text-slate-500 hover:text-slate-300"
              )}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      <div className="glass-card rounded-2xl overflow-hidden border border-slate-800 bg-[#161920]">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-800/50 text-[10px] uppercase tracking-[0.2em] font-black text-slate-500 border-b border-slate-800">
                <th className="p-4 w-12 text-center">
                   <div className="flex items-center justify-center">
                    <div 
                      onClick={() => {
                        if (selectedHistoryIds.size === filteredData.length && filteredData.length > 0) {
                          setSelectedHistoryIds(new Set());
                        } else {
                          setSelectedHistoryIds(new Set(filteredData.map(r => r.id)));
                        }
                      }}
                      className={cn(
                        "h-4 w-4 rounded border flex items-center justify-center cursor-pointer transition-colors",
                        selectedHistoryIds.size === filteredData.length && filteredData.length > 0
                          ? "bg-indigo-500 border-indigo-500"
                          : "border-slate-700 hover:border-slate-500"
                      )}
                    >
                      {selectedHistoryIds.size === filteredData.length && filteredData.length > 0 && (
                        <div className="h-2 w-2 bg-white rounded-sm" />
                      )}
                    </div>
                   </div>
                </th>
                <th className="p-4 cursor-pointer hover:text-white transition-colors" onClick={() => handleSort('timestamp')}>
                  <div className="flex items-center gap-2">Waktu <ArrowUpDown className="h-3 w-3" /></div>
                </th>
                <th className="p-4 cursor-pointer hover:text-white transition-colors" onClick={() => handleSort('pcb_code')}>
                  <div className="flex items-center gap-2">Kode PCB <ArrowUpDown className="h-3 w-3" /></div>
                </th>
                <th className="p-4 cursor-pointer hover:text-white transition-colors" onClick={() => handleSort('status')}>
                  <div className="flex items-center gap-2">Status <ArrowUpDown className="h-3 w-3" /></div>
                </th>
                <th className="p-4">Jenis Cacat</th>
                <th className="p-4">Operator</th>
                <th className="p-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 font-mono text-sm">
              {filteredData.map((row) => (
                <React.Fragment key={row.id}>
                  <tr 
                    className={cn(
                      "hover:bg-white/5 transition-colors group cursor-pointer",
                      expandedId === row.id && "bg-white/5"
                    )}
                    onClick={(e) => {
                      if ((e.target as HTMLElement).closest('button')) return;
                      setExpandedId(expandedId === row.id ? null : row.id);
                    }}
                  >
                    <td className="p-4 w-12 text-center" onClick={(e) => e.stopPropagation()}>
                       <div className="flex items-center justify-center">
                        <div 
                          onClick={() => toggleSelect(row.id)}
                          className={cn(
                            "h-4 w-4 rounded border flex items-center justify-center cursor-pointer transition-colors",
                            selectedHistoryIds.has(row.id)
                              ? "bg-indigo-500 border-indigo-500"
                              : "border-slate-700 hover:border-slate-500"
                          )}
                        >
                          {selectedHistoryIds.has(row.id) && (
                            <div className="h-2 w-2 bg-white rounded-sm" />
                          )}
                        </div>
                       </div>
                    </td>
                    <td className="p-4 text-slate-400">
                      <div className="flex items-center gap-2 text-[10px]">
                        <Calendar className="h-3 w-3 opacity-30" />
                        {(() => {
                          const date = new Date(row.timestamp);
                          return isNaN(date.getTime()) ? 'Invalid Date' : format(date, 'dd/MM/yy HH:mm');
                        })()}
                      </div>
                    </td>
                    <td className="p-4 font-bold text-white">
                      <div className="flex items-center gap-2">
                        <Cpu className="h-3 w-3 text-indigo-500 opacity-50" />
                        {row.pcb_code}
                      </div>
                    </td>
                    <td className="p-4">
                      <span className={cn(
                        "px-2 py-0.5 rounded-md text-[10px] font-black uppercase inline-flex items-center gap-1.5",
                        row.status === 'OK' ? "bg-emerald-500/20 text-emerald-500" : "bg-rose-500/20 text-rose-500"
                      )}>
                        <div className={cn("h-1 w-1 rounded-full", row.status === 'OK' ? "bg-emerald-500" : "bg-rose-500")} />
                        {row.status}
                      </span>
                    </td>
                    <td className="p-4 text-slate-400 text-xs">{row.defect_type}</td>
                    <td className="p-4 text-slate-400">
                      <div className="flex items-center gap-2 text-xs">
                         <User className="h-3 w-3 opacity-30" />
                         {row.operator_name}
                      </div>
                    </td>
                    <td className="p-4 text-right">
                      <button 
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteRecord(row.id);
                        }}
                        className="text-slate-500 hover:text-rose-600 transition-all p-2 hover:bg-rose-500/10 rounded-lg group relative z-50 inline-flex items-center justify-center"
                        title="Hapus Log"
                        type="button"
                      >
                        <Trash2 className="h-4 w-4 group-active:scale-90 transition-transform" />
                      </button>
                    </td>
                  </tr>
                  <AnimatePresence>
                    {expandedId === row.id && (
                      <motion.tr
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="bg-indigo-500/5"
                      >
                        <td colSpan={7} className="p-0 border-b border-indigo-500/20">
                          <div className="p-6 space-y-4">
                            <div className="flex gap-6">
                              <div className="w-1/3 aspect-video bg-black rounded-lg border border-slate-800 flex items-center justify-center relative overflow-hidden">
                                <span className="text-[10px] uppercase font-mono text-slate-600">Scan Snapshot Not Available</span>
                                {row.status === 'NG' && (
                                  <div className="absolute inset-0 border-2 border-rose-500/20 flex items-center justify-center">
                                    <div className="w-12 h-12 border border-rose-500 rounded-full animate-ping opacity-20" />
                                  </div>
                                )}
                              </div>
                              <div className="flex-1 space-y-3">
                                <div className="space-y-1">
                                  <h4 className="text-[10px] font-black text-indigo-400 uppercase tracking-widest">Detail Laporan</h4>
                                  <p className="text-sm text-slate-300 italic">"{row.details || 'Tidak ada catatan tambahan.'}"</p>
                                </div>
                                <div className="grid grid-cols-2 gap-4 pt-2">
                                  <div className="p-3 bg-slate-900/50 rounded border border-slate-800">
                                    <p className="text-[8px] text-slate-500 uppercase mb-1">Status Verifikasi</p>
                                    <p className="text-xs font-bold text-white">Manual Override Confirmed</p>
                                  </div>
                                  <div className="p-3 bg-slate-900/50 rounded border border-slate-800">
                                    <p className="text-[8px] text-slate-500 uppercase mb-1">Algoritma</p>
                                    <p className="text-xs font-bold text-white">ORB Feature Matching v2.0</p>
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>
                        </td>
                      </motion.tr>
                    )}
                  </AnimatePresence>
                </React.Fragment>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
