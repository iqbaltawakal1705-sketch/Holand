'use client';

import React, { useState } from 'react';
import { motion } from 'motion/react';
import { User, LogIn } from 'lucide-react';

interface LoginProps {
  onLogin: (name: string) => void;
}

export default function Login({ onLogin }: LoginProps) {
  const [name, setName] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim()) {
      onLogin(name.trim());
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="glass-card w-full max-w-md overflow-hidden rounded-2xl"
      >
        <div className="bg-indigo-500/10 p-8 text-center border-b border-indigo-500/20">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-indigo-500/20">
            <User className="h-8 w-8 text-indigo-500" />
          </div>
          <h1 className="text-lg font-bold tracking-tight text-white font-sans uppercase">Automatic Optical Inspection</h1>
          <p className="text-slate-400 text-sm mt-1">Sistem Otomasi Inspeksi PCB</p>
        </div>
        
        <form onSubmit={handleSubmit} className="p-8 space-y-6">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2">Nama Operator</label>
            <div className="relative">
              <input 
                type="text" 
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Masukkan nama lengkap..."
                className="w-full bg-slate-900/50 border border-slate-800 rounded-lg py-3 px-4 text-white focus:outline-none focus:border-indigo-500 transition-colors placeholder:text-slate-600"
                required
              />
            </div>
          </div>
          
          <button 
            type="submit"
            className="w-full bg-indigo-600 hover:bg-indigo-500 text-white font-semibold py-3 rounded-lg transition-all flex items-center justify-center gap-2 group"
          >
            <span>Buka Panel Kontrol</span>
            <LogIn className="h-4 w-4 group-hover:translate-x-1 transition-transform" />
          </button>
        </form>
        
      </motion.div>
    </div>
  );
}
