import React, { useEffect, useRef, useState, useCallback } from 'react';
import Hls from 'hls.js';
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  Maximize,
  Minimize,
  Heart,
  AlertTriangle,
  RefreshCw,
  X,
  Radio,
  ShieldCheck,
  SkipForward,
} from 'lucide-react';
import { Channel } from '../types/channel';
import { ChannelLogo } from './ChannelLogo';

interface VideoPlayerProps {
  channel: Channel;
  isFavorite: boolean;
  onToggleFavorite: (channel: Channel) => void;
  onClose: () => void;
  relatedChannels: Channel[];
  onSelectChannel: (channel: Channel) => void;
}

export const VideoPlayer: React.FC<VideoPlayerProps> = ({
  channel,
  isFavorite,
  onToggleFavorite,
  onClose,
  relatedChannels,
  onSelectChannel,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const hlsRef = useRef<Hls | null>(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [usingProxy, setUsingProxy] = useState(false);
  const [volume, setVolume] = useState(0.85);
  const [isMuted, setIsMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [errorState, setErrorState] = useState<{
    hasError: boolean;
    message: string;
    detail: string;
  }>({
    hasError: false,
    message: '',
    detail: '',
  });

  const manifestParsedRef = useRef<boolean>(false);
  const mediaRecoveryCountRef = useRef<number>(0);
  const networkRecoveryCountRef = useRef<number>(0);
  const triedDirectFallbackRef = useRef<boolean>(false);

  const getProxiedUrl = (rawUrl: string) =>
    `${window.location.origin}/api/proxy?url=${encodeURIComponent(rawUrl)}`;

  const initStream = useCallback(
    (useDirectHttps = false) => {
      const video = videoRef.current;
      if (!video) return;

      setIsLoading(true);
      setErrorState({ hasError: false, message: '', detail: '' });
      manifestParsedRef.current = false;
      mediaRecoveryCountRef.current = 0;
      networkRecoveryCountRef.current = 0;

      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }

      // Use our HTTPS proxy by default so we bypass CORS, Mixed Content (HTTP on HTTPS),
      // audio-only variant traps, and bloated DVR playlists. If a CDN blocks datacenter IPs
      // and supports HTTPS CORS directly, we can fall back to direct HTTPS automatically.
      const canUseDirectHttps =
        useDirectHttps && channel.url.startsWith('https://');
      const shouldUseProxy = !canUseDirectHttps;
      setUsingProxy(shouldUseProxy);

      const effectiveStreamUrl = shouldUseProxy
        ? getProxiedUrl(channel.url)
        : channel.url;

      if (Hls.isSupported()) {
        const hls = new Hls({
          enableWorker: false,
          lowLatencyMode: false,
          backBufferLength: 30,
          maxBufferLength: 30,
          manifestLoadingTimeOut: 15000,
          manifestLoadingMaxRetry: 2,
          levelLoadingTimeOut: 15000,
          levelLoadingMaxRetry: 2,
          fragLoadingTimeOut: 15000,
          fragLoadingMaxRetry: 3,
        });

        hlsRef.current = hls;
        hls.loadSource(effectiveStreamUrl);
        hls.attachMedia(video);

        hls.on(Hls.Events.MANIFEST_PARSED, () => {
          manifestParsedRef.current = true;
          setIsLoading(false);
          video.volume = isMuted ? 0 : volume;
          video
            .play()
            .then(() => {
              setIsPlaying(true);
            })
            .catch(() => {
              // If autoplay with sound is blocked by browser policy, start muted
              video.muted = true;
              setIsMuted(true);
              video
                .play()
                .then(() => setIsPlaying(true))
                .catch(() => setIsPlaying(false));
            });
        });

        hls.on(Hls.Events.ERROR, (_event, data) => {
          if (!data.fatal) {
            return;
          }

          if (
            data.type === Hls.ErrorTypes.MEDIA_ERROR &&
            mediaRecoveryCountRef.current < 3
          ) {
            mediaRecoveryCountRef.current += 1;
            hls.recoverMediaError();
            return;
          }

          if (
            data.type === Hls.ErrorTypes.NETWORK_ERROR &&
            manifestParsedRef.current &&
            networkRecoveryCountRef.current < 3
          ) {
            networkRecoveryCountRef.current += 1;
            hls.startLoad();
            return;
          }

          hls.destroy();
          hlsRef.current = null;

          // If proxy failed before manifest parsed and stream is HTTPS, try direct browser connection once
          if (
            shouldUseProxy &&
            channel.url.startsWith('https://') &&
            !triedDirectFallbackRef.current
          ) {
            triedDirectFallbackRef.current = true;
            initStream(true);
            return;
          }

          setIsLoading(false);
          setIsPlaying(false);

          setErrorState({
            hasError: true,
            message:
              'Sinal deste canal está temporariamente fora do ar na emissora.',
            detail:
              'Tentamos conectar via túnel HTTPS seguro e diretamente na emissora, mas o servidor original desta transmissão não respondeu ou exige IP local.',
          });
        });
      } else if (video.canPlayType('application/vnd.apple.mpegurl')) {
        video.src = effectiveStreamUrl;
        video.addEventListener('loadedmetadata', () => {
          setIsLoading(false);
          video
            .play()
            .then(() => setIsPlaying(true))
            .catch(() => setIsPlaying(false));
        });
        video.addEventListener('error', () => {
          setIsLoading(false);
          setErrorState({
            hasError: true,
            message: 'Sinal temporariamente indisponível na emissora.',
            detail:
              'Não foi possível receber pacotes de vídeo deste servidor no momento.',
          });
        });
      } else {
        setIsLoading(false);
        setErrorState({
          hasError: true,
          message: 'Reprodutor HLS não suportado neste navegador.',
          detail:
            'Tente utilizar um navegador atualizado compatível com Media Source Extensions.',
        });
      }
    },
    [channel.url]
  );

  useEffect(() => {
    triedDirectFallbackRef.current = false;
    initStream(false);
    return () => {
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
    };
  }, [initStream]);

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
    };
  }, []);

  const togglePlay = () => {
    const video = videoRef.current;
    if (!video || errorState.hasError) return;
    if (video.paused) {
      video
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => {});
    } else {
      video.pause();
      setIsPlaying(false);
    }
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newVolume = parseFloat(e.target.value);
    setVolume(newVolume);
    setIsMuted(newVolume === 0);
    if (videoRef.current) {
      videoRef.current.volume = newVolume;
      videoRef.current.muted = newVolume === 0;
    }
  };

  const toggleMute = () => {
    const video = videoRef.current;
    if (!video) return;
    if (isMuted) {
      video.muted = false;
      video.volume = volume || 0.7;
      setIsMuted(false);
    } else {
      video.muted = true;
      setIsMuted(true);
    }
  };

  const toggleFullscreen = () => {
    const container = containerRef.current;
    if (!container) return;
    if (!document.fullscreenElement) {
      container.requestFullscreen().catch(() => {});
    } else {
      document.exitFullscreen().catch(() => {});
    }
  };

  return (
    <section
      aria-label="Player de TV Ao Vivo"
      className="mb-8 bg-[#12161F] border border-[#1E2533] rounded-2xl overflow-hidden"
    >
      {/* Top Info Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-3.5 border-b border-[#1E2533] bg-[#0E121A]">
        <div className="flex items-center gap-3.5 min-w-0">
          <ChannelLogo
            logo={channel.logo}
            name={channel.name}
            initials={channel.initials}
            size="sm"
          />
          <div className="min-w-0">
            <div className="flex items-center gap-2.5">
              <h2 className="text-base md:text-lg font-display font-semibold text-white truncate">
                {channel.name}
              </h2>
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#F43F5E] tracking-wide whitespace-nowrap shrink-0">
                <Radio className="w-3.5 h-3.5" />
                AO VIVO
              </span>
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <span>{channel.country}</span>
              <span aria-hidden="true">·</span>
              <span>{channel.group}</span>
              {usingProxy && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 text-emerald-400">
                    <ShieldCheck className="w-3 h-3" />
                    Túnel HTTPS Ativo
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => onToggleFavorite(channel)}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              isFavorite
                ? 'bg-[#E11D48] text-white'
                : 'bg-[#1A202E] text-slate-200 hover:bg-[#232B3D] border border-[#283145]'
            }`}
          >
            <Heart
              className={`w-3.5 h-3.5 ${isFavorite ? 'fill-current' : ''}`}
            />
            {isFavorite ? 'Favoritado' : 'Favoritar'}
          </button>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium bg-[#1A202E] text-slate-300 hover:text-white hover:bg-[#232B3D] border border-[#283145] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            title="Fechar Player"
          >
            <X className="w-3.5 h-3.5" />
            <span>Fechar</span>
          </button>
        </div>
      </div>

      {/* Main Video Stage + Sidebar Recommendations on Wide Screens */}
      <div className="grid grid-cols-1 xl:grid-cols-4">
        <div
          ref={containerRef}
          className="xl:col-span-3 relative bg-black aspect-video max-h-[540px] w-full flex flex-col justify-between overflow-hidden group select-none"
        >
          <video
            ref={videoRef}
            onClick={togglePlay}
            className="w-full h-full object-contain cursor-pointer"
            playsInline
          />

          {/* Loading Spinner Overlay */}
          {isLoading && !errorState.hasError && (
            <div className="absolute inset-0 bg-black/75 flex flex-col items-center justify-center gap-3 z-10">
              <div className="w-10 h-10 border-2 border-[#E11D48] border-t-transparent rounded-full animate-spin" />
              <p className="text-xs font-medium text-slate-300">
                Conectando ao sinal ao vivo de {channel.name}
                {usingProxy ? ' (via Proxy HTTPS)...' : '...'}
              </p>
            </div>
          )}

          {/* Friendly Offline Server Overlay */}
          {errorState.hasError && (
            <div className="absolute inset-0 bg-[#0B0E14]/95 flex flex-col items-center justify-center p-6 text-center z-20">
              <div className="w-12 h-12 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 mb-3">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <h3 className="text-base md:text-lg font-display font-semibold text-white max-w-lg mb-1.5">
                {errorState.message}
              </h3>
              <p className="text-xs md:text-sm text-slate-400 max-w-md mb-5 leading-relaxed">
                {errorState.detail}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => {
                    triedDirectFallbackRef.current = false;
                    initStream(false);
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-[#E11D48] hover:bg-[#BE123C] text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <RefreshCw className="w-3.5 h-3.5" />
                  Tentar Novamente
                </button>
                {relatedChannels.length > 0 && (
                  <button
                    type="button"
                    onClick={() => onSelectChannel(relatedChannels[0])}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-medium bg-[#181E2B] hover:bg-[#222A3B] text-slate-200 border border-[#2A3346] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <SkipForward className="w-3.5 h-3.5" />
                    Próximo Canal ({relatedChannels[0].name})
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Bottom Custom Control Bar */}
          <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-black/90 via-black/60 to-transparent px-4 pt-8 pb-3.5 flex items-center justify-between gap-4 z-10">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={togglePlay}
                disabled={errorState.hasError}
                className="w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 disabled:opacity-40 flex items-center justify-center text-white transition-colors cursor-pointer"
                title={isPlaying ? 'Pausar' : 'Reproduzir'}
              >
                {isPlaying ? (
                  <Pause className="w-4 h-4" />
                ) : (
                  <Play className="w-4 h-4 fill-current" />
                )}
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={toggleMute}
                  className="w-8 h-8 rounded-lg hover:bg-white/10 flex items-center justify-center text-slate-200 transition-colors cursor-pointer"
                  title={isMuted ? 'Ativar som' : 'Silenciar'}
                >
                  {isMuted || volume === 0 ? (
                    <VolumeX className="w-4 h-4 text-rose-400" />
                  ) : (
                    <Volume2 className="w-4 h-4" />
                  )}
                </button>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={isMuted ? 0 : volume}
                  onChange={handleVolumeChange}
                  aria-label="Controle de volume"
                  className="w-20 sm:w-24 accent-[#E11D48] h-1 bg-slate-700 rounded-lg cursor-pointer"
                />
              </div>

              <div className="hidden sm:flex items-center gap-2 pl-2 text-xs text-slate-300">
                <span className="font-semibold text-[#F43F5E]">
                  TRANSMISSÃO DIRETA
                </span>
                <span aria-hidden="true">·</span>
                <span className="truncate max-w-[200px]">{channel.name}</span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  triedDirectFallbackRef.current = false;
                  initStream(false);
                }}
                className="px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-300 hover:text-white hover:bg-white/10 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                title="Recarregar Sinal via Proxy HTTPS"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Recarregar Sinal</span>
              </button>

              <button
                type="button"
                onClick={toggleFullscreen}
                className="w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors cursor-pointer"
                title={isFullscreen ? 'Sair da tela cheia' : 'Tela cheia'}
              >
                {isFullscreen ? (
                  <Minimize className="w-4 h-4" />
                ) : (
                  <Maximize className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Side Strip: Quick Zapping in the Same Country/Category */}
        <div className="xl:col-span-1 border-t xl:border-t-0 xl:border-l border-[#1E2533] bg-[#0F131B] flex flex-col max-h-[320px] xl:max-h-[540px]">
          <div className="px-4 py-3 border-b border-[#1E2533] flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-300 truncate">
              Mais em {channel.group}
            </span>
            <span className="text-xs font-mono tabular-nums text-slate-500 shrink-0">
              {relatedChannels.length} canais
            </span>
          </div>
          <div className="overflow-y-auto divide-y divide-[#181E2A] flex-1">
            {relatedChannels.slice(0, 18).map((rel) => (
              <button
                key={rel.id}
                type="button"
                onClick={() => onSelectChannel(rel)}
                className="w-full px-4 py-2.5 flex items-center gap-3 hover:bg-[#171D29] transition-colors text-left cursor-pointer"
              >
                <ChannelLogo
                  logo={rel.logo}
                  name={rel.name}
                  initials={rel.initials}
                  size="sm"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium text-slate-200 truncate">
                    {rel.name}
                  </p>
                  <p className="text-[11px] text-slate-500 truncate">
                    {rel.country} · {rel.group}
                  </p>
                </div>
              </button>
            ))}
            {relatedChannels.length === 0 && (
              <div className="p-6 text-center text-xs text-slate-500">
                Nenhum outro canal relacionado.
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
