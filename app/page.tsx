'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Cpu, History, LogOut, LayoutDashboard, Settings, Boxes, ChevronRight, Activity } from 'lucide-react';
import Login from '@/components/Login';
import PCBScanner from '@/components/PCBScanner';
import HistoryView from '@/components/HistoryView';
import TemplateManager from '@/components/TemplateManager';
import { cn } from '@/lib/utils';

type AppState = 'LOGIN' | 'SELECTOR' | 'SCANNING' | 'HISTORY' | 'TEMPLATES';

export default function Home() {
  const [appState, setAppState] = useState<AppState>('LOGIN');
  const [operator, setOperator] = useState('');
  const [activeTab, setActiveTab] = useState<'INSPECT' | 'HISTORY' | 'TEMPLATES'>('INSPECT');
  const [selectedPCB, setSelectedPCB] = useState<{ code: string, side: string, imageUrl?: string } | null>(null);
  const [templates, setTemplates] = useState<any[]>([]);

  useEffect(() => {
    const fetchTemplates = async () => {
      try {
        const res = await fetch('/api/templates');
        if (res.ok) {
          const data = await res.json();
          setTemplates(data);
        }
      } catch (error) {
        console.error('Failed to fetch templates:', error);
      }
    };
    fetchTemplates();
  }, []);

  const handleLogin = (name: string) => {
    setOperator(name);
    setAppState('SELECTOR');
  };

  const handleLogout = () => {
    setAppState('LOGIN');
    setOperator('');
  };

  const startScanning = (code: string, side: string) => {
    const template = templates.find(t => t.code === code && t.side === side);
    setSelectedPCB({ code, side, imageUrl: template?.imageUrl });
    setAppState('SCANNING');
  };

  const onInspectionComplete = async (status: 'OK' | 'NG', defect: string, notes: string) => {
    try {
      const response = await fetch('/api/inspection', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          pcb_code: selectedPCB?.code,
          status,
          defect_type: defect,
          operator_name: operator,
          details: notes
        })
      });
      
      if (response.ok) {
        console.log('Inspection saved successfully');
      }
    } catch (error) {
      console.error('Failed to save inspection:', error);
    }
    
    setAppState('SELECTOR');
    setSelectedPCB(null);
  };

  if (appState === 'LOGIN') {
    return <Login onLogin={handleLogin} />;
  }

  return (
    <div className="flex h-screen bg-[#0f1115] text-slate-300 overflow-hidden">
      {/* Sidebar Navigation */}
      <aside className="w-20 md:w-64 border-r border-[#1e293b] flex flex-col items-center py-8 bg-[#161920]">
        <div className="mb-12 px-6 flex items-center gap-3 self-start">
          <div className="h-10 w-10 bg-indigo-600 rounded-xl flex items-center justify-center shadow-[0_0_20px_rgba(79,70,229,0.4)]">
            <Activity className="h-6 w-6 text-white" />
          </div>
          <div className="hidden md:block">
            <h1 className="text-[10px] font-black text-white tracking-widest uppercase">Automatic Optical Inspection</h1>
            <p className="text-[10px] text-slate-500 font-mono tracking-tighter uppercase">v0.1</p>
          </div>
        </div>

        <nav className="flex-1 flex flex-col gap-4 w-full px-4">
          <NavButton 
            active={activeTab === 'INSPECT' && appState !== 'TEMPLATES' && appState !== 'HISTORY'} 
            onClick={() => { setActiveTab('INSPECT'); setAppState('SELECTOR'); }} 
            icon={<Cpu className="h-5 w-5" />} 
            label="Inpeksi Baru" 
          />
          <NavButton 
            active={activeTab === 'HISTORY'} 
            onClick={() => { setActiveTab('HISTORY'); setAppState('HISTORY'); }} 
            icon={<History className="h-5 w-5" />} 
            label="Riwayat Log" 
          />
           <NavButton 
            active={activeTab === 'TEMPLATES'} 
            onClick={() => { setActiveTab('TEMPLATES'); setAppState('TEMPLATES'); }} 
            icon={<Boxes className="h-5 w-5" />} 
            label="Template" 
          />
        </nav>

        <div className="mt-auto px-4 w-full">
          <div className="p-4 bg-slate-800/50 rounded-xl border border-slate-700 mb-4 hidden md:block">
            <div className="flex items-center gap-3">
              <div className="h-8 w-8 bg-indigo-500/20 rounded-full flex items-center justify-center border border-indigo-500/30">
                <span className="text-[10px] font-black text-indigo-500">{operator.substring(0, 2).toUpperCase()}</span>
              </div>
              <div className="min-w-0">
                <p className="text-xs font-bold text-white truncate">{operator}</p>
                <p className="text-[8px] text-slate-500 uppercase tracking-widest">Operator</p>
              </div>
            </div>
          </div>
          <button 
            onClick={handleLogout}
            className="w-full flex items-center justify-center md:justify-start gap-4 px-4 py-3 text-slate-500 hover:text-white transition-colors"
          >
            <LogOut className="h-5 w-5" />
            <span className="hidden md:block text-sm font-bold uppercase tracking-widest">Log Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 overflow-y-auto bg-[#0f1115] relative">
        <header className="sticky top-0 z-40 h-16 border-b border-[#1e293b] bg-[#161920]/80 backdrop-blur-md px-8 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500 font-mono uppercase tracking-[0.3em]">Status:</span>
            <span className="flex items-center gap-2 text-xs font-black uppercase text-emerald-500 tracking-widest bg-emerald-500/10 px-2 py-1 rounded">
              <div className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Connected
            </span>
          </div>
          <div className="flex gap-4">
             <div className="h-8 w-8 rounded-full border border-white/10 flex items-center justify-center hover:bg-white/5 cursor-pointer transition-all">
                <Settings className="h-4 w-4 text-slate-500" />
             </div>
          </div>
        </header>

        <div className="max-w-7xl mx-auto p-8">
          <AnimatePresence mode="wait">
            {appState === 'SELECTOR' && (
              <motion.div 
                key="selector"
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -20 }}
                className="space-y-6"
              >
                <div className="space-y-1">
                  <h2 className="text-2xl font-black text-white tracking-widest uppercase italic">Pilih Target Inspeksi</h2>
                  <p className="text-sm text-slate-500 font-mono">Pilih model PCB yang akan diproses di lini produksi hari ini.</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {templates.map((t) => (
                    <motion.button
                      key={t.id}
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={() => startScanning(t.code, t.side)}
                      className="w-full glass-card group p-6 rounded-2xl flex items-center justify-between border-indigo-500/0 hover:border-indigo-500/40 transition-all hover:bg-indigo-500/5 shadow-none hover:shadow-lg"
                    >
                      <div className="flex items-center gap-4">
                        <div className="h-12 w-12 bg-slate-900 rounded-xl flex items-center justify-center border border-slate-700 group-hover:border-indigo-500/50 overflow-hidden">
                          <img src={t.imageUrl} className="w-full h-full object-cover opacity-40 group-hover:opacity-80 transition-opacity" />
                        </div>
                        <div className="text-left">
                          <h3 className="font-bold text-white uppercase tracking-widest">{t.code}</h3>
                          <p className="text-[10px] text-slate-500 font-mono italic">Sisi: {t.side}</p>
                        </div>
                      </div>
                      <ChevronRight className="h-5 w-5 text-slate-700 group-hover:text-white transition-colors" />
                    </motion.button>
                  ))}
                  {templates.length === 0 && (
                    <div className="col-span-full py-20 text-center border-2 border-dashed border-slate-800 rounded-3xl">
                       <p className="text-slate-500 font-mono">Belum ada template. Silahkan tambah di menu Template.</p>
                    </div>
                  )}
                </div>
              </motion.div>
            )}

            {appState === 'SCANNING' && selectedPCB && (
              <motion.div 
                key="scanning"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className="space-y-4"
              >
                <div className="flex items-center gap-4 mb-4">
                  <button 
                    onClick={() => setAppState('SELECTOR')}
                    className="text-xs font-bold uppercase tracking-widest text-slate-500 hover:text-white flex items-center gap-2"
                  >
                    <span>Target: {selectedPCB.code} - {selectedPCB.side}</span>
                  </button>
                  <div className="h-px flex-1 bg-white/5" />
                </div>
                <PCBScanner 
                  template={selectedPCB} 
                  operator={operator} 
                  onComplete={onInspectionComplete} 
                  onCancel={() => setAppState('SELECTOR')}
                />
              </motion.div>
            )}

            {appState === 'HISTORY' && (
              <motion.div 
                key="history"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
              >
                <HistoryView />
              </motion.div>
            )}

            {appState === 'TEMPLATES' && (
              <motion.div 
                key="templates"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
              >
                <TemplateManager templates={templates} setTemplates={setTemplates} />
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>
    </div>
  );
}

function NavButton({ active, icon, label, onClick }: { active: boolean, icon: React.ReactNode, label: string, onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={cn(
        "group flex items-center justify-center md:justify-start gap-4 px-4 py-4 rounded-2xl transition-all relative overflow-hidden",
        active 
          ? "bg-indigo-600 text-white shadow-[0_0_30px_rgba(79,70,229,0.3)]" 
          : "text-slate-500 hover:text-white hover:bg-white/5"
      )}
    >
      <div className="relative z-10">{icon}</div>
      <span className={cn(
        "hidden md:block font-black uppercase tracking-[0.15em] text-[10px] relative z-10",
      )}>
        {label}
      </span>
      {active && (
        <motion.div 
          layoutId="active-nav"
          className="absolute inset-0 bg-indigo-600"
          transition={{ type: "spring", bounce: 0.2, duration: 0.6 }}
        />
      )}
    </button>
  );
}
