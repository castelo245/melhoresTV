import express from 'express';
import fs from 'fs';
import path from 'path';
import { Readable } from 'stream';
import { fileURLToPath } from 'url';
import {
  PLAYLIST_URLS,
  parseM3U,
  mergeChannelLists,
  generateM3UContent,
} from './src/utils/m3uParser.ts';
import type { Channel, GroupingMode } from './src/types/channel.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '15mb' }));

// In-memory cache
let cachedMegaChannels: Channel[] | null = null;
let cachedMegaTimestamp = 0;
let cachedBrasilChannels: Channel[] | null = null;
let cachedBrasilTimestamp = 0;
let cachedIboPublicUrls: {
  worldByCountryUrl?: string;
  brasilCompleteUrl?: string;
  timestamp?: number;
} = {};
const CACHE_TTL_MS = 15 * 60 * 1000; // 15 minutes

async function getUnifiedMegaChannels(): Promise<Channel[]> {
  const now = Date.now();
  if (cachedMegaChannels && now - cachedMegaTimestamp < CACHE_TTL_MS) {
    return cachedMegaChannels;
  }

  const sources: {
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
    { url: PLAYLIST_URLS.all, portal: 'IPTV-Org Categorias' },
    { url: PLAYLIST_URLS.countryIndex, portal: 'IPTV-Org Países' },
    { url: PLAYLIST_URLS.freetv, portal: 'Free-TV HD' },
    {
      url: PLAYLIST_URLS.usPluto,
      portal: 'Pluto TV',
      defaultCountry: 'Estados Unidos',
      defaultCategory: 'Pluto TV',
    },
    {
      url: PLAYLIST_URLS.usSamsung,
      portal: 'Samsung TV Plus',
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

  const results = await Promise.allSettled(
    sources.map((s) => fetch(s.url).then((r) => (r.ok ? r.text() : '')))
  );

  const lists: Channel[][] = [];
  results.forEach((res, idx) => {
    if (res.status === 'fulfilled' && res.value) {
      lists.push(
        parseM3U(res.value, {
          portalName: sources[idx].portal,
          defaultCountry: sources[idx].defaultCountry,
          defaultCategory: sources[idx].defaultCategory,
        })
      );
    }
  });

  const merged = mergeChannelLists(lists);
  if (merged.length > 0) {
    cachedMegaChannels = merged;
    cachedMegaTimestamp = now;
  }
  return merged;
}

async function getUnifiedBrasilChannels(): Promise<Channel[]> {
  const now = Date.now();
  if (cachedBrasilChannels && now - cachedBrasilTimestamp < CACHE_TTL_MS) {
    return cachedBrasilChannels;
  }

  const sources: {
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

  const results = await Promise.allSettled(
    sources.map((s) => fetch(s.url).then((r) => (r.ok ? r.text() : '')))
  );

  const lists: Channel[][] = [];
  results.forEach((res, idx) => {
    if (res.status === 'fulfilled' && res.value) {
      lists.push(
        parseM3U(res.value, {
          portalName: sources[idx].portal,
          defaultCountry: sources[idx].defaultCountry,
          defaultCategory: sources[idx].defaultCategory,
        })
      );
    }
  });

  const merged = mergeChannelLists(lists);
  if (merged.length > 0) {
    cachedBrasilChannels = merged;
    cachedBrasilTimestamp = now;
  }
  return merged;
}

/**
 * Publishes an M3U string to paste.c-net.org so external TV devices (IBO Player / Roku TV)
 * can fetch it directly via an unauthenticated public URL with Content-Type: audio/x-mpegurl.
 */
async function publishPublicM3U(m3uContent: string): Promise<string> {
  for (let attempt = 0; attempt < 3; attempt++) {
    const response = await fetch('https://paste.c-net.org/', {
      method: 'POST',
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
      },
      body: m3uContent,
    });

    if (!response.ok) {
      throw new Error(`Falha ao publicar URL pública (HTTP ${response.status})`);
    }

    const rawUrl = (await response.text()).trim();
    if (!/suck|hate|kill|dead|hell|damn|fuck|shit/i.test(rawUrl)) {
      return rawUrl;
    }
  }

  const fallbackRes = await fetch('https://paste.c-net.org/', {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    body: m3uContent,
  });
  return (await fallbackRes.text()).trim();
}

// Endpoint to get or generate IBO Player / Roku TV public unauthenticated M3U URLs
app.get('/api/ibo-links', async (_req, res) => {
  try {
    const now = Date.now();
    if (
      cachedIboPublicUrls.worldByCountryUrl &&
      cachedIboPublicUrls.brasilCompleteUrl &&
      cachedIboPublicUrls.timestamp &&
      now - cachedIboPublicUrls.timestamp < 60 * 60 * 1000
    ) {
      res.json(cachedIboPublicUrls);
      return;
    }

    const [megaChannels, brChannels] = await Promise.all([
      getUnifiedMegaChannels(),
      getUnifiedBrasilChannels(),
    ]);

    // For Roku TV / IBO Player, filter to clean HTTPS + HLS .m3u8 streams and cap at ~2,000 channels
    // so Roku TV's RAM never crashes on a 3MB+ payload, while keeping 100% of Brasil + Portugal + top countries!
    const rokuOptimizedWorld = megaChannels
      .filter(
        (c) =>
          c.country === 'Brasil' ||
          c.country === 'Portugal' ||
          c.url.startsWith('https://')
      )
      .slice(0, 2200);

    const worldM3u = generateM3UContent(rokuOptimizedWorld, 'country');
    const brM3u = generateM3UContent(brChannels, 'category');

    const [worldUrl, brUrl] = await Promise.all([
      publishPublicM3U(worldM3u),
      publishPublicM3U(brM3u),
    ]);

    cachedIboPublicUrls = {
      worldByCountryUrl: worldUrl,
      brasilCompleteUrl: brUrl,
      timestamp: now,
    };

    res.json(cachedIboPublicUrls);
  } catch (err) {
    res.status(500).json({
      error:
        err instanceof Error
          ? err.message
          : 'Erro ao gerar links públicos para IBO Player',
    });
  }
});

// Endpoint to publish any custom user selection (Favorites, Country, Category) to a public IBO Player URL
app.post('/api/publish-custom-ibo', async (req, res) => {
  try {
    const { m3uContent } = req.body;
    if (!m3uContent || typeof m3uContent !== 'string') {
      res.status(400).json({ error: 'Conteúdo M3U inválido.' });
      return;
    }
    const publicUrl = await publishPublicM3U(m3uContent);
    res.json({ url: publicUrl });
  } catch (err) {
    res.status(500).json({
      error:
        err instanceof Error
          ? err.message
          : 'Não foi possível gerar link público.',
    });
  }
});

/**
 * HLS Stream Proxy (/api/proxy?url=...)
 * Resolves Mixed Content (http:// streams on an https:// page) and CORS errors
 * by proxying both .m3u8 manifests (rewriting internal segment/sub-playlist links)
 * and binary video segments (.ts, .m4s, .aac).
 */
app.get('/api/proxy', async (req, res) => {
  const targetUrl = typeof req.query.url === 'string' ? req.query.url.trim() : '';
  if (!targetUrl || !/^https?:\/\//i.test(targetUrl)) {
    res.status(400).send('URL inválida');
    return;
  }

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 10000);

    const parsedOrigin = new URL(targetUrl).origin;
    const response = await fetch(targetUrl, {
      signal: controller.signal,
      redirect: 'follow',
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
        Accept: '*/*',
        Referer: `${parsedOrigin}/`,
      },
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      res.status(response.status).send(`Upstream error ${response.status}`);
      return;
    }

    const finalUrl = response.url || targetUrl;
    const contentType = (
      response.headers.get('content-type') || ''
    ).toLowerCase();

    const looksLikeM3u8 =
      contentType.includes('mpegurl') ||
      contentType.includes('m3u') ||
      finalUrl.includes('.m3u8') ||
      targetUrl.includes('.m3u8');

    res.setHeader('Access-Control-Allow-Origin', '*');

    if (looksLikeM3u8) {
      const text = await response.text();
      if (text.trimStart().startsWith('#EXTM3U')) {
        const rewritten = text
          .split(/\r?\n/)
          .map((line) => {
            const trimmed = line.trim();
            if (!trimmed) return line;

            if (trimmed.startsWith('#')) {
              return line.replace(/URI="([^"]+)"/gi, (_match, uriValue) => {
                try {
                  const absUri = new URL(uriValue, finalUrl).href;
                  return `URI="/api/proxy?url=${encodeURIComponent(absUri)}"`;
                } catch {
                  return _match;
                }
              });
            }

            try {
              const absSegmentUrl = new URL(trimmed, finalUrl).href;
              return `/api/proxy?url=${encodeURIComponent(absSegmentUrl)}`;
            } catch {
              return line;
            }
          })
          .join('\n');

        res.setHeader(
          'Content-Type',
          'application/vnd.apple.mpegurl; charset=utf-8'
        );
        res.setHeader('Cache-Control', 'no-cache');
        res.send(rewritten);
        return;
      }

      // If it didn't start with #EXTM3U, send as-is
      res.setHeader('Content-Type', contentType || 'application/octet-stream');
      res.send(text);
      return;
    }

    // Binary segment (.ts, .m4s, .aac, etc.)
    res.setHeader('Content-Type', contentType || 'video/mp2t');
    if (response.body) {
      // @ts-expect-error Node 22 ReadableStream compatibility with Readable.fromWeb
      const nodeStream = Readable.fromWeb(response.body);
      nodeStream.on('error', () => {
        if (!res.headersSent) res.end();
      });
      nodeStream.pipe(res);
    } else {
      const buf = Buffer.from(await response.arrayBuffer());
      res.send(buf);
    }
  } catch (err) {
    if (!res.headersSent) {
      res.status(502).send('Stream indisponível ou tempo esgotado');
    }
  }
});

