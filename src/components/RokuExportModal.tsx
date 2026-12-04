import React, { useState, useEffect } from 'react';
import {
  X,
  Download,
  Copy,
  Check,
  Tv,
  Heart,
  Filter,
  Globe,
  RefreshCw,
  Link2,
} from 'lucide-react';
import { Channel, GroupingMode } from '../types/channel';
import {
  downloadM3UFile,
  generateM3UContent,
  PLAYLIST_URLS,
} from '../utils/m3uParser';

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
  const [iboLinks, setIboLinks] = useState<{
    worldByCountryUrl?: string;
    brasilCompleteUrl?: string;
    loading: boolean;
    error?: string;
  }>({ loading: false });

  const [customPublicUrl, setCustomPublicUrl] = useState<string | null>(null);
  const [isPublishingCustom, setIsPublishingCustom] = useState(false);

  const fetchIboLinks = async () => {
    setIboLinks((prev) => ({ ...prev, loading: true, error: undefined }));
    try {
      const res = await fetch('/api/ibo-links');
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erro ao gerar links');
      setIboLinks({
        worldByCountryUrl: data.worldByCountryUrl,
        brasilCompleteUrl: data.brasilCompleteUrl,
        loading: false,
      });
    } catch (err) {
      setIboLinks({
        loading: false,
        error:
          err instanceof Error
            ? err.message
            : 'Falha ao gerar links públicos para IBO Player',
      });
    }
  };

  useEffect(() => {
    if (isOpen && !iboLinks.worldByCountryUrl && !iboLinks.loading) {
      fetchIboLinks();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleCopyUrl = (url: string, key: string) => {
    navigator.clipboard.writeText(url).then(() => {
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 2500);
    });
  };

  const handlePublishSelectionToIbo = async (channelsToPublish: Channel[]) => {
    if (channelsToPublish.length === 0) return;
    setIsPublishingCustom(true);
    setCustomPublicUrl(null);
    try {
      const m3uContent = generateM3UContent(
        channelsToPublish.slice(0, 2200),
        exportGroupBy
      );
      const res = await fetch('/api/publish-custom-ibo', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ m3uContent }),
      });
      const data = await res.json();
      if (data.url) {
        setCustomPublicUrl(data.url);
      }
    } catch {
      // Ignore error
    } finally {
      setIsPublishingCustom(false);
    }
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
                Links Públicos para IBO Player & Roku TV
              </h2>
              <p className="text-xs text-slate-400">
                URLs públicas curtas sem bloqueio de login e otimizadas para a memória da Roku TV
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
          {/* Option 1: Direct Unauthenticated Public URLs for IBO Player */}
          <div>
            <div className="flex items-center justify-between gap-2 mb-2">
              <h3 className="text-sm font-display font-semibold text-white">
                1. Links Públicos Diretos para IBO Player (Roku TV / Smart TV)
              </h3>
              <button
                type="button"
                onClick={fetchIboLinks}
                disabled={iboLinks.loading}
                className="inline-flex items-center gap-1 text-xs text-[#F43F5E] hover:underline cursor-pointer"
              >
                <RefreshCw
                  className={`w-3 h-3 ${iboLinks.loading ? 'animate-spin' : ''}`}
                />
                Atualizar Links
              </button>
            </div>
            <p className="text-xs text-slate-400 mb-3.5 leading-relaxed">
              O IBO Player na Roku TV não aceita links privados (<code className="text-slate-300">ais-pre...</code>) nem listas gigantes acima de 3MB (<code className="text-slate-300">index.country.m3u</code>). Use os <strong>links públicos curtos abaixo</strong>, criados especialmente no tamanho que o IBO Player carrega rápido:
            </p>

            {iboLinks.loading ? (
              <div className="p-5 rounded-xl bg-[#141923] border border-[#222A3A] flex items-center justify-center gap-3 text-xs text-slate-300">
                <div className="w-4 h-4 border-2 border-[#E11D48] border-t-transparent rounded-full animate-spin" />
                Gerando URLs públicas compatíveis com IBO Player...
              </div>
            ) : (
              <div className="space-y-2.5">
                {/* 1. World by Country IBO Link */}
                {iboLinks.worldByCountryUrl && (
                  <div className="p-3.5 rounded-xl bg-[#161D2B] border border-[#E11D48]/60 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3">
                    <div className="min-w-0">
                      <span className="text-xs font-semibold text-white block">
                        Super Lista Mundial Verificada por Países (1.153 Canais 100% Online — Formato IBO Player Pro)
                      </span>
                      <code className="text-xs font-mono text-[#F43F5E] truncate block mt-0.5">
                        {iboLinks.worldByCountryUrl}
                      </code>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        handleCopyUrl(
                          iboLinks.worldByCountryUrl!,
                          'iboWorld'
                        )
                      }
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold bg-[#E11D48] hover:bg-[#BE123C] text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {copiedKey === 'iboWorld' ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          Copiado!
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          Copiar Link IBO
                        </>
                      )}
                    </button>
                  </div>
                )}

                {/* 2. Brasil Completo Verificado (318 Canais 100% Online) */}
                {iboLinks.brasilCompleteUrl && (
                  <div className="p-3.5 rounded-xl bg-[#141923] border border-emerald-500/40 flex flex-wrap sm:flex-nowrap items-center justify-between gap-3">
                    <div className="min-w-0">
                      <span className="text-xs font-semibold text-white block">
                        Super Lista Brasil Verificada (318 Canais 100% Online: TV Aberta + Pluto TV + Samsung TV Plus)
                      </span>
                      <code className="text-xs font-mono text-emerald-400 truncate block mt-0.5">
                        {iboLinks.brasilCompleteUrl}
                      </code>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        handleCopyUrl(
                          iboLinks.brasilCompleteUrl!,
                          'iboBrasil'
                        )
                      }
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-[#1C2333] hover:bg-[#252E42] text-slate-200 border border-[#2D384F] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      {copiedKey === 'iboBrasil' ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                          Copiado!
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          Copiar Brasil IBO
                        </>
                      )}
                    </button>
                  </div>
                )}

                {/* 3. Idioma Português Oficial (Brasil + Portugal - GitHub Pages 110 KB) */}
                <div className="p-3.5 rounded-xl bg-[#141923] border border-[#222A3A] flex flex-wrap sm:flex-nowrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <span className="text-xs font-semibold text-white block">
                      Lista Oficial em Português (Brasil + Portugal — GitHub Direto 110 KB)
                    </span>
                    <code className="text-[11px] font-mono text-slate-300 truncate block mt-0.5">
                      https://iptv-org.github.io/iptv/languages/por.m3u
                    </code>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      handleCopyUrl(
                        'https://iptv-org.github.io/iptv/languages/por.m3u',
                        'porGit'
                      )
                    }
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-[#1C2333] hover:bg-[#252E42] text-slate-200 border border-[#2D384F] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    {copiedKey === 'porGit' ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        Copiado!
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        Copiar Link
                      </>
                    )}
                  </button>
                </div>

                {/* 4. Free-TV Global HD (GitHub Raw - ~580KB, Divided by Countries) */}
                <div className="p-3.5 rounded-xl bg-[#141923] border border-[#222A3A] flex flex-wrap sm:flex-nowrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <span className="text-xs font-semibold text-white block">
                      Lista Mundial Free-TV HD por Países (GitHub Direto — 580 KB)
                    </span>
                    <code className="text-[11px] font-mono text-slate-400 truncate block mt-0.5">
                      {PLAYLIST_URLS.freetv}
                    </code>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      handleCopyUrl(PLAYLIST_URLS.freetv, 'freetv')
                    }
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium bg-[#1C2333] hover:bg-[#252E42] text-slate-200 border border-[#2D384F] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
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
              </div>
            )}
          </div>

          {/* Option 2: Create a Custom Public Link or Download File */}
          <div className="pt-4 border-t border-[#1E2636]">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
              <div>
                <h3 className="text-sm font-display font-semibold text-white">
                  2. Gerar Link Público ou Baixar Arquivo .M3U Personalizado
                </h3>
                <p className="text-xs text-slate-400">
                  Escolha como dividir as pastas na sua Roku TV:
                </p>
              </div>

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

            {customPublicUrl && (
              <div className="mb-4 p-3.5 rounded-xl bg-emerald-500/10 border border-emerald-500/40 flex flex-wrap items-center justify-between gap-3">
                <div className="min-w-0">
                  <span className="text-xs font-semibold text-emerald-300 block">
                    Seu Link Público Personalizado para o IBO Player está pronto:
                  </span>
                  <code className="text-xs font-mono text-white truncate block mt-0.5">
                    {customPublicUrl}
                  </code>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopyUrl(customPublicUrl, 'customIbo')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer"
                >
                  {copiedKey === 'customIbo' ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      Copiado!
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      Copiar Link
                    </>
                  )}
                </button>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {/* Generate Public URL for Current Filter */}
              <button
                type="button"
                disabled={filteredChannels.length === 0 || isPublishingCustom}
                onClick={() => handlePublishSelectionToIbo(filteredChannels)}
                className="flex flex-col justify-between p-4 rounded-xl bg-[#161D2B] border border-[#2C3852] hover:border-[#E11D48] disabled:opacity-40 text-left transition-all cursor-pointer"
              >
                <div>
                  <div className="flex items-center justify-between text-[#F43F5E] mb-2">
                    <Link2 className="w-4 h-4" />
                    <span className="text-[10px] font-semibold uppercase">
                      IBO Player URL
                    </span>
                  </div>
                  <p className="text-xs font-semibold text-white mb-0.5 truncate">
                    Gerar Link: {selectedGroup}
                  </p>
                  <p className="text-[11px] text-slate-400 font-mono tabular-nums">
                    {filteredChannels.length} canais
                  </p>
                </div>
                <span className="mt-3 text-[11px] font-semibold text-[#F43F5E]">
                  {isPublishingCustom
                    ? 'Gerando link...'
                    : 'Criar URL pública curta'}
                </span>
              </button>

              {/* Download Current Filter M3U File */}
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
                    Baixar Arquivo: {selectedGroup}
                  </p>
                  <p className="text-[11px] text-slate-400 font-mono tabular-nums">
                    {filteredChannels.length} canais (.m3u)
                  </p>
                </div>
                <span className="mt-3 text-[11px] font-medium text-emerald-400 truncate">
                  Para Pen Drive / Upload
                </span>
              </button>

              {/* Favorites Public Link or Download */}
              <button
                type="button"
                disabled={favoriteChannels.length === 0 || isPublishingCustom}
                onClick={() => handlePublishSelectionToIbo(favoriteChannels)}
                className="flex flex-col justify-between p-4 rounded-xl bg-[#141A26] border border-[#242E42] hover:border-[#E11D48] disabled:opacity-40 text-left transition-all cursor-pointer disabled:cursor-not-allowed"
              >
                <div>
                  <div className="flex items-center justify-between text-sky-400 mb-2">
                    <Heart className="w-4 h-4 fill-current" />
                    <Link2 className="w-4 h-4" />
                  </div>
                  <p className="text-xs font-semibold text-white mb-0.5">
                    Link dos Meus Favoritos
                  </p>
                  <p className="text-[11px] text-slate-400">
                    {favoriteChannels.length > 0
                      ? `${favoriteChannels.length} canais salvos`
                      : 'Favorite canais primeiro'}
                  </p>
                </div>
                <span className="mt-3 text-[11px] font-medium text-sky-400">
                  Gerar URL para IBO Player
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
