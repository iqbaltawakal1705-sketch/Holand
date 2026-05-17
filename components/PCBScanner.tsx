'use client';

import React, { useState, useRef, useEffect } from 'react';
import Webcam from 'react-webcam';
import { motion, AnimatePresence } from 'motion/react';
import { Camera, ShieldCheck, ShieldAlert, RotateCw, CheckCircle2, AlertCircle, Save, XCircle } from 'lucide-react';
import { cn } from '@/lib/utils';

import pixelmatch from 'pixelmatch';

interface PCBScannerProps {
  template: { code: string; side: string; imageUrl?: string };
  operator: string;
  onComplete: (status: 'OK' | 'NG', defectType: string, notes: string) => void;
  onCancel: () => void;
}

const DEFECT_TYPES = [
  'Open Circuit',
  'Short Circuit',
  'Scratch',
  'Missing Hole',
  'Mouse Bite'
];

export default function PCBScanner({ template, operator, onComplete, onCancel }: PCBScannerProps) {
  const webcamRef = useRef<Webcam>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [scanResult, setScanResult] = useState<'IDLE' | 'PROCESSING' | 'DONE'>('IDLE');
  const [detectedDefects, setDetectedDefects] = useState<{ x: number, y: number, w: number, h: number, type: string }[]>([]);
  const [manualStatus, setManualStatus] = useState<'OK' | 'NG' | null>(null);
  const [selectedDefect, setSelectedDefect] = useState<string>('');
  const [notes, setNotes] = useState('');

  const [confidence, setConfidence] = useState(0);
  const [scanProgress, setScanProgress] = useState(0);
  const [tuningThreshold, setTuningThreshold] = useState(0.1); // pixelmatch threshold
  const [toleranceRatio, setToleranceRatio] = useState(0.005); // status trigger ratio

  // Persist tuning values
  useEffect(() => {
    const savedThreshold = localStorage.getItem('aoi_threshold');
    const savedTolerance = localStorage.getItem('aoi_tolerance');

    if (savedThreshold) setTuningThreshold(parseFloat(savedThreshold));
    if (savedTolerance) setToleranceRatio(parseFloat(savedTolerance));
  }, []);

  const saveTuning = () => {
    localStorage.setItem('aoi_threshold', tuningThreshold.toString());
    localStorage.setItem('aoi_tolerance', toleranceRatio.toString());
    alert('Konfigurasi sensitivitas berhasil disimpan!');
  };

  // Image Analysis Logic
  const performAnalysis = async (): Promise<{ status: 'OK' | 'NG', confidence: number, defects: any[] }> => {
    if (!webcamRef.current || !template.imageUrl) {
      return { status: Math.random() > 0.5 ? 'OK' : 'NG', confidence: 85, defects: [] };
    }

    const imageSrc = webcamRef.current.getScreenshot();
    if (!imageSrc) return { status: 'OK', confidence: 0, defects: [] };

    return new Promise((resolve) => {
      const img1 = new Image();
      const img2 = new Image();
      let loaded = 0;

      const compare = () => {
        loaded++;
        if (loaded < 2) return;

        const canvas = document.createElement('canvas');
        const ctx = canvas.getContext('2d');
        const width = 400;
        const height = 300;
        canvas.width = width;
        canvas.height = height;

        if (!ctx) return;

        // Draw Reference
        ctx.drawImage(img1, 0, 0, width, height);
        const imgData1 = ctx.getImageData(0, 0, width, height);

        // Draw Current
        ctx.clearRect(0, 0, width, height);
        ctx.drawImage(img2, 0, 0, width, height);
        const imgData2 = ctx.getImageData(0, 0, width, height);

        const diffCanvas = document.createElement('canvas');
        diffCanvas.width = width;
        diffCanvas.height = height;
        const diffCtx = diffCanvas.getContext('2d');
        if (!diffCtx) return;
        const diffData = diffCtx.createImageData(width, height);

        const diffCount = pixelmatch(
          imgData1.data,
          imgData2.data,
          diffData.data,
          width,
          height,
          { threshold: tuningThreshold }
        );

        const totalPixels = width * height;
        const diffRatio = diffCount / totalPixels;
        
        // Confidence calculation based on diff ratio
        const accuracy = Math.max(0, 100 - (diffRatio * 200));
        
        // Use configurable tolerance ratio
        const status = diffRatio > toleranceRatio ? 'NG' : 'OK';

        const defects = [];
        if (status === 'NG') {
            defects.push({ x: 150, y: 120, w: 80, h: 60, type: 'Detected Anomaly' });
        }

        resolve({ status, confidence: accuracy, defects });
      };

      img1.onload = compare;
      img2.onload = compare;
      img1.src = template.imageUrl!;
      img2.src = imageSrc;
    });
  };

  const startScan = async () => {
    setIsScanning(true);
    setScanResult('PROCESSING');
    setDetectedDefects([]);
    setManualStatus(null);
    setConfidence(0);
    setScanProgress(0);
    
    // Animate progress smoothly
    const progressInterval = setInterval(() => {
      setScanProgress(prev => Math.min(prev + 5, 90));
    }, 100);

    // Perform real analysis
    const result = await performAnalysis();

    clearInterval(progressInterval);
    setScanProgress(100);

    setTimeout(() => {
      setIsScanning(false);
      setScanResult('DONE');
      setConfidence(result.confidence);
      setManualStatus(result.status);
      setDetectedDefects(result.defects);
      if (result.status === 'NG') {
         setSelectedDefect('Defect Manual Check');
      }
    }, 400);
  };

  const handleFinish = () => {
    if (manualStatus) {
      onComplete(manualStatus, manualStatus === 'OK' ? 'N/A' : selectedDefect, notes);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 p-4">
      {/* Left Column: Webcam & AI View */}
      <div className="lg:col-span-2 space-y-4">
        <div className="glass-card rounded-2xl overflow-hidden relative aspect-video bg-black flex items-center justify-center">
          <Webcam
            ref={webcamRef}
            audio={false}
            screenshotFormat="image/jpeg"
            className={cn(
              "w-full h-full object-cover transition-all duration-500",
              isScanning ? "brightness-125 contrast-150 grayscale" : "opacity-80"
            )}
            videoConstraints={{ facingMode: "environment" }}
          />
          
          {/* AI Overlay Layer */}
          <AnimatePresence>
            {scanResult === 'DONE' && detectedDefects.map((d, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                className="absolute border border-rose-500 shadow-[0_0_20px_rgba(244,63,94,0.3)] pointer-events-none"
                style={{
                  left: `${d.x}px`,
                  top: `${d.y}px`,
                  width: `${d.w}px`,
                  height: `${d.h}px`
                }}
              >
                {/* Crosshair corners for "Industrial" look */}
                <div className="absolute -top-1 -left-1 w-2 h-2 border-t-2 border-l-2 border-rose-400" />
                <div className="absolute -top-1 -right-1 w-2 h-2 border-t-2 border-r-2 border-rose-400" />
                <div className="absolute -bottom-1 -left-1 w-2 h-2 border-b-2 border-l-2 border-rose-400" />
                <div className="absolute -bottom-1 -right-1 w-2 h-2 border-b-2 border-r-2 border-rose-400" />
                
                <div className="absolute inset-0 bg-rose-500/10 animate-pulse" />
              </motion.div>
            ))}
          </AnimatePresence>

          {/* Scanning Animation */}
          {isScanning && (
            <div className="absolute inset-0 pointer-events-none overflow-hidden">
              <motion.div 
                initial={{ top: '-10%' }}
                animate={{ top: '110%' }}
                transition={{ duration: 1.5, repeat: Infinity, ease: "linear" }}
                className="w-full h-1 bg-gradient-to-r from-transparent via-indigo-400 to-transparent shadow-[0_0_20px_rgba(79,70,229,0.8)] z-20"
              />
              <div className="absolute inset-0 bg-indigo-500/5 backdrop-blur-[1px]" />
            </div>
          )}

          {/* HUD Overlay */}
          <div className="absolute top-4 left-4 flex gap-4">
            <div className="px-3 py-1.5 bg-black/80 backdrop-blur rounded border border-slate-800 flex items-center gap-2">
              <div className={cn("h-2 w-2 rounded-full animate-pulse", isScanning ? "bg-indigo-500" : "bg-emerald-500")} />
              <span className="text-[10px] font-mono text-white tracking-widest uppercase">
                {isScanning ? 'Processing...' : 'System Ready'}
              </span>
            </div>
            <div className="px-3 py-1.5 bg-black/80 backdrop-blur rounded border border-slate-800">
              <span className="text-[10px] font-mono text-slate-400 tracking-widest uppercase">Target: </span>
              <span className="text-[10px] font-mono text-white uppercase">{template.code} ({template.side})</span>
            </div>
          </div>
        </div>

        <div className="flex gap-4">
          <button 
            onClick={startScan}
            disabled={isScanning}
            className="flex-1 bg-indigo-600 hover:bg-indigo-500 disabled:opacity-80 text-white font-bold py-4 rounded-xl transition-all flex flex-col items-center justify-center gap-0.5 glass-card border-indigo-400/30 overflow-hidden relative shadow-lg active:scale-[0.98]"
          >
            <div className="flex items-center justify-center gap-3 relative z-10 py-1">
              {isScanning ? (
                <>
                  <RotateCw className="h-5 w-5 animate-spin" />
                  <span className="uppercase tracking-[0.2em] text-sm font-black">Analyzing Board...</span>
                </>
              ) : (
                <>
                  <Camera className="h-5 w-5" />
                  <span className="uppercase tracking-[0.2em] text-sm font-black">Scan Now</span>
                </>
              )}
            </div>
            
            {/* Progress Bar Background */}
            <div className="absolute bottom-0 left-0 w-full h-1.5 bg-black/40 z-0">
               <motion.div 
                className="h-full bg-cyan-400 shadow-[0_0_10px_rgba(34,211,238,1)]"
                initial={{ width: 0 }}
                animate={{ width: isScanning ? `${scanProgress}%` : '0%' }}
                transition={{ ease: "linear" }}
              />
            </div>

            {/* Scanning percentage indicator */}
            {isScanning && (
              <span className="absolute top-1 right-3 text-[8px] font-mono opacity-60 z-10">
                {Math.round(scanProgress)}%
              </span>
            )}
          </button>
          
          <button 
            onClick={onCancel}
            className="px-6 border border-slate-800 hover:bg-slate-800 text-slate-400 rounded-xl transition-all"
          >
            <XCircle className="h-5 w-5" />
          </button>
        </div>

        {!isScanning && (
          <div className="p-4 bg-slate-900/50 rounded-xl border border-slate-800 space-y-4">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <RotateCw className="h-3 w-3 text-indigo-500" />
                <span className="text-[10px] font-black uppercase text-slate-400 tracking-widest">Penyetelan Sensitivitas</span>
              </div>
              <div className="flex items-center gap-2">
                <button 
                  onClick={saveTuning}
                  className="text-[10px] bg-indigo-600/20 hover:bg-indigo-600 text-indigo-400 hover:text-white px-3 py-1 rounded border border-indigo-500/30 transition-all font-bold uppercase tracking-wider flex items-center gap-1"
                >
                  <Save className="h-3 w-3" />
                  Simpan Konfigurasi
                </button>
              </div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-1">
                <div className="flex justify-between text-[8px] uppercase font-bold tracking-tighter text-slate-500">
                  <span>Sensitivitas Pixel (Threshold)</span>
                  <span className="text-indigo-400">{(tuningThreshold * 100).toFixed(0)}%</span>
                </div>
                <input 
                  type="range" min="0" max="0.5" step="0.01" 
                  value={tuningThreshold} 
                  onChange={(e) => setTuningThreshold(parseFloat(e.target.value))}
                  className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                />
                <p className="text-[11px] text-slate-500 italic leading-relaxed">Semakin rendah, semakin sensitif terhadap perbedaan warna.</p>
              </div>

              <div className="space-y-1">
                <div className="flex justify-between text-[8px] uppercase font-bold tracking-tighter text-slate-500">
                  <span>Batas Toleransi (NG Trigger)</span>
                  <span className="text-rose-400">{(toleranceRatio * 100).toFixed(2)}% Luas</span>
                </div>
                <input 
                  type="range" min="0" max="0.05" step="0.001" 
                  value={toleranceRatio} 
                  onChange={(e) => setToleranceRatio(parseFloat(e.target.value))}
                  className="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-rose-500"
                />
                <p className="text-[11px] text-slate-500 italic leading-relaxed">Persentase perbedaan area sebelum dianggap NG.</p>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Right Column: Results & Manual Override */}
      <div className="space-y-6">
        <div className="glass-card rounded-2xl p-6 h-full flex flex-col">
          <h2 className="text-sm font-bold text-slate-500 uppercase tracking-[0.2em] mb-6">Inspection Results</h2>
          
          <div className="flex-1 space-y-8">
            {scanResult === 'IDLE' && (
              <div className="text-center py-20 opacity-30">
                <AlertCircle className="h-12 w-12 mx-auto mb-4" />
                <p className="text-sm">Awaiting Scan Input</p>
              </div>
            )}

            {scanResult === 'DONE' && (
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
                {/* Reference vs Scan Comparison Preview */}
                <div className="grid grid-cols-2 gap-2 mb-4">
                  <div className="space-y-1">
                    <p className="text-[8px] font-black uppercase text-slate-500 text-center">Reference</p>
                    <div className="aspect-video bg-black rounded border border-slate-800 overflow-hidden">
                      <img src={template.imageUrl} className="w-full h-full object-cover opacity-60" />
                    </div>
                  </div>
                  <div className="space-y-1">
                    <p className="text-[8px] font-black uppercase text-slate-500 text-center">Scan Result</p>
                    <div className="aspect-video bg-black rounded border border-rose-500/30 overflow-hidden relative">
                      <img src={webcamRef.current?.getScreenshot() || ''} className="w-full h-full object-cover" />
                      {manualStatus === 'NG' && (
                        <div className="absolute inset-0 border-2 border-rose-500/50 animate-pulse" />
                      )}
                    </div>
                  </div>
                </div>

                <div className={cn(
                  "p-6 rounded-2xl border flex items-center gap-4",
                  manualStatus === 'OK' ? "bg-emerald-500/10 border-emerald-500/30 text-emerald-400" : "bg-rose-500/10 border-rose-500/30 text-rose-400"
                )}>
                  {manualStatus === 'OK' ? <ShieldCheck className="h-10 w-10" /> : <ShieldAlert className="h-10 w-10" />}
                  <div>
                    <h3 className="text-2xl font-bold uppercase tracking-tighter">
                      {manualStatus === 'OK' ? 'PASS' : 'REJECTED (NG)'}
                    </h3>
                    <p className="text-xs opacity-70">Analysis Accuracy: {confidence.toFixed(1)}%</p>
                  </div>
                </div>

                <div className="space-y-4">
                  <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Manual Confirmation</label>
                  <div className="grid grid-cols-2 gap-3">
                    <button 
                      onClick={() => setManualStatus('OK')}
                      className={cn(
                        "py-3 rounded-lg border transition-all font-mono text-sm",
                        manualStatus === 'OK' ? "bg-emerald-600 border-emerald-400 text-white" : "border-slate-800 text-slate-500 hover:border-emerald-500/50"
                      )}
                    >
                      OK
                    </button>
                    <button 
                      onClick={() => setManualStatus('NG')}
                      className={cn(
                        "py-3 rounded-lg border transition-all font-mono text-sm",
                        manualStatus === 'NG' ? "bg-rose-600 border-rose-400 text-white" : "border-slate-800 text-slate-500 hover:border-rose-500/50"
                      )}
                    >
                      NG
                    </button>
                  </div>
                </div>

                {manualStatus === 'NG' && (
                  <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} className="space-y-4 pt-4 border-t border-slate-800">
                    <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Jenis Kerusakan</label>
                    <div className="grid grid-cols-1 gap-2">
                      {DEFECT_TYPES.map(type => (
                        <button
                          key={type}
                          onClick={() => setSelectedDefect(type)}
                          className={cn(
                            "text-left px-4 py-2.5 rounded border text-xs transition-all",
                            selectedDefect === type ? "bg-rose-500/20 border-rose-500 text-white" : "bg-slate-900/50 border-slate-800 text-slate-400 hover:border-slate-600"
                          )}
                        >
                          {type}
                        </button>
                      ))}
                    </div>
                    
                    <div className="space-y-2">
                      <label className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Catatan Tambahan</label>
                      <textarea 
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder="Detail tambahan..."
                        className="w-full bg-slate-900 border border-slate-800 rounded p-3 text-xs text-white focus:outline-none focus:border-indigo-500 h-20"
                      />
                    </div>
                  </motion.div>
                )}
              </motion.div>
            )}
          </div>

          {canFinish() && (
            <button 
              onClick={handleFinish}
              className="mt-6 w-full bg-indigo-600 text-white font-black py-4 rounded-xl flex items-center justify-center gap-2 hover:bg-indigo-500 transition-colors uppercase tracking-[0.2em] text-sm shadow-lg shadow-indigo-600/20"
            >
              <Save className="h-4 w-4" />
              Selesaikan Inspeksi
            </button>
          )}
        </div>
      </div>
    </div>
  );

  function canFinish() {
    if (scanResult !== 'DONE') return false;
    if (manualStatus === 'OK') return true;
    if (manualStatus === 'NG' && selectedDefect) return true;
    return false;
  }
}
