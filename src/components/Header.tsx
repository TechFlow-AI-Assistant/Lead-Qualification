import React from 'react';
import { MapPin, Zap, LayoutTemplate, FileSpreadsheet, ShieldCheck, Sparkles, Building2 } from 'lucide-react';
import confetti from 'canvas-confetti';
import { AppTab } from '../types';

interface HeaderProps {
  activeTab: AppTab;
  setActiveTab: (tab: AppTab) => void;
  totalLeadsCount: number;
  auditedLeadsCount: number;
  generatedLPsCount: number;
  onExportCSV: () => void;
  selectedLeadTitle?: string;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  setActiveTab,
  totalLeadsCount,
  auditedLeadsCount,
  generatedLPsCount,
  onExportCSV,
  selectedLeadTitle,
}) => {
  const triggerConfetti = () => {
    confetti({
      particleCount: 50,
      spread: 60,
      origin: { y: 0.8 }
    });
    onExportCSV();
  };

  return (
    <header className="sticky top-0 z-40 bg-slate-900/95 backdrop-blur-md border-b border-slate-800 text-white shadow-xl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row items-center justify-between py-3.5 gap-4">
          
          {/* Brand Logo & Title */}
          <div className="flex items-center gap-3 w-full md:w-auto justify-between md:justify-start">
            <div className="flex items-center gap-2.5 cursor-pointer" onClick={() => setActiveTab('miner')}>
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-amber-500 via-emerald-500 to-indigo-500 p-0.5 shadow-lg shadow-emerald-500/20 flex items-center justify-center">
                <div className="w-full h-full bg-slate-950 rounded-[10px] flex items-center justify-center">
                  <Sparkles className="w-5 h-5 text-amber-400" />
                </div>
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-lg font-bold tracking-tight bg-gradient-to-r from-white via-slate-100 to-amber-200 bg-clip-text text-transparent">
                    Maps Lead Miner &amp; UAU! LP Engine
                  </h1>
                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 px-2 py-0.5 rounded-full">
                    <ShieldCheck className="w-3 h-3" /> Anti-Duplicação Ativo
                  </span>
                </div>
                <p className="text-xs text-slate-400">
                  Mineração no Google Maps • Auditoria PageSpeed • 3 Modelos Landing Page UAU
                </p>
              </div>
            </div>

            {/* Quick Export on mobile */}
            <button
              onClick={triggerConfetti}
              disabled={totalLeadsCount === 0}
              className="md:hidden flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-xs font-semibold shadow"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              CSV ({totalLeadsCount})
            </button>
          </div>

          {/* Nav Tabs */}
          <div className="flex items-center gap-1 bg-slate-950/80 p-1 rounded-xl border border-slate-800/80 w-full md:w-auto overflow-x-auto">
            <button
              onClick={() => setActiveTab('miner')}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium transition-all whitespace-nowrap cursor-pointer ${
                activeTab === 'miner'
                  ? 'bg-gradient-to-r from-amber-500/20 to-emerald-500/20 text-white border border-amber-500/40 shadow-sm font-semibold'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
              }`}
            >
              <MapPin className="w-3.5 h-3.5 text-amber-400" />
              <span>1. Minerador Maps</span>
              <span className="bg-slate-800 text-slate-300 text-[10px] px-1.5 py-0.2 rounded-full font-mono">
                {totalLeadsCount}
              </span>
            </button>

            <button
              onClick={() => setActiveTab('pagespeed')}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium transition-all whitespace-nowrap cursor-pointer ${
                activeTab === 'pagespeed'
                  ? 'bg-gradient-to-r from-emerald-500/20 to-teal-500/20 text-white border border-emerald-500/40 shadow-sm font-semibold'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
              }`}
            >
              <Zap className="w-3.5 h-3.5 text-emerald-400" />
              <span>2. Auditoria PageSpeed</span>
              {auditedLeadsCount > 0 && (
                <span className="bg-emerald-950 text-emerald-300 text-[10px] px-1.5 py-0.2 rounded-full font-mono border border-emerald-500/30">
                  {auditedLeadsCount}
                </span>
              )}
            </button>

            <button
              onClick={() => setActiveTab('landing_pages')}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium transition-all whitespace-nowrap cursor-pointer ${
                activeTab === 'landing_pages'
                  ? 'bg-gradient-to-r from-indigo-500/20 to-purple-500/20 text-white border border-indigo-500/40 shadow-sm font-semibold'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
              }`}
            >
              <LayoutTemplate className="w-3.5 h-3.5 text-indigo-400" />
              <span>3. 3 Modelos UAU!</span>
              {generatedLPsCount > 0 && (
                <span className="bg-indigo-950 text-indigo-300 text-[10px] px-1.5 py-0.2 rounded-full font-mono border border-indigo-500/30">
                  {generatedLPsCount}
                </span>
              )}
            </button>

            <button
              onClick={() => setActiveTab('proposals')}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium transition-all whitespace-nowrap cursor-pointer ${
                activeTab === 'proposals'
                  ? 'bg-gradient-to-r from-pink-500/20 to-amber-500/20 text-white border border-pink-500/40 shadow-sm font-semibold'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
              }`}
            >
              <Building2 className="w-3.5 h-3.5 text-pink-400" />
              <span>4. Gestor Comercial</span>
            </button>
          </div>

          {/* Header Action Button */}
          <div className="hidden md:flex items-center gap-3">
            {selectedLeadTitle && (
              <div className="text-right hidden lg:block">
                <span className="text-[11px] text-slate-400 block">Lead em foco:</span>
                <span className="text-xs font-semibold text-amber-300 truncate max-w-[180px] block">
                  {selectedLeadTitle}
                </span>
              </div>
            )}
            <button
              onClick={triggerConfetti}
              disabled={totalLeadsCount === 0}
              className="flex items-center gap-2 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 disabled:hover:bg-emerald-600 text-white text-xs font-semibold shadow-md shadow-emerald-900/30 transition-all hover:scale-[1.02] active:scale-[0.98] cursor-pointer"
              title="Exportar todos os dados minerados para arquivo CSV (compatível com Excel)"
            >
              <FileSpreadsheet className="w-4 h-4" />
              Exportar CSV ({totalLeadsCount})
            </button>
          </div>

        </div>
      </div>
    </header>
  );
};

