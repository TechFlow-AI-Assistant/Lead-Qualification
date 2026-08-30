import React, { useState } from 'react';
import { 
  Bot, 
  X, 
  Copy, 
  Check, 
  Sparkles, 
  Code2, 
  Terminal, 
  Layers, 
  Zap, 
  ExternalLink,
  ShieldCheck,
  Cpu,
  RefreshCw,
  FileCode,
  CheckCircle2
} from 'lucide-react';
import confetti from 'canvas-confetti';

interface TechFlowChatModalProps {
  isOpen: boolean;
  onClose: () => void;
  snippet: string;
  onSaveSnippet: (snippet: string) => void;
  leadName?: string;
  leadCity?: string;
}

export const TechFlowChatModal: React.FC<TechFlowChatModalProps> = ({
  isOpen,
  onClose,
  snippet,
  onSaveSnippet,
  leadName = "Empresa Exemplo",
  leadCity = "Sua Cidade"
}) => {
  const [draftSnippet, setDraftSnippet] = useState<string>(snippet);
  const [copiedTemplate, setCopiedTemplate] = useState<boolean>(false);
  const [copiedRegex, setCopiedRegex] = useState<boolean>(false);
  const [copiedScript, setCopiedScript] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<'config' | 'automation' | 'preview'>('config');

  if (!isOpen) return null;

  const defaultSnippetExample = `<script 
  src="https://techflow.cloud/chat-widget.js" 
  data-agent-id="tf_agent_live_9981" 
  data-lead-name="${leadName}" 
  data-lead-city="${leadCity}" 
  async
></script>`;

  const fullBlockTemplate = `<!-- <<começa aqui>> -->
${draftSnippet.trim() ? draftSnippet.trim() : defaultSnippetExample}
<!-- <<termina aqui>> -->`;

  const handleSave = () => {
    onSaveSnippet(draftSnippet);
    try {
      confetti({ particleCount: 35, spread: 60, origin: { y: 0.7 } });
    } catch {}
    onClose();
  };

  const handleCopyTemplate = () => {
    navigator.clipboard.writeText(fullBlockTemplate);
    setCopiedTemplate(true);
    setTimeout(() => setCopiedTemplate(false), 2500);
  };

  const handleCopyRegex = () => {
    const regexPattern = `/<!-- <<começa aqui>> -->[\\s\\S]*?<!-- <<termina aqui>> -->/g`;
    navigator.clipboard.writeText(regexPattern);
    setCopiedRegex(true);
    setTimeout(() => setCopiedRegex(false), 2500);
  };

  const handleUseDefaultTemplate = () => {
    setDraftSnippet(defaultSnippetExample);
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/85 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto">
      <div className="relative w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-3xl shadow-2xl overflow-hidden my-8 animate-in fade-in zoom-in-95 duration-200">
        
        {/* Header with TechFlow Gradient */}
        <div className="bg-gradient-to-r from-purple-900/90 via-indigo-900/90 to-slate-900 p-6 border-b border-purple-500/30 flex items-start justify-between">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-purple-500/20 border border-purple-400/40 text-purple-300 flex items-center justify-center shadow-lg shadow-purple-900/40">
              <Bot className="w-6 h-6 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-bold text-white tracking-tight">
                  Integração Chat IA (TechFlow.cloud)
                </h3>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-500/20 text-purple-300 border border-purple-400/30">
                  Pronto para Automação
                </span>
              </div>
              <p className="text-xs text-purple-200/80 mt-0.5">
                Área pré-demarcada com <code className="bg-purple-950 px-1 py-0.5 rounded text-amber-300 font-mono font-bold">&lt;&lt;começa aqui&gt;&gt;</code> e <code className="bg-purple-950 px-1 py-0.5 rounded text-amber-300 font-mono font-bold">&lt;&lt;termina aqui&gt;&gt;</code>.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white bg-slate-800/80 hover:bg-slate-800 rounded-xl border border-slate-700 transition cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex items-center gap-2 px-6 pt-4 border-b border-slate-800 bg-slate-950/50 text-xs">
          <button
            onClick={() => setActiveTab('config')}
            className={`pb-3 px-3 font-bold border-b-2 transition cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'config'
                ? 'border-purple-500 text-purple-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Code2 className="w-3.5 h-3.5" />
            <span>Configuração do Snippet</span>
          </button>

          <button
            onClick={() => setActiveTab('automation')}
            className={`pb-3 px-3 font-bold border-b-2 transition cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'automation'
                ? 'border-purple-500 text-purple-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Terminal className="w-3.5 h-3.5" />
            <span>Como Automatizar (n8n / Make / Python)</span>
          </button>

          <button
            onClick={() => setActiveTab('preview')}
            className={`pb-3 px-3 font-bold border-b-2 transition cursor-pointer flex items-center gap-1.5 ${
              activeTab === 'preview'
                ? 'border-purple-500 text-purple-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>Estrutura no HTML</span>
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 space-y-5 max-h-[60vh] overflow-y-auto">
          
          {activeTab === 'config' && (
            <div className="space-y-4">
              
              {/* How it works banner */}
              <div className="p-4 rounded-2xl bg-purple-950/40 border border-purple-500/30 space-y-2">
                <div className="flex items-center gap-2 text-purple-300 font-bold text-xs">
                  <Sparkles className="w-4 h-4 text-purple-400" />
                  <span>Como funciona a inserção do seu Chatbot:</span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Em todas as páginas UAU geradas, inserimos automaticamente uma tag delimitadora no final do arquivo HTML:
                </p>
                <div className="bg-slate-950 rounded-xl p-3 font-mono text-[11px] text-slate-300 border border-slate-800 space-y-1">
                  <div className="text-amber-400">&lt;!-- &lt;&lt;começa aqui&gt;&gt; --&gt;</div>
                  <div className="text-purple-300 pl-4">/* Script do seu Chat TechFlow.cloud fica aqui */</div>
                  <div className="text-amber-400">&lt;!-- &lt;&lt;termina aqui&gt;&gt; --&gt;</div>
                </div>
              </div>

              {/* Textarea for pasting real TechFlow snippet */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <label className="font-bold text-slate-200 flex items-center gap-1.5">
                    <span>Cole abaixo o script / snippet do seu TechFlow.cloud:</span>
                  </label>
                  <button
                    onClick={handleUseDefaultTemplate}
                    className="text-purple-400 hover:text-purple-300 text-[11px] font-semibold underline cursor-pointer"
                  >
                    Usar exemplo padrão
                  </button>
                </div>

                <textarea
                  value={draftSnippet}
                  onChange={(e) => setDraftSnippet(e.target.value)}
                  placeholder={`<script src="https://techflow.cloud/widget.js" data-chat-id="SEU_ID_DO_AGENTE" async></script>`}
                  rows={5}
                  className="w-full bg-slate-950 border border-slate-800 focus:border-purple-500 focus:ring-1 focus:ring-purple-500 rounded-2xl p-4 font-mono text-xs text-purple-200 placeholder-slate-600 outline-none transition"
                />
                <p className="text-[11px] text-slate-400">
                  💡 Se preenchido, este script será automaticamente injetado no <strong>Download HTML</strong>, no pacote <strong>.ZIP</strong> e no botão <strong>Copiar HTML</strong>.
                </p>
              </div>

            </div>
          )}

          {activeTab === 'automation' && (
            <div className="space-y-4 text-xs">
              
              <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-2">
                <h4 className="font-bold text-white flex items-center gap-2">
                  <Cpu className="w-4 h-4 text-emerald-400" />
                  <span>Automação via n8n, Make.com ou Python</span>
                </h4>
                <p className="text-slate-300 leading-relaxed">
                  Para injetar dinamicamente o ID de cada cliente no script ao minerar leads, use a substituição de string ou regex procurando exatamente pelos marcadores:
                </p>
              </div>

              {/* Code Snippet: Python / Node.js */}
              <div className="space-y-2">
                <div className="flex items-center justify-between text-slate-400 font-mono text-[11px]">
                  <span>Exemplo em JavaScript / Node.js (n8n Code Node):</span>
                  <button
                    onClick={handleCopyRegex}
                    className="text-purple-400 hover:text-purple-300 font-sans font-bold flex items-center gap-1 cursor-pointer"
                  >
                    {copiedRegex ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedRegex ? 'Copiado!' : 'Copiar Regex'}</span>
                  </button>
                </div>

                <pre className="bg-slate-950 p-4 rounded-2xl border border-slate-800 font-mono text-[11px] text-slate-300 overflow-x-auto leading-relaxed">
{`// 1. Script específico do chatbot para o lead atual
const chatScript = \`<script 
  src="https://techflow.cloud/chat-widget.js" 
  data-agent-id="\${lead.techflow_agent_id}" 
  async
></script>\`;

// 2. Substitui tudo entre <<começa aqui>> e <<termina aqui>>
const htmlComChat = htmlOriginal.replace(
  /<!-- <<começa aqui>> -->[\\s\\S]*?<!-- <<termina aqui>> -->/g,
  \`<!-- <<começa aqui>> -->\\n\${chatScript}\\n<!-- <<termina aqui>> -->\`
);`}
                </pre>
              </div>

              {/* Python Example */}
              <div className="space-y-2">
                <div className="text-slate-400 font-mono text-[11px]">
                  <span>Exemplo em Python:</span>
                </div>
                <pre className="bg-slate-950 p-4 rounded-2xl border border-slate-800 font-mono text-[11px] text-slate-300 overflow-x-auto leading-relaxed">
{`import re

pattern = r"<!-- <<começa aqui>> -->[\\s\\S]*?<!-- <<termina aqui>> -->"
replacement = f"<!-- <<começa aqui>> -->\\n{custom_techflow_script}\\n<!-- <<termina aqui>> -->"

final_html = re.sub(pattern, replacement, html_content)`}
                </pre>
              </div>

            </div>
          )}

          {activeTab === 'preview' && (
            <div className="space-y-4 text-xs">
              <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-white">Visualização exata do bloco gerado no HTML:</span>
                  <button
                    onClick={handleCopyTemplate}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-600/30 hover:bg-purple-600/50 text-purple-300 text-xs font-bold border border-purple-500/40 transition cursor-pointer"
                  >
                    {copiedTemplate ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                    <span>{copiedTemplate ? 'Copiado!' : 'Copiar Bloco'}</span>
                  </button>
                </div>

                <pre className="bg-slate-900 p-4 rounded-2xl border border-purple-500/30 font-mono text-[11px] text-purple-200 overflow-x-auto leading-relaxed whitespace-pre-wrap">
{fullBlockTemplate}
                </pre>
              </div>
            </div>
          )}

        </div>

        {/* Footer Actions */}
        <div className="p-5 bg-slate-950 border-t border-slate-800 flex items-center justify-between gap-3">
          <button
            onClick={() => setDraftSnippet('')}
            className="text-xs text-slate-500 hover:text-slate-300 underline cursor-pointer"
          >
            Limpar Snippet
          </button>

          <div className="flex items-center gap-2">
            <button
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition cursor-pointer"
            >
              Cancelar
            </button>

            <button
              onClick={handleSave}
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-purple-600 via-indigo-600 to-purple-500 hover:opacity-90 text-white font-bold text-xs shadow-lg shadow-purple-900/30 transition cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Salvar Snippet TechFlow</span>
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
