import React, { useState } from 'react';
import {
  X,
  Download,
  Copy,
  Check,
  Tv,
  Heart,
  Filter,
  Globe,
  Usb,
  Smartphone,
} from 'lucide-react';
import { Channel, GroupingMode } from '../types/channel';
import { downloadM3UFile, PLAYLIST_URLS } from '../utils/m3uParser';

interface RokuExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  filteredChannels: Channel[];
  favoriteChannels: Channel[];
  allCurrentChannels: Channel[];
  selectedGroup: string;
  sourceLabel: string;
}

export const RokuExportModal: React.FC<RokuExportModalProps> = ({
  isOpen,
  onClose,
  filteredChannels,
  favoriteChannels,
  allCurrentChannels,
  selectedGroup,
  sourceLabel,
}) => {
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [exportGroupBy, setExportGroupBy] = useState<GroupingMode>('country');

  if (!isOpen) return null;

  const handleCopyUrl = (url: string, key: string) => {
    navigator.clipboard.writeText(url).then(() => {
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2500);
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="bg-[#0F131C] border border-[#222B3D] rounded-2xl max-w-2xl w-full overflow-hidden shadow-2xl my-8"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="flex items-center justify-between gap-4 px-6 py-4 border-b border-[#1E2636] bg-[#0B0E15]">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-[#E11D48] flex items-center justify-center text-white">
              <Tv className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base sm:text-lg font-display font-bold text-white">
                Gerador de Lista M3U para Roku TV (Dividida por Países)
              </h2>
              <p className="text-xs text-slate-400">
                Baixe todos os portais unidos e organizados por país em um único arquivo .M3U
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-[#19202E] transition-colors cursor-pointer"
            aria-label="Fechar modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-6 max-h-[80vh] overflow-y-auto">
          {/* Option 1: Download Customized M3U Files */}
          <div>
            <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
              <div>
                <h3 className="text-sm font-display font-semibold text-white">
                  1. Baixar Arquivo .M3U Unificado
                </h3>
                <p className="text-xs text-slate-400">
                  O arquivo já coloca Brasil e Portugal no topo e agrupa cada canal pelo seu país.
                </p>
              </div>

              {/* Grouping Switcher for Exported File */}
              <div className="flex items-center p-1 bg-[#141A26] border border-[#242E42] rounded-xl text-xs">
                <button
                  type="button"
                  onClick={() => setExportGroupBy('country')}
                  className={`px-3 py-1 rounded-lg font-medium transition-colors cursor-pointer ${
                    exportGroupBy === 'country'
                      ? 'bg-[#E11D48] text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Dividir por Países
                </button>
                <button
                  type="button"
                  onClick={() => setExportGroupBy('category')}
                  className={`px-3 py-1 rounded-lg font-medium transition-colors cursor-pointer ${
                    exportGroupBy === 'category'
                      ? 'bg-[#E11D48] text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  Por Categorias
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {/* Complete Unified Multi-Portal List by Country */}
              <button
                type="button"
                disabled={allCurrentChannels.length === 0}
                onClick={() =>
                  downloadM3UFile(
                    allCurrentChannels,
                    `melhorestv-mundial-por-${exportGroupBy === 'country' ? 'paises' : 'categorias'}.m3u`,
                    exportGroupBy
                  )
                }
                className="flex flex-col justify-between p-4 rounded-xl bg-[#161D2B] border-2 border-[#E11D48]/70 hover:border-[#E11D48] disabled:opacity-40 text-left transition-all cursor-pointer"
              >
                <div>
                  <div className="flex items-center justify-between text-[#F43F5E] mb-2">
                    <Globe className="w-4 h-4" />
                    <Download className="w-4 h-4" />
                  </div>
                  <p className="text-xs font-semibold text-white mb-0.5">
                    Super Lista Completa ({sourceLabel})
                  </p>
                  <p className="text-[11px] text-slate-300 font-mono tabular-nums">
                    {allCurrentChannels.length} canais unidos
                  </p>
                </div>
                <span className="mt-3 text-[11px] font-semibold text-[#F43F5E]">
                  Baixar todos por {exportGroupBy === 'country' ? 'País' : 'Categoria'} (.m3u)
                </span>
              </button>

              {/* Current Selected Country / Filter M3U */}
              <button
                type="button"
                disabled={filteredChannels.length === 0}
                onClick={() =>
                  downloadM3UFile(
                    filteredChannels,
                    `melhorestv-${selectedGroup.toLowerCase().replace(/\s+/g, '-')}.m3u`,
                    exportGroupBy
                  )
                }
                className="flex flex-col justify-between p-4 rounded-xl bg-[#141A26] border border-[#242E42] hover:border-[#E11D48] disabled:opacity-40 text-left transition-all cursor-pointer"
              >
                <div>
                  <div className="flex items-center justify-between text-emerald-400 mb-2">
                    <Filter className="w-4 h-4" />
                    <Download className="w-4 h-4" />
                  </div>
                  <p className="text-xs font-semibold text-white mb-0.5 truncate">
                    Recorte: {selectedGroup}
                  </p>
                  <p className="text-[11px] text-slate-400 font-mono tabular-nums">
                    {filteredChannels.length} canais
                  </p>
                </div>
                <span className="mt-3 text-[11px] font-medium text-emerald-400 truncate">
                  Baixar apenas {selectedGroup}
                </span>
              </button>

              {/* Favorites M3U */}
              <button
                type="button"
                disabled={favoriteChannels.length === 0}
                onClick={() =>
                  downloadM3UFile(
                    favoriteChannels,
                    'melhorestv-meus-favoritos.m3u',
                    exportGroupBy
                  )
                }
                className="flex flex-col justify-between p-4 rounded-xl bg-[#141A26] border border-[#242E42] hover:border-[#E11D48] disabled:opacity-40 disabled:hover:border-[#242E42] text-left transition-all cursor-pointer disabled:cursor-not-allowed"
              >
                <div>
                  <div className="flex items-center justify-between text-sky-400 mb-2">
                    <Heart className="w-4 h-4 fill-current" />
                    <Download className="w-4 h-4" />
                  </div>
                  <p className="text-xs font-semibold text-white mb-0.5">
                    Meus Favoritos
                  </p>
                  <p className="text-[11px] text-slate-400">
                    {favoriteChannels.length > 0
                      ? `${favoriteChannels.length} canais salvos`
                      : 'Favorite canais primeiro'}
                  </p>
                </div>
                <span className="mt-3 text-[11px] font-medium text-sky-400">
                  melhorestv-favoritos.m3u
                </span>
              </button>
            </div>
          </div>

          {/* Option 2: Direct URL for Roku TV IPTV Apps */}
          <div className="pt-4 border-t border-[#1E2636]">
            <h3 className="text-sm font-display font-semibold text-white mb-1">
              2. Links Diretos (URL M3U) Divididos por Países para Roku TV
            </h3>
            <p className="text-xs text-slate-400 mb-3.5">
              Se você preferir digitar uma <strong>URL direta</strong> no aplicativo da sua Roku TV (sem usar Pen Drive):
            </p>

            <div className="space-y-2.5">
              <div className="p-3 rounded-xl bg-[#141923] border border-[#222A3A] flex flex-wrap sm:flex-nowrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <span className="text-xs font-semibold text-white block">
                    Lista Mundial Completa Dividida por Países (IPTV-Org Country Index)
                  </span>
                  <code className="text-[11px] font-mono text-slate-400 truncate block">
                    {PLAYLIST_URLS.countryIndex}
                  </code>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    handleCopyUrl(PLAYLIST_URLS.countryIndex, 'countryIndex')
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-[#E11D48] hover:bg-[#BE123C] text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {copiedKey === 'countryIndex' ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      Copiado!
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      Copiar URL por Países
                    </>
                  )}
                </button>
              </div>

              <div className="p-3 rounded-xl bg-[#141923] border border-[#222A3A] flex flex-wrap sm:flex-nowrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <span className="text-xs font-semibold text-white block">
                    Portal Free-TV Global HD (Dividido por Países)
                  </span>
                  <code className="text-[11px] font-mono text-slate-400 truncate block">
                    {PLAYLIST_URLS.freetv}
                  </code>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopyUrl(PLAYLIST_URLS.freetv, 'freetv')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-[#1C2333] hover:bg-[#252E42] text-slate-200 border border-[#2D384F] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {copiedKey === 'freetv' ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      Copiado!
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      Copiar Free-TV
                    </>
                  )}
                </button>
              </div>

              <div className="p-3 rounded-xl bg-[#141923] border border-[#222A3A] flex flex-wrap sm:flex-nowrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <span className="text-xs font-semibold text-white block">
                    Lista Somente Brasil (Mais leve e rápida para Roku TV)
                  </span>
                  <code className="text-[11px] font-mono text-slate-400 truncate block">
                    {PLAYLIST_URLS.br}
                  </code>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopyUrl(PLAYLIST_URLS.br, 'br')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-[#1C2333] hover:bg-[#252E42] text-slate-200 border border-[#2D384F] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {copiedKey === 'br' ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      Copiado!
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      Copiar URL Brasil
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* Step-by-Step Guide for Roku TV */}
          <div className="pt-4 border-t border-[#1E2636] grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-[#121620] border border-[#1E2534]">
              <div className="flex items-center gap-2 text-xs font-semibold text-white mb-2">
                <Smartphone className="w-4 h-4 text-[#F43F5E]" />
                <span>Como usar todos os portais juntos na Roku</span>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                Clique no primeiro botão acima (
                <strong className="text-slate-200">
                  Super Lista Completa
                </strong>
                ). Ele junta automaticamente os canais da{' '}
                <strong className="text-slate-200">
                  IPTV-Org + Free-TV + FreeIPTV
                </strong>{' '}
                em um único arquivo <code className="text-slate-200">.m3u</code> já separado em pastas por país (<code className="text-slate-200">group-title="Brasil"</code>, <code className="text-slate-200">group-title="Estados Unidos"</code>, etc.).
              </p>
            </div>

            <div className="p-4 rounded-xl bg-[#121620] border border-[#1E2534]">
              <div className="flex items-center gap-2 text-xs font-semibold text-white mb-2">
                <Usb className="w-4 h-4 text-emerald-400" />
                <span>Abrir via Pen Drive ou App IPTV</span>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                Você pode fazer upload desse arquivo <code className="text-slate-200">.m3u</code> no portal web do seu aplicativo na Roku TV (como <em>IBO Player</em>, <em>M3U Playlist Player</em> ou <em>Smart IPTV</em>) ou colocá-lo em um Pen Drive para abrir no <strong>Roku Media Player</strong>.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
