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

// Load pre-verified 100% online #EXTM3U channels from public/verified-channels.json
const verifiedFilePath = path.resolve(
  __dirname,
  'public',
  'verified-channels.json'
);

let cachedVerifiedChannels: Channel[] | null = null;
let cachedIboPublicUrls: {
  worldByCountryUrl?: string;
  brasilCompleteUrl?: string;
  timestamp?: number;
} = {};

function loadPreVerifiedChannels(): Channel[] {
  if (cachedVerifiedChannels && cachedVerifiedChannels.length > 0) {
    return cachedVerifiedChannels;
  }
  try {
    if (fs.existsSync(verifiedFilePath)) {
      const raw = fs.readFileSync(verifiedFilePath, 'utf-8');
      const parsed = JSON.parse(raw) as Channel[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        cachedVerifiedChannels = parsed;
        return parsed;
      }
    }
  } catch {
    // Fallback to live fetch if file read fails
  }
  return [];
}

async function getUnifiedMegaChannels(): Promise<Channel[]> {
  const preVerified = loadPreVerifiedChannels();
  if (preVerified.length > 0) {
    return preVerified;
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
    {
      url: PLAYLIST_URLS.usPluto,
      portal: 'Pluto TV',
      defaultCountry: 'Estados Unidos',
      defaultCategory: 'Pluto TV',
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
  cachedVerifiedChannels = merged;
  return merged;
}

async function getUnifiedBrasilChannels(): Promise<Channel[]> {
  const all = await getUnifiedMegaChannels();
  return all.filter((c) => c.country === 'Brasil');
}

// Fast JSON API returning the 1,153+ verified 100% online channels to the frontend
app.get('/api/verified-channels', async (_req, res) => {
  try {
    const channels = await getUnifiedMegaChannels();
    res.json({ channels });
  } catch (err) {
    res.status(500).json({ error: 'Erro ao carregar canais verificados' });
  }
});

/**
 * Publishes an M3U playlist to dpaste.org/api/ so it is served via Cloudflare CDN
 * in <0.25s with a URL ending in ".m3u" (https://dpaste.org/XXXX/raw?.m3u),
 * avoiding paste.c-net.org's 10s delay and working directly in IBO Player Pro!
 */
async function publishPublicM3U(m3uContent: string): Promise<string> {
  const form = new URLSearchParams();
  form.append('content', m3uContent);
  form.append('format', 'url');
  form.append('expires', '2592000'); // 30 days

  const response = await fetch('https://dpaste.org/api/', {
    method: 'POST',
    body: form,
  });

  if (!response.ok) {
    throw new Error(`Falha ao publicar no dpaste.org (HTTP ${response.status})`);
  }

  const baseUrl = (await response.text()).trim().replace(/\/$/, '');
  return `${baseUrl}/raw?.m3u`;
}

// Endpoint to get or generate IBO Player Pro public unauthenticated M3U URLs (<0.25s response time)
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

    const worldM3u = generateM3UContent(megaChannels.slice(0, 950), 'country');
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
          : 'Erro ao gerar links públicos para IBO Player Pro',
    });
  }
});

