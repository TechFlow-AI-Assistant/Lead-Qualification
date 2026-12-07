import React from 'react';
import {
  MapPin,
  Zap,
  Award,
  LayoutTemplate,
  FileSpreadsheet,
  ShieldCheck,
  Building2,
  Cloud,
  CloudOff,
  Loader2,
  AlertTriangle,
} from 'lucide-react';
import { AppTab } from '../types';
import { CloudSyncStatus } from '../firebase';

interface HeaderProps {
  activeTab: AppTab;
  setActiveTab: (tab: AppTab) => void;
  totalLeadsCount: number;
  auditedLeadsCount: number;
  topOpportunitiesCount: number;
  generatedLPsCount: number;
  onExportCSV: () => void;
  selectedLeadTitle?: string;
  userEmail?: string | null;
  syncStatus: CloudSyncStatus;
  onOpenCloudAndBackup: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  setActiveTab,
  totalLeadsCount,
  auditedLeadsCount,
  topOpportunitiesCount,
  generatedLPsCount,
  onExportCSV,
  selectedLeadTitle,
  userEmail,
  syncStatus,
  onOpenCloudAndBackup,
}) => {
  const syncVisual = (() => {
    switch (syncStatus) {
      case 'synced':
        return {
          label: 'Salvo na nuvem',
          cls: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35 hover:bg-emerald-500/25',
          icon: <Cloud className="w-3.5 h-3.5" />,
        };
      case 'saving':
        return {
          label: 'Salvando...',
          cls: 'bg-sky-500/15 text-sky-300 border-sky-500/35 hover:bg-sky-500/25',
          icon: <Loader2 className="w-3.5 h-3.5 animate-spin" />,
        };
      case 'offline_pending':
        return {
          label: 'Offline / pendente',
          cls: 'bg-amber-500/15 text-amber-300 border-amber-500/35 hover:bg-amber-500/25',
          icon: <AlertTriangle className="w-3.5 h-3.5" />,
        };
      case 'error':
        return {
          label: 'Erro Nuvem',
          cls: 'bg-rose-500/15 text-rose-300 border-rose-500/35 hover:bg-rose-500/25',
          icon: <AlertTriangle className="w-3.5 h-3.5" />,
        };
      case 'auth_loading':
        return {
          label: 'Conectando...',
          cls: 'bg-slate-800 text-slate-300 border-slate-700',
          icon: <Loader2 className="w-3.5 h-3.5 animate-spin" />,
        };
      default:
        return {
          label: 'Entrar / Backup',
          cls: 'bg-slate-800 text-amber-300 border-amber-500/30 hover:bg-slate-700',
          icon: <CloudOff className="w-3.5 h-3.5" />,
        };
    }
  })();

  return (
    <header className="sticky top-0 z-40 bg-slate-900/95 backdrop-blur-md border-b border-slate-800 text-white shadow-xl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row items-center justify-between py-3.5 gap-3">
          {/* Brand Logo & Title */}
          <div className="flex items-center gap-3 w-full md:w-auto justify-between md:justify-start">
            <div className="flex items-center gap-2.5 cursor-pointer" onClick={() => setActiveTab('miner')}>
              <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-amber-500 via-emerald-500 to-indigo-500 p-0.5 shadow-lg shadow-emerald-500/20 flex items-center justify-center">
                <div className="w-full h-full bg-slate-950 rounded-[10px] flex items-center justify-center font-black text-amber-400 text-sm">
                  TF
                </div>
              </div>
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h1 className="text-base sm:text-lg font-bold tracking-tight text-white">
                    TechFlow • Aquisição Comercial
                  </h1>
                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 px-2 py-0.5 rounded-full">
                    <ShieldCheck className="w-3 h-3" /> Summit Digital Holdings LLC
                  </span>
                </div>
                <p className="text-xs text-slate-400">
                  Rodadas Google Places • PageSpeed Lote • Oportunidades &amp; Funil
                </p>
              </div>
            </div>

            {/* Quick Mobile Actions */}
            <div className="md:hidden flex items-center gap-1.5">
              <button
                type="button"
                onClick={onOpenCloudAndBackup}
                className={`flex items-center gap-1 px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold cursor-pointer ${syncVisual.cls}`}
              >
                {syncVisual.icon}
                <span>{syncVisual.label}</span>
              </button>
              <button
                onClick={onExportCSV}
                disabled={totalLeadsCount === 0}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-xs font-semibold shadow cursor-pointer"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                CSV ({totalLeadsCount})
              </button>
            </div>
          </div>

          {/* Nav Tabs */}
          <div className="flex items-center gap-1 bg-slate-950/80 p-1 rounded-xl border border-slate-800/80 w-full md:w-auto overflow-x-auto">
            <button
              onClick={() => setActiveTab('miner')}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium transition-all whitespace-nowrap cursor-pointer ${
                activeTab === 'miner'
                  ? 'bg-gradient-to-r from-amber-500/20 to-emerald-500/20 text-white border border-amber-500/40 shadow-sm font-semibold'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
              }`}
            >
              <MapPin className="w-3.5 h-3.5 text-amber-400" />
              <span>1. Rodadas &amp; Busca</span>
              <span className="bg-slate-800 text-slate-300 text-[10px] px-1.5 py-0.2 rounded-full font-mono">
                {totalLeadsCount}
              </span>
            </button>

            <button
              onClick={() => setActiveTab('pagespeed')}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium transition-all whitespace-nowrap cursor-pointer ${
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
              onClick={() => setActiveTab('opportunities')}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium transition-all whitespace-nowrap cursor-pointer ${
                activeTab === 'opportunities'
                  ? 'bg-gradient-to-r from-amber-500/20 to-orange-500/20 text-white border border-amber-500/40 shadow-sm font-semibold'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
              }`}
            >
              <Award className="w-3.5 h-3.5 text-amber-400" />
              <span>3. Oportunidades (Top 10)</span>
              {topOpportunitiesCount > 0 && (
                <span className="bg-amber-950 text-amber-300 text-[10px] px-1.5 py-0.2 rounded-full font-mono border border-amber-500/30">
                  {topOpportunitiesCount}
                </span>
              )}
            </button>

            <button
              onClick={() => setActiveTab('landing_pages')}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium transition-all whitespace-nowrap cursor-pointer ${
                activeTab === 'landing_pages'
                  ? 'bg-gradient-to-r from-indigo-500/20 to-purple-500/20 text-white border border-indigo-500/40 shadow-sm font-semibold'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
              }`}
            >
              <LayoutTemplate className="w-3.5 h-3.5 text-indigo-400" />
              <span>4. Prévia &amp; Modelos</span>
              {generatedLPsCount > 0 && (
                <span className="bg-indigo-950 text-indigo-300 text-[10px] px-1.5 py-0.2 rounded-full font-mono border border-indigo-500/30">
                  {generatedLPsCount}
                </span>
              )}
            </button>

            <button
              onClick={() => setActiveTab('proposals')}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium transition-all whitespace-nowrap cursor-pointer ${
                activeTab === 'proposals'
                  ? 'bg-gradient-to-r from-pink-500/20 to-amber-500/20 text-white border border-pink-500/40 shadow-sm font-semibold'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/50'
              }`}
            >
              <Building2 className="w-3.5 h-3.5 text-pink-400" />
              <span>5. Funil &amp; Receita</span>
            </button>
          </div>

          {/* Header Action Buttons */}
          <div className="hidden md:flex items-center gap-2.5">
            {selectedLeadTitle && (
              <div className="text-right hidden xl:block">
                <span className="text-[11px] text-slate-400 block">Prospect em foco:</span>
                <span className="text-xs font-semibold text-amber-300 truncate max-w-[140px] block">
                  {selectedLeadTitle}
                </span>
              </div>
            )}
            <button
              type="button"
              onClick={onOpenCloudAndBackup}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-semibold transition cursor-pointer ${syncVisual.cls}`}
              title={userEmail ? `Autenticado como ${userEmail}` : 'Gerenciar conta Google, migração e backup JSON'}
            >
              {syncVisual.icon}
              <span>{syncVisual.label}</span>
            </button>
            <button
              onClick={onExportCSV}
              disabled={totalLeadsCount === 0}
              className="flex items-center gap-2 px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white text-xs font-semibold shadow-md shadow-emerald-900/30 transition cursor-pointer"
              title="Exportar base consolidada (1 linha por lead)"
            >
              <FileSpreadsheet className="w-4 h-4" />
              CSV ({totalLeadsCount})
            </button>
          </div>
        </div>
      </div>
    </header>
  );
};