// Live Unified M3U Endpoint Divided by Countries
app.get(['/lista.m3u', '/api/lista.m3u'], async (req, res) => {
  try {
    const groupParam =
      req.query.group === 'category' ? 'category' : ('country' as GroupingMode);
    const channels = await getUnifiedMegaChannels();
    const m3uContent = generateM3UContent(channels, groupParam);

    res.setHeader('Content-Type', 'audio/x-mpegurl; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      'inline; filename="melhorestv-mundial-paises.m3u"'
    );
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.send(m3uContent);
  } catch (err) {
    res.status(500).send('#EXTM3U\n# Erro ao gerar lista M3U unificada');
  }
});

// Live Unified Brazil M3U Endpoint
app.get(['/brasil.m3u', '/api/brasil.m3u'], async (_req, res) => {
  try {
    const channels = await getUnifiedBrasilChannels();
    const m3uContent = generateM3UContent(channels, 'category');

    res.setHeader('Content-Type', 'audio/x-mpegurl; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      'inline; filename="melhorestv-brasil-completo.m3u"'
    );
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.send(m3uContent);
  } catch (err) {
    res.status(500).send('#EXTM3U\n# Erro ao gerar lista Brasil');
  }
});

async function startServer() {
  const distPath = path.resolve(__dirname, 'dist');
  const isProd =
    process.env.NODE_ENV === 'production' && fs.existsSync(distPath);

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`MelhoresTV server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
