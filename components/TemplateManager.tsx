'use client';

import React, { useState, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Plus, Trash2, LayoutGrid, LayoutList, Image as ImageIcon, Upload, X, CheckSquare, Square, Camera } from 'lucide-react';
import Webcam from 'react-webcam';
import { cn } from '@/lib/utils';

export interface Template {
  id: string;
  name: string;
  code: string;
  side: 'Front' | 'Back';
  imageUrl: string;
}

export default function TemplateManager({ templates, setTemplates }: { templates: Template[], setTemplates: React.Dispatch<React.SetStateAction<Template[]>> }) {
  const webcamRef = useRef<Webcam>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [isAdding, setIsAdding] = useState(false);
  const [useCam, setUseCam] = useState(false);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [newTemplate, setNewTemplate] = useState({ name: '', code: '', side: 'Front' as const });

  const toggleSelect = (id: string) => {
    const next = new Set(selectedIds);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelectedIds(next);
  };

  const deleteSelected = async () => {
    const idsToDelete = Array.from(selectedIds);
    setTemplates(prev => prev.filter(t => !selectedIds.has(t.id)));
    setSelectedIds(new Set());

    for (const id of idsToDelete) {
      try {
        await fetch(`/api/templates?id=${id}`, { method: 'DELETE' });
      } catch (e) {
        console.error('Failed to delete template from DB:', e);
      }
    }
  };

  const capture = () => {
    const imageSrc = webcamRef.current?.getScreenshot();
    if (imageSrc) {
      setCapturedImage(imageSrc);
      setUseCam(false);
    }
  };

  const addTemplate = async () => {
    if (newTemplate.name && newTemplate.code && capturedImage) {
      try {
        const res = await fetch('/api/templates', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ ...newTemplate, imageUrl: capturedImage })
        });
        if (res.ok) {
          const savedTemplate = await res.json();
          setTemplates(prev => [...prev, savedTemplate]);
          resetForm();
        }
      } catch (e) {
        console.error('Failed to save template:', e);
      }
    }
  };

  const resetForm = () => {
    setIsAdding(false);
    setUseCam(false);
    setCapturedImage(null);
    setNewTemplate({ name: '', code: '', side: 'Front' });
  };

  return (
    <div className="space-y-6 p-4">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h2 className="text-xl font-bold text-white tracking-wide">Master Template PCB</h2>
          <p className="text-xs text-slate-500 font-mono mt-1 uppercase tracking-widest">Total: {templates.length} Active Templates</p>
        </div>
        
        <div className="flex gap-2">
          {selectedIds.size > 0 && (
            <motion.button 
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              onClick={deleteSelected}
              className="bg-rose-600 hover:bg-rose-500 text-white px-4 py-2 rounded-lg flex items-center gap-2 text-sm font-bold transition-all border border-rose-400/30"
            >
              <Trash2 className="h-4 w-4" />
              Batch Hapus ({selectedIds.size})
            </motion.button>
          )}
          <button 
            onClick={() => setIsAdding(true)}
            className="bg-indigo-600 hover:bg-indigo-500 text-white px-4 py-2 rounded-lg flex items-center gap-2 text-sm font-bold transition-all border border-indigo-400/30"
          >
            <Plus className="h-4 w-4" />
            Tambah Template
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        <AnimatePresence>
          {templates.map((t) => (
            <motion.div
              layout
              key={t.id}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className={cn(
                "glass-card rounded-xl overflow-hidden group border transition-all cursor-pointer bg-[#161920]",
                selectedIds.has(t.id) ? "border-indigo-500 ring-1 ring-indigo-500" : "border-slate-800 hover:border-slate-700"
              )}
              onClick={() => toggleSelect(t.id)}
            >
              <div className="aspect-[4/3] bg-black/40 relative">
                <img src={t.imageUrl} alt={t.name} className="w-full h-full object-cover opacity-60 group-hover:opacity-100 transition-opacity" />
                <div className="absolute top-2 left-2 px-2 py-1 bg-black/80 rounded text-[8px] font-black font-mono tracking-widest text-white uppercase border border-slate-700">
                  {t.side}
                </div>
                <div className="absolute top-2 right-2">
                  {selectedIds.has(t.id) ? (
                    <CheckSquare className="h-5 w-5 text-indigo-500 fill-indigo-500/20" />
                  ) : (
                    <Square className="h-5 w-5 text-white/20 group-hover:text-white/50" />
                  )}
                </div>
              </div>
              <div className="p-4 space-y-1">
                <p className="text-[10px] font-black text-indigo-500 uppercase tracking-widest font-mono">{t.code}</p>
                <h3 className="font-bold text-white text-sm truncate">{t.name}</h3>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Add Modal */}
      <AnimatePresence>
        {isAdding && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="glass-card w-full max-w-md rounded-2xl overflow-hidden border border-indigo-500/30"
            >
              <div className="p-6 border-b border-slate-800 flex justify-between items-center bg-[#161920]">
                <h3 className="font-bold text-white uppercase tracking-[0.2em] text-sm">Add New Template</h3>
                <button onClick={() => setIsAdding(false)} className="text-slate-500 hover:text-white transition-colors">
                  <X className="h-5 w-5" />
                </button>
              </div>
              
              <div className="p-6 space-y-4 bg-[#0f1115]">
                <div className="space-y-1">
                  <label className="text-[10px] uppercase font-bold text-slate-500 tracking-widest">Nama Papan</label>
                  <input 
                    className="w-full bg-slate-900 border border-slate-800 rounded p-3 text-sm text-white focus:outline-none focus:border-indigo-500"
                    placeholder="Contoh: Sensor Board v1.2"
                    value={newTemplate.name}
                    onChange={(e) => setNewTemplate(prev => ({ ...prev, name: e.target.value }))}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] uppercase font-bold text-slate-500 tracking-widest">Kode PCB (ID)</label>
                  <input 
                    className="w-full bg-slate-900 border border-slate-800 rounded p-3 text-sm text-white focus:outline-none focus:border-indigo-500 font-mono"
                    placeholder="PCB-XXXX"
                    value={newTemplate.code}
                    onChange={(e) => setNewTemplate(prev => ({ ...prev, code: e.target.value }))}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] uppercase font-bold text-slate-500 tracking-widest">Sisi Layer</label>
                  <select 
                    className="w-full bg-slate-900 border border-slate-800 rounded p-3 text-sm text-white focus:outline-none focus:border-indigo-500"
                    value={newTemplate.side}
                    onChange={(e) => setNewTemplate(prev => ({ ...prev, side: e.target.value as any }))}
                  >
                    <option value="Front">Front (Depan)</option>
                    <option value="Back">Back (Belakang)</option>
                  </select>
                </div>
                
                <div className="py-2">
                  <label className="text-[10px] uppercase font-bold text-slate-500 tracking-widest mb-2 block">Reference Image (OK Sample)</label>
                  <div className="aspect-video bg-slate-900 rounded border border-dashed border-slate-700 overflow-hidden relative">
                    {useCam ? (
                      <div className="relative w-full h-full">
                        <Webcam
                          ref={webcamRef}
                          audio={false}
                          screenshotFormat="image/jpeg"
                          className="w-full h-full object-cover"
                        />
                        <button 
                          onClick={capture}
                          className="absolute bottom-4 left-1/2 -translate-x-1/2 bg-white text-black p-2 rounded-full shadow-lg"
                        >
                          <Camera className="h-6 w-6" />
                        </button>
                      </div>
                    ) : capturedImage ? (
                      <div className="relative w-full h-full group">
                        <img src={capturedImage} className="w-full h-full object-cover" />
                        <button 
                          onClick={() => setCapturedImage(null)}
                          className="absolute top-2 right-2 bg-black/60 p-1 rounded-full opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <X className="h-4 w-4 text-white" />
                        </button>
                      </div>
                    ) : (
                      <div className="flex w-full h-full">
                         <button 
                          onClick={() => setUseCam(true)}
                          className="flex-1 flex flex-col items-center justify-center text-slate-500 hover:text-white hover:bg-white/5 transition-all"
                        >
                          <Camera className="h-8 w-8 mb-2" />
                          <span className="text-[8px] font-black uppercase tracking-widest">Webcam Capture</span>
                        </button>
                        <div className="w-px bg-slate-800 h-10 self-center" />
                        <button className="flex-1 flex flex-col items-center justify-center text-slate-500 hover:text-white hover:bg-white/5 transition-all">
                          <Upload className="h-8 w-8 mb-2" />
                          <span className="text-[8px] font-black uppercase tracking-widest">Upload File</span>
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="p-6 bg-slate-900/50 border-t border-slate-800">
                <button 
                  onClick={addTemplate}
                  disabled={!capturedImage || !newTemplate.name || !newTemplate.code}
                  className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-bold py-3 rounded-lg flex items-center justify-center gap-2 transition-all uppercase tracking-widest text-xs"
                >
                  Simpan Template Baru
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