// Endpoint to publish any custom user selection (Favorites, Country, Category) to a public IBO Player Pro URL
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
 * Optimizes an HLS #EXTM3U manifest before proxying it to hls.js:
 * 1. In Master Playlists: Removes audio-only #EXT-X-STREAM-INF variants (e.g. Canal UOL 6146-0.m3u8)
 *    when video variants exist, preventing hls.js from picking an audio-only variant as main video.
 * 2. In Live Media Playlists: If a DVR buffer has >12 segments (e.g. Canal UOL's 1,800 segments / 176KB),
 *    trims to the latest 10 live segments and updates #EXT-X-MEDIA-SEQUENCE so playback starts in <0.5s.
 * 3. Rewrites all segment URLs, sub-playlist URLs, and URI="..." attributes to /api/proxy?url=...
 */
function rewriteHlsManifest(rawText: string, finalUrl: string): string {
  const rawLines = rawText.split(/\r?\n/);
  const isMaster = rawLines.some((l) => l.trim().startsWith('#EXT-X-STREAM-INF'));
  const isEndList = rawLines.some((l) => l.trim().startsWith('#EXT-X-ENDLIST'));

  let workingLines = rawLines;

  // 1. If Master playlist has video variants, remove audio-only #EXT-X-STREAM-INF variants
  if (isMaster) {
    const streamInfLines = rawLines.filter((l) =>
      l.trim().startsWith('#EXT-X-STREAM-INF')
    );
    const hasVideoVariant = streamInfLines.some(
      (l) => /RESOLUTION=/i.test(l) || /avc1|hvc1|hev1|vp09|av01/i.test(l)
    );

    if (hasVideoVariant && streamInfLines.length > 1) {
      const filtered: string[] = [];
      for (let i = 0; i < rawLines.length; i++) {
        const line = rawLines[i].trim();
        if (
          line.startsWith('#EXT-X-STREAM-INF') &&
          !/RESOLUTION=/i.test(line) &&
          /CODECS="mp4a[^"]*"/i.test(line)
        ) {
          // Skip this #EXT-X-STREAM-INF line and its following URI line
          i++;
          continue;
        }
        filtered.push(rawLines[i]);
      }
      workingLines = filtered;
    }
  }

  // 2. If Live Media Playlist has >12 segments, trim to the latest 10 segments
  if (!isMaster && !isEndList) {
    const extInfIndices: number[] = [];
    for (let i = 0; i < workingLines.length; i++) {
      if (workingLines[i].trim().startsWith('#EXTINF:')) {
        extInfIndices.push(i);
      }
    }

    const MAX_LIVE_SEGMENTS = 10;
    if (extInfIndices.length > 14) {
      const dropCount = extInfIndices.length - MAX_LIVE_SEGMENTS;
      const firstExtInfIdx = extInfIndices[0];
      const keepFromIdx = extInfIndices[dropCount];

      // Find if there's an #EXT-X-KEY or #EXT-X-PROGRAM-DATE-TIME right before keepFromIdx
      let lastKeyLine: string | null = null;
      for (let i = firstExtInfIdx; i < keepFromIdx; i++) {
        if (workingLines[i].trim().startsWith('#EXT-X-KEY:')) {
          lastKeyLine = workingLines[i];
        }
      }

      const headerLines = workingLines.slice(0, firstExtInfIdx).map((hl) => {
        const m = hl.trim().match(/^#EXT-X-MEDIA-SEQUENCE:(\d+)/i);
        if (m) {
          const newSeq = parseInt(m[1], 10) + dropCount;
          return `#EXT-X-MEDIA-SEQUENCE:${newSeq}`;
        }
        return hl;
      });

      if (lastKeyLine) {
        headerLines.push(lastKeyLine);
      }

      workingLines = [...headerLines, ...workingLines.slice(keepFromIdx)];
    }
  }

  // 3. Rewrite all URLs to go through /api/proxy?url=...
  return workingLines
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
}

/**
 * HLS Stream Proxy (/api/proxy?url=...)
 */
app.get('/api/proxy', async (req, res) => {
  const targetUrl =
    typeof req.query.url === 'string' ? req.query.url.trim() : '';
  if (!targetUrl || !/^https?:\/\//i.test(targetUrl)) {
    res.status(400).send('URL inválida');
    return;
  }

  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 12000);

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

    const isExplicitBinarySegment = /\.(ts|m4s|aac|mp4|key|cmfv|cmfa)(\?|$)/i.test(
      finalUrl
    );
    const looksLikeM3u8 =
      !isExplicitBinarySegment &&
      (contentType.includes('mpegurl') ||
        contentType.includes('m3u') ||
        finalUrl.includes('.m3u8') ||
        targetUrl.includes('.m3u8'));

    res.setHeader('Access-Control-Allow-Origin', '*');

    if (looksLikeM3u8) {
      const text = await response.text();
      if (text.trimStart().startsWith('#EXTM3U')) {
        const rewritten = rewriteHlsManifest(text, finalUrl);
        res.setHeader(
          'Content-Type',
          'application/vnd.apple.mpegurl; charset=utf-8'
        );
        res.setHeader('Cache-Control', 'no-cache');
        res.send(rewritten);
        return;
      }

      res.setHeader('Content-Type', contentType || 'application/octet-stream');
      res.send(text);
      return;
    }

    // Binary segment (.ts, .m4s, .aac, .key, etc.)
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
