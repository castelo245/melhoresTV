import React, {
  useState,
  useEffect,
  useMemo,
  useCallback,
  useRef,
} from 'react';
import {
  Search,
  Heart,
  Globe,
  Tv,
  X,
  RefreshCw,
  FolderOpen,
  ChevronRight,
  SlidersHorizontal,
  Download,
  Layers,
  PlusCircle,
} from 'lucide-react';
import {
  Channel,
  GroupCount,
  GroupingMode,
  PlaylistSource,
} from './types/channel';
import {
  parseM3U,
  mergeChannelLists,
  PLAYLIST_URLS,
  PLAYLIST_PORTALS,
} from './utils/m3uParser';
import { ChannelCard } from './components/ChannelCard';
import { VideoPlayer } from './components/VideoPlayer';
import { RokuExportModal } from './components/RokuExportModal';

const PAGE_SIZE = 48;
const FAVORITES_STORAGE_KEY = 'cxstream_favorite_channels_v1';

export default function App() {
  // Default to 'mega' (All global portals + original category list + Brazil list combined)
  const [source, setSource] = useState<PlaylistSource>('mega');
  const [groupingMode, setGroupingMode] = useState<GroupingMode>('country');
  const [channelsCache, setChannelsCache] = useState<
    Partial<Record<PlaylistSource, Channel[]>>
  >({});
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [fetchError, setFetchError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedGroup, setSelectedGroup] = useState<string>('Todos');
  const [selectedCategoryPill, setSelectedCategoryPill] =
    useState<string>('Todas');
  const [showOnlyFavorites, setShowOnlyFavorites] = useState<boolean>(false);
  const [activeChannel, setActiveChannel] = useState<Channel | null>(null);
  const [visibleCount, setVisibleCount] = useState<number>(PAGE_SIZE);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState<boolean>(false);
  const [isRokuModalOpen, setIsRokuModalOpen] = useState<boolean>(false);

  // Custom external M3U URL input state
  const [showCustomUrlBar, setShowCustomUrlBar] = useState<boolean>(false);
  const [customUrlInput, setCustomUrlInput] = useState<string>('');
  const [sidebarFilterQuery, setSidebarFilterQuery] = useState<string>('');

  // Store full favorite channel objects in localStorage so favorites persist across list switches
  const [favoritesMap, setFavoritesMap] = useState<Record<string, Channel>>(
    () => {
      try {
        const raw = localStorage.getItem(FAVORITES_STORAGE_KEY);
        if (!raw) return {};
        return JSON.parse(raw);
      } catch {
        return {};
      }
    }
  );

  const mainViewportRef = useRef<HTMLDivElement | null>(null);
  const loadMoreTriggerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(favoritesMap));
    } catch {
      // Ignore storage quota errors
    }
  }, [favoritesMap]);

  const loadPlaylist = useCallback(
    async (
      targetSource: PlaylistSource,
      forceReload = false,
      customM3uUrl?: string
    ) => {
      if (
        !forceReload &&
        channelsCache[targetSource] &&
        targetSource !== 'custom'
      ) {
        setIsLoading(false);
        setFetchError(null);
        return;
      }

      setIsLoading(true);
      setFetchError(null);

      try {
        if (targetSource === 'mega') {
          // First load our pre-verified 100% online #EXTM3U channels (Brasil + Pluto TV + Samsung TV Plus + Portugal + Mundo)
          // so the user never hits dead servers by default.
          const verifiedRes = await fetch('/api/verified-channels');
          if (verifiedRes.ok) {
            const verifiedData = await verifiedRes.json();
            if (
              Array.isArray(verifiedData.channels) &&
              verifiedData.channels.length > 0
            ) {
              setChannelsCache((prev) => ({
                ...prev,
                mega: verifiedData.channels,
                br: verifiedData.channels.filter(
                  (c: Channel) => c.country === 'Brasil'
                ),
              }));
              return;
            }
          }

          // Fallback if /api/verified-channels is unavailable
          const sourcesToFetch: {
            url: string;
            portal: string;
            defaultCountry?: string;
            defaultCategory?: string;
          }[] = [
            {
              url: PLAYLIST_URLS.br,
              portal: 'IPTV-Org Brasil',
              defaultCountry: 'Brasil',
            },
            {
              url: PLAYLIST_URLS.brStreams,
              portal: 'Brasil Direto',
              defaultCountry: 'Brasil',
            },
            {
              url: PLAYLIST_URLS.brPluto,
              portal: 'Pluto TV Brasil',
              defaultCountry: 'Brasil',
              defaultCategory: 'Pluto TV Brasil',
            },
            {
              url: PLAYLIST_URLS.brSamsung,
              portal: 'Samsung TV Plus BR',
              defaultCountry: 'Brasil',
              defaultCategory: 'Samsung TV Plus',
            },
            { url: PLAYLIST_URLS.freetv, portal: 'Free-TV HD' },
          ];

          const responses = await Promise.allSettled(
            sourcesToFetch.map((item) =>
              fetch(item.url).then((r) => (r.ok ? r.text() : ''))
            )
          );

          const parsedLists: Channel[][] = [];
          responses.forEach((res, idx) => {
            if (res.status === 'fulfilled' && res.value) {
              parsedLists.push(
                parseM3U(res.value, {
                  portalName: sourcesToFetch[idx].portal,
                  defaultCountry: sourcesToFetch[idx].defaultCountry,
                  defaultCategory: sourcesToFetch[idx].defaultCategory,
                })
              );
            }
          });

          const merged = mergeChannelLists(parsedLists);
          if (merged.length === 0) {
            throw new Error(
              'Não foi possível carregar a Super Lista Mundial unificada.'
            );
          }

          setChannelsCache((prev) => ({
            ...prev,
            mega: merged,
          }));
        } else if (targetSource === 'br') {
          const verifiedRes = await fetch('/api/verified-channels?country=Brasil');
          if (verifiedRes.ok) {
            const verifiedData = await verifiedRes.json();
            if (
              Array.isArray(verifiedData.channels) &&
              verifiedData.channels.length > 0
            ) {
              setChannelsCache((prev) => ({
                ...prev,
                br: verifiedData.channels,
              }));
              return;
            }
          }

          const brSources: {
            url: string;
            portal: string;
            defaultCountry: string;
            defaultCategory?: string;
          }[] = [
            {
              url: PLAYLIST_URLS.br,
              portal: 'IPTV-Org Brasil',
              defaultCountry: 'Brasil',
            },
            {
              url: PLAYLIST_URLS.brStreams,
              portal: 'Brasil Direto',
              defaultCountry: 'Brasil',
            },
            {
              url: PLAYLIST_URLS.brPluto,
              portal: 'Pluto TV Brasil',
              defaultCountry: 'Brasil',
              defaultCategory: 'Pluto TV Brasil',
            },
            {
              url: PLAYLIST_URLS.brSamsung,
              portal: 'Samsung TV Plus BR',
              defaultCountry: 'Brasil',
              defaultCategory: 'Samsung TV Plus',
            },
          ];

          const responses = await Promise.allSettled(
            brSources.map((item) =>
              fetch(item.url).then((r) => (r.ok ? r.text() : ''))
            )
          );

          const parsedLists: Channel[][] = [];
          responses.forEach((res, idx) => {
            if (res.status === 'fulfilled' && res.value) {
              parsedLists.push(
                parseM3U(res.value, {
                  portalName: brSources[idx].portal,
                  defaultCountry: brSources[idx].defaultCountry,
                  defaultCategory: brSources[idx].defaultCategory,
                })
              );
            }
          });

          const merged = mergeChannelLists(parsedLists);
          setChannelsCache((prev) => ({
            ...prev,
            br: merged,
          }));
        } else if (targetSource === 'freeiptv') {
          const fastSources = [
            {
              url: PLAYLIST_URLS.brPluto,
              portal: 'Pluto TV Brasil',
              defaultCountry: 'Brasil',
              defaultCategory: 'Pluto TV Brasil',
            },
            {
              url: PLAYLIST_URLS.brSamsung,
              portal: 'Samsung TV Plus BR',
              defaultCountry: 'Brasil',
              defaultCategory: 'Samsung TV Plus',
            },
            {
              url: PLAYLIST_URLS.usPluto,
              portal: 'Pluto TV EUA',
              defaultCountry: 'Estados Unidos',
              defaultCategory: 'Pluto TV',
            },
            {
              url: PLAYLIST_URLS.usSamsung,
              portal: 'Samsung TV Plus EUA',
              defaultCountry: 'Estados Unidos',
              defaultCategory: 'Samsung TV Plus',
            },
            {
              url: PLAYLIST_URLS.usPlex,
              portal: 'Plex TV',
              defaultCountry: 'Estados Unidos',
              defaultCategory: 'Plex TV',
            },
          ];

          const responses = await Promise.allSettled(
            fastSources.map((item) =>
              fetch(item.url).then((r) => (r.ok ? r.text() : ''))
            )
          );

          const parsedLists: Channel[][] = [];
          responses.forEach((res, idx) => {
            if (res.status === 'fulfilled' && res.value) {
              parsedLists.push(
                parseM3U(res.value, {
                  portalName: fastSources[idx].portal,
                  defaultCountry: fastSources[idx].defaultCountry,
                  defaultCategory: fastSources[idx].defaultCategory,
                })
              );
            }
          });

          setChannelsCache((prev) => ({
            ...prev,
            freeiptv: mergeChannelLists(parsedLists),
          }));
        } else if (targetSource === 'custom') {
          const urlToFetch = customM3uUrl || customUrlInput.trim();
          if (!urlToFetch) {
            throw new Error('Informe uma URL .m3u válida.');
          }
          const response = await fetch(urlToFetch);
          if (!response.ok) {
            throw new Error(
              `Falha ao carregar URL externa (HTTP ${response.status})`
            );
          }
          const text = await response.text();
          const parsed = parseM3U(text, { portalName: 'Lista Externa' });
          setChannelsCache((prev) => ({
            ...prev,
            custom: parsed,
          }));
        } else {
          const response = await fetch(PLAYLIST_URLS[targetSource]);
          if (!response.ok) {
            throw new Error(
              `Falha ao carregar lista de canais (HTTP ${response.status})`
            );
          }
          const text = await response.text();
          const parsed = parseM3U(text);

          setChannelsCache((prev) => ({
            ...prev,
            [targetSource]: parsed,
          }));
        }
      } catch (err) {
        setFetchError(
          err instanceof Error
            ? err.message
            : 'Erro ao conectar com o diretório público de canais.'
        );
      } finally {
        setIsLoading(false);
      }
    },
    [channelsCache, customUrlInput]
  );

  useEffect(() => {
    if (source !== 'custom') {
      loadPlaylist(source);
    }
  }, [source, loadPlaylist]);

  // Reset pagination when filters change
  useEffect(() => {
    setVisibleCount(PAGE_SIZE);
  }, [
    source,
    searchQuery,
    selectedGroup,
    selectedCategoryPill,
    groupingMode,
    showOnlyFavorites,
  ]);

  const currentSourceChannels = useMemo(() => {
    if (showOnlyFavorites) {
      return Object.values(favoritesMap);
    }
    return channelsCache[source] || [];
  }, [showOnlyFavorites, favoritesMap, channelsCache, source]);

  // Dynamically compute Countries or Categories for the left sidebar
  const groups = useMemo<GroupCount[]>(() => {
    const counts = new Map<string, number>();
    for (let i = 0; i < currentSourceChannels.length; i++) {
      const ch = currentSourceChannels[i];
      const key = groupingMode === 'country' ? ch.country : ch.group;
      counts.set(key, (counts.get(key) || 0) + 1);
    }

    const sorted = Array.from(counts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => {
        if (groupingMode === 'country') {
          if (a.name === 'Brasil' && b.name !== 'Brasil') return -1;
          if (b.name === 'Brasil' && a.name !== 'Brasil') return 1;
          if (a.name === 'Portugal' && b.name !== 'Portugal') return -1;
          if (b.name === 'Portugal' && a.name !== 'Portugal') return 1;
        }
        return b.count - a.count || a.name.localeCompare(b.name);
      });

    return [
      { name: 'Todos', count: currentSourceChannels.length },
      ...sorted,
    ];
  }, [currentSourceChannels, groupingMode]);

  // Compute Category filter tabs for the currently selected Country (when in Country mode)
  const categorySubfilters = useMemo<GroupCount[]>(() => {
    const counts = new Map<string, number>();
    let totalInCountry = 0;

    for (let i = 0; i < currentSourceChannels.length; i++) {
      const ch = currentSourceChannels[i];
      if (
        groupingMode === 'country' &&
        selectedGroup !== 'Todos' &&
        ch.country !== selectedGroup
      ) {
        continue;
      }
      totalInCountry++;
      counts.set(ch.group, (counts.get(ch.group) || 0) + 1);
    }

    const sorted = Array.from(counts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));

    return [{ name: 'Todas', count: totalInCountry }, ...sorted];
  }, [currentSourceChannels, groupingMode, selectedGroup]);

  const filteredSidebarGroups = useMemo(() => {
    const q = sidebarFilterQuery.trim().toLowerCase();
    if (!q) return groups;
    return groups.filter(
      (g) => g.name === 'Todos' || g.name.toLowerCase().includes(q)
    );
  }, [groups, sidebarFilterQuery]);

  // Keep selectedGroup valid if switching sources or grouping mode
  useEffect(() => {
    if (
      selectedGroup !== 'Todos' &&
      !groups.some((g) => g.name === selectedGroup)
    ) {
      setSelectedGroup('Todos');
    }
  }, [groups, selectedGroup]);

  useEffect(() => {
    setSelectedCategoryPill('Todas');
  }, [selectedGroup, groupingMode, source]);

  // Filter channels by selected Country/Category, Category subfilter, and instant search query
  const filteredChannels = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();

    return currentSourceChannels.filter((channel) => {
      const channelGroupValue =
        groupingMode === 'country' ? channel.country : channel.group;
      const matchesGroup =
        selectedGroup === 'Todos' || channelGroupValue === selectedGroup;
      if (!matchesGroup) return false;

      if (
        groupingMode === 'country' &&
        selectedCategoryPill !== 'Todas' &&
        channel.group !== selectedCategoryPill
      ) {
        return false;
      }

      if (!normalizedQuery) return true;
      return (
        channel.name.toLowerCase().includes(normalizedQuery) ||
        channel.country.toLowerCase().includes(normalizedQuery) ||
        channel.group.toLowerCase().includes(normalizedQuery)
      );
    });
  }, [
    currentSourceChannels,
    selectedGroup,
    selectedCategoryPill,
    groupingMode,
    searchQuery,
  ]);

  const visibleChannels = useMemo(() => {
    return filteredChannels.slice(0, visibleCount);
  }, [filteredChannels, visibleCount]);

  const hasMore = visibleCount < filteredChannels.length;

  // Progressive infinite scroll observer
  useEffect(() => {
    const node = loadMoreTriggerRef.current;
    if (!node || !hasMore || isLoading) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          setVisibleCount((prev) => prev + PAGE_SIZE);
        }
      },
      { rootMargin: '320px' }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [hasMore, isLoading]);

  const handleSelectChannel = useCallback((channel: Channel) => {
    setActiveChannel(channel);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleToggleFavorite = useCallback(
    (channel: Channel, e?: React.MouseEvent) => {
      if (e) {
        e.stopPropagation();
      }
      setFavoritesMap((prev) => {
        const next = { ...prev };
        if (next[channel.id]) {
          delete next[channel.id];
        } else {
          next[channel.id] = channel;
        }
        return next;
      });
    },
    []
  );

  const handleSwitchSource = (newSource: PlaylistSource) => {
    setShowOnlyFavorites(false);
    setSource(newSource);
    setSelectedGroup('Todos');
    if (newSource === 'br' || newSource === 'all') {
      setGroupingMode('category');
    } else if (newSource === 'mega' || newSource === 'freetv') {
      setGroupingMode('country');
    }
  };

  const handleCustomUrlSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customUrlInput.trim()) return;
    setShowOnlyFavorites(false);
    setSource('custom');
    setSelectedGroup('Todos');
    loadPlaylist('custom', true, customUrlInput.trim());
  };

  const relatedChannels = useMemo(() => {
    if (!activeChannel) return [];
    const baseList = channelsCache[source] || [];
    return baseList
      .filter(
        (c) =>
          (groupingMode === 'country'
            ? c.country === activeChannel.country
            : c.group === activeChannel.group) && c.id !== activeChannel.id
      )
      .slice(0, 20);
  }, [activeChannel, channelsCache, source, groupingMode]);

  const favoriteCount = Object.keys(favoritesMap).length;
  const activePortalInfo =
    PLAYLIST_PORTALS.find((p) => p.id === source) || PLAYLIST_PORTALS[0];

  return (
    <div className="min-h-screen bg-[#090B0E] text-[#F1F5F9] flex flex-col">
      {/* Fixed Header */}
      <header className="sticky top-0 z-40 h-16 bg-[#0C0F16]/95 backdrop-blur-md border-b border-[#1B2230] px-4 lg:px-6 flex items-center justify-between gap-4">
        {/* Left: Brand Logo + Mobile Category Drawer Toggle */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setMobileSidebarOpen((prev) => !prev)}
            className="lg:hidden p-2 rounded-lg bg-[#151A24] border border-[#232B3A] text-slate-300 hover:text-white cursor-pointer"
            aria-label="Abrir países e categorias"
          >
            <SlidersHorizontal className="w-4 h-4" />
          </button>

          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              setShowOnlyFavorites(false);
              setSelectedGroup('Todos');
              setSelectedCategoryPill('Todas');
              setSearchQuery('');
            }}
            className="flex items-center gap-2.5 whitespace-nowrap shrink-0 group"
          >
            <div className="w-9 h-9 rounded-lg bg-[#E11D48] flex items-center justify-center text-white shadow-sm">
              <Tv className="w-5 h-5" />
            </div>
            <span className="text-lg font-display font-bold tracking-tight text-white">
              Melhores<span className="text-[#F43F5E]">TV</span>
            </span>
          </a>
        </div>

        {/* Center: Instant Search Input */}
        <div className="flex-1 max-w-md mx-auto">
          <div className="relative flex items-center">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar canal, país ou categoria..."
              aria-label="Buscar canal por nome ou país"
              className="w-full pl-10 pr-9 py-2 text-xs sm:text-sm bg-[#131822] border border-[#222A3A] focus:border-[#E11D48] rounded-xl text-slate-100 placeholder:text-slate-500 focus:outline-none transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 p-1 text-slate-400 hover:text-white cursor-pointer"
                aria-label="Limpar busca"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>

        {/* Right: Quick Source Selector ('Todos Unidos' vs 'Brasil') & 'Favoritos' & 'Lista M3U' */}
        <div className="flex items-center gap-2.5 shrink-0">
          <div
            role="group"
            aria-label="Selecionar lista de canais"
            className="flex items-center p-1 bg-[#131822] border border-[#222A3A] rounded-xl"
          >
            <button
              type="button"
              onClick={() => handleSwitchSource('mega')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                !showOnlyFavorites && source === 'mega'
                  ? 'bg-[#E11D48] text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Globe className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Todos os Canais (Mundo)</span>
              <span className="sm:hidden">Mundo</span>
            </button>

            <button
              type="button"
              onClick={() => handleSwitchSource('br')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                !showOnlyFavorites && source === 'br'
                  ? 'bg-[#E11D48] text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <span className="font-bold text-[11px]">BR</span>
              <span>Brasil</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setShowOnlyFavorites((prev) => !prev)}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-medium border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              showOnlyFavorites
                ? 'bg-[#E11D48] border-[#E11D48] text-white'
                : 'bg-[#131822] border-[#222A3A] text-slate-300 hover:text-white hover:border-[#313C52]'
            }`}
          >
            <Heart
              className={`w-3.5 h-3.5 ${
                showOnlyFavorites || favoriteCount > 0
                  ? 'text-[#F43F5E] fill-current'
                  : ''
              } ${showOnlyFavorites ? '!text-white' : ''}`}
            />
            <span className="hidden md:inline">Favoritos</span>
            <span className="font-mono tabular-nums text-[11px] px-1.5 py-0.5 rounded bg-black/30">
              {favoriteCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setIsRokuModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-[#171E2E] hover:bg-[#20293E] text-white border border-[#2C3752] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            title="Baixar lista M3U unificada por países para Roku TV"
          >
            <Download className="w-3.5 h-3.5 text-[#F43F5E]" />
            <span className="hidden sm:inline">Baixar M3U / Roku TV</span>
            <span className="sm:hidden">M3U</span>
          </button>
        </div>
      </header>

      {/* Main Workspace Container: Left Country/Category Sidebar + Right Content Area */}
      <div className="flex-1 flex relative max-w-[1600px] w-full mx-auto">
        {/* Mobile Sidebar Backdrop */}
        {mobileSidebarOpen && (
          <div
            onClick={() => setMobileSidebarOpen(false)}
            className="fixed inset-0 bg-black/60 z-30 lg:hidden"
          />
        )}

        {/* Sidebar */}
        <aside
          aria-label="Navegação por Países e Categorias"
          className={`fixed lg:sticky top-16 left-0 z-30 h-[calc(100vh-4rem)] w-64 bg-[#0C0F16] border-r border-[#1B2230] flex flex-col shrink-0 transition-transform duration-200 ease-out ${
            mobileSidebarOpen
              ? 'translate-x-0'
              : '-translate-x-full lg:translate-x-0'
          }`}
        >
          {/* Global Portals Switcher in Sidebar */}
          <div className="p-3 border-b border-[#1B2230] bg-[#0E121A]">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <Layers className="w-3.5 h-3.5 text-[#F43F5E]" />
                Portais Mundiais
              </span>
              <button
                type="button"
                onClick={() => setShowCustomUrlBar((prev) => !prev)}
                className="text-[11px] text-[#F43F5E] hover:underline flex items-center gap-1 cursor-pointer"
              >
                <PlusCircle className="w-3 h-3" />
                URL M3U
              </button>
            </div>

            <div className="space-y-1">
              {PLAYLIST_PORTALS.map((portal) => {
                const isPortalActive =
                  !showOnlyFavorites && source === portal.id;
                return (
                  <button
                    key={portal.id}
                    type="button"
                    onClick={() => {
                      handleSwitchSource(portal.id);
                      setMobileSidebarOpen(false);
                    }}
                    className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors flex items-center justify-between cursor-pointer ${
                      isPortalActive
                        ? 'bg-[#1D2436] text-white border border-[#313D59]'
                        : 'text-slate-400 hover:text-white hover:bg-[#141925]'
                    }`}
                    title={portal.description}
                  >
                    <span className="truncate">{portal.shortName}</span>
                    {portal.id === 'mega' && (
                      <span className="text-[10px] font-mono text-emerald-400 shrink-0">
                        5 Listas
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Grouping Mode Switcher: Por Países vs Por Categorias */}
          <div className="p-3 border-b border-[#1B2230] space-y-2.5">
            <div className="grid grid-cols-2 gap-1 p-1 bg-[#131822] border border-[#222A3A] rounded-xl">
              <button
                type="button"
                onClick={() => {
                  setGroupingMode('country');
                  setSelectedGroup('Todos');
                }}
                className={`py-1.5 px-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  groupingMode === 'country'
                    ? 'bg-[#E11D48] text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Por Países
              </button>
              <button
                type="button"
                onClick={() => {
                  setGroupingMode('category');
                  setSelectedGroup('Todos');
                }}
                className={`py-1.5 px-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  groupingMode === 'category'
                    ? 'bg-[#E11D48] text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Por Categorias
              </button>
            </div>

            {/* Quick filter inside sidebar for finding any Country quickly */}
            <div className="relative flex items-center">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 pointer-events-none" />
              <input
                type="text"
                value={sidebarFilterQuery}
                onChange={(e) => setSidebarFilterQuery(e.target.value)}
                placeholder={
                  groupingMode === 'country'
                    ? 'Filtrar país (ex: Brasil, EUA)...'
                    : 'Filtrar categoria...'
                }
                className="w-full pl-8 pr-7 py-1.5 text-xs bg-[#121722] border border-[#21293A] rounded-lg text-slate-200 placeholder:text-slate-500 focus:outline-none focus:border-[#E11D48]"
              />
              {sidebarFilterQuery && (
                <button
                  type="button"
                  onClick={() => setSidebarFilterQuery('')}
                  className="absolute right-2 text-slate-500 hover:text-white cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
          </div>

          <nav className="flex-1 overflow-y-auto p-2.5 space-y-0.5">
            {filteredSidebarGroups.map((grp) => {
              const isActive = selectedGroup === grp.name;
              return (
                <button
                  key={grp.name}
                  type="button"
                  onClick={() => {
                    setSelectedGroup(grp.name);
                    setMobileSidebarOpen(false);
                  }}
                  className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                    isActive
                      ? 'bg-[#E11D48] text-white'
                      : 'text-slate-300 hover:bg-[#151A26] hover:text-white'
                  }`}
                >
                  <span className="truncate">{grp.name}</span>
                  <span
                    className={`font-mono tabular-nums text-[11px] shrink-0 ${
                      isActive ? 'text-white/90' : 'text-slate-500'
                    }`}
                  >
                    {grp.count}
                  </span>
                </button>
              );
            })}
          </nav>

          <div className="p-3.5 border-t border-[#1B2230] text-[11px] text-slate-500 flex items-center justify-between">
            <span className="truncate">{activePortalInfo.shortName}</span>
            <button
              type="button"
              onClick={() => loadPlaylist(source, true)}
              className="inline-flex items-center gap-1 text-slate-400 hover:text-white transition-colors cursor-pointer shrink-0"
              title="Atualizar lista de canais"
            >
              <RefreshCw className="w-3 h-3" />
              <span>Atualizar</span>
            </button>
          </div>
        </aside>

        {/* Main Content Column */}
        <main
          ref={mainViewportRef}
          className="flex-1 min-w-0 px-4 sm:px-6 lg:px-8 py-6"
        >
          {/* Optional Custom External M3U URL Loader Bar */}
          {showCustomUrlBar && (
            <form
              onSubmit={handleCustomUrlSubmit}
              className="mb-6 p-4 rounded-xl bg-[#121722] border border-[#232C3F] flex flex-col sm:flex-row items-stretch sm:items-center gap-3"
            >
              <div className="flex-1">
                <label className="block text-xs font-semibold text-white mb-1">
                  Carregar Lista M3U Externa (Pluto TV, Samsung TV Plus, Plex ou Lista Própria)
                </label>
                <input
                  type="url"
                  required
                  value={customUrlInput}
                  onChange={(e) => setCustomUrlInput(e.target.value)}
                  placeholder="https://exemplo.com/lista.m3u8"
                  className="w-full px-3.5 py-2 text-xs bg-[#0B0E15] border border-[#242D40] rounded-lg text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-[#E11D48]"
                />
              </div>
              <div className="flex items-center gap-2 self-end sm:self-end">
                <button
                  type="submit"
                  className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#E11D48] hover:bg-[#BE123C] text-white transition-colors whitespace-nowrap cursor-pointer"
                >
                  Importar Canais
                </button>
                <button
                  type="button"
                  onClick={() => setShowCustomUrlBar(false)}
                  className="px-3 py-2 rounded-lg text-xs font-medium bg-[#1A2130] text-slate-300 hover:text-white cursor-pointer"
                >
                  Fechar
                </button>
              </div>
            </form>
          )}

          {/* Featured Top HLS Player (Opens when any channel is clicked) */}
          {activeChannel && (
            <VideoPlayer
              channel={activeChannel}
              isFavorite={Boolean(favoritesMap[activeChannel.id])}
              onToggleFavorite={handleToggleFavorite}
              onClose={() => setActiveChannel(null)}
              relatedChannels={relatedChannels}
              onSelectChannel={handleSelectChannel}
            />
          )}

          {/* Contextual Directory Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-4 mb-4 pb-4 border-b border-[#1B2230]">
            <div>
              <div className="flex items-center gap-2 text-xs text-slate-400 mb-1">
                <span>
                  {showOnlyFavorites
                    ? 'Meus Canais Salvos'
                    : source === 'custom'
                    ? 'Lista M3U Personalizada'
                    : activePortalInfo.name}
                </span>
                <ChevronRight className="w-3.5 h-3.5 text-slate-600" />
                <span className="text-slate-200 font-medium">
                  {groupingMode === 'country' ? 'País: ' : 'Categoria: '}
                  {selectedGroup}
                </span>
              </div>
              <h1 className="text-xl sm:text-2xl font-display font-bold text-white tracking-tight">
                {showOnlyFavorites
                  ? 'Canais Favoritos'
                  : selectedGroup === 'Todos'
                  ? activePortalInfo.name
                  : `Canais de ${selectedGroup}`}
              </h1>
            </div>

            <div className="flex items-center gap-3 text-xs text-slate-400">
              <span>
                Exibindo{' '}
                <strong className="font-mono tabular-nums text-white">
                  {visibleChannels.length}
                </strong>{' '}
                de{' '}
                <strong className="font-mono tabular-nums text-white">
                  {filteredChannels.length}
                </strong>{' '}
                canais
              </span>
            </div>
          </div>

          {/* Horizontal Category Filter Bar when browsing by Country */}
          {groupingMode === 'country' && categorySubfilters.length > 1 && (
            <div className="mb-6 flex items-center gap-1.5 overflow-x-auto pb-2">
              {categorySubfilters.map((cat) => {
                const isSelected = selectedCategoryPill === cat.name;
                return (
                  <button
                    key={cat.name}
                    type="button"
                    onClick={() => setSelectedCategoryPill(cat.name)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 cursor-pointer ${
                      isSelected
                        ? 'bg-[#E11D48] text-white'
                        : 'bg-[#121620] text-slate-300 hover:text-white hover:bg-[#191F2D] border border-[#1E2536]'
                    }`}
                  >
                    <span>{cat.name}</span>
                    <span
                      className={`font-mono tabular-nums text-[11px] ${
                        isSelected ? 'text-white/80' : 'text-slate-500'
                      }`}
                    >
                      {cat.count}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Loading Skeleton Grid */}
          {isLoading && (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
              {Array.from({ length: 16 }).map((_, idx) => (
                <div
                  key={idx}
                  className="h-32 rounded-xl bg-[#11151E] border border-[#1D2331] p-4 flex flex-col justify-between animate-pulse"
                >
                  <div className="flex items-start justify-between">
                    <div className="w-14 h-14 rounded-xl bg-[#1B2230]" />
                    <div className="w-14 h-5 rounded bg-[#1B2230]" />
                  </div>
                  <div className="space-y-2">
                    <div className="w-3/4 h-4 rounded bg-[#1B2230]" />
                    <div className="w-1/2 h-3 rounded bg-[#1B2230]" />
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Error State */}
          {!isLoading && fetchError && (
            <div className="my-12 p-8 rounded-2xl bg-[#11151E] border border-[#1E2533] max-w-lg mx-auto text-center">
              <p className="text-base font-display font-semibold text-white mb-2">
                Não foi possível carregar a lista M3U
              </p>
              <p className="text-xs text-slate-400 mb-5">{fetchError}</p>
              <button
                type="button"
                onClick={() => loadPlaylist(source, true)}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold bg-[#E11D48] hover:bg-[#BE123C] text-white transition-colors cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Tentar Novamente
              </button>
            </div>
          )}

          {/* Empty State */}
          {!isLoading && !fetchError && filteredChannels.length === 0 && (
            <div className="my-12 p-10 rounded-2xl bg-[#11151E] border border-[#1D2331] max-w-lg mx-auto text-center">
              <div className="w-12 h-12 rounded-xl bg-[#181E2C] border border-[#252E42] flex items-center justify-center text-slate-400 mx-auto mb-3">
                <FolderOpen className="w-6 h-6" />
              </div>
              <h2 className="text-base font-display font-semibold text-white mb-1.5">
                {showOnlyFavorites
                  ? 'Sua lista de favoritos está vazia'
                  : 'Nenhum canal encontrado'}
              </h2>
              <p className="text-xs text-slate-400 mb-5 leading-relaxed">
                {showOnlyFavorites
                  ? 'Clique no ícone de coração em qualquer canal da grade ou do player para salvá-lo aqui no seu navegador.'
                  : 'Tente ajustar o termo de busca ou selecionar outro país/categoria no menu lateral.'}
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedGroup('Todos');
                  setSelectedCategoryPill('Todas');
                  setShowOnlyFavorites(false);
                }}
                className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#E11D48] hover:bg-[#BE123C] text-white transition-colors cursor-pointer"
              >
                Ver Todos os Canais
              </button>
            </div>
          )}

          {/* Channels Grid */}
          {!isLoading && !fetchError && visibleChannels.length > 0 && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4">
                {visibleChannels.map((channel) => (
                  <ChannelCard
                    key={channel.id}
                    channel={channel}
                    isSelected={activeChannel?.id === channel.id}
                    isFavorite={Boolean(favoritesMap[channel.id])}
                    onSelect={handleSelectChannel}
                    onToggleFavorite={handleToggleFavorite}
                  />
                ))}
              </div>

              {/* Progressive Loading / Pagination Controls */}
              {hasMore && (
                <div
                  ref={loadMoreTriggerRef}
                  className="mt-8 py-6 flex flex-col items-center justify-center gap-3"
                >
                  <button
                    type="button"
                    onClick={() =>
                      setVisibleCount((prev) => prev + PAGE_SIZE)
                    }
                    className="px-5 py-2.5 rounded-xl text-xs font-semibold bg-[#151A25] hover:bg-[#1C2331] text-slate-200 border border-[#252E40] transition-colors cursor-pointer"
                  >
                    Carregar mais {PAGE_SIZE} canais (
                    <span className="font-mono tabular-nums">
                      {filteredChannels.length - visibleChannels.length}
                    </span>{' '}
                    restantes)
                  </button>
                </div>
              )}
            </>
          )}
        </main>
      </div>

      {/* Roku TV & M3U Playlist Generator Modal */}
      <RokuExportModal
        isOpen={isRokuModalOpen}
        onClose={() => setIsRokuModalOpen(false)}
        filteredChannels={filteredChannels}
        favoriteChannels={Object.values(favoritesMap)}
        allCurrentChannels={channelsCache[source] || []}
        selectedGroup={selectedGroup}
        sourceLabel={activePortalInfo.shortName}
      />
    </div>
  );
}
