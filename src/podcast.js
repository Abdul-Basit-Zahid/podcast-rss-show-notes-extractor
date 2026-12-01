/**
 * Podcast RSS Show Notes & Links Extractor
 * Parses podcast RSS XML feeds to extract episodes, MP3 enclosures, show notes, and sponsor links.
 */

import { safeFetch } from './safe-http.js';

/**
 * Extracts links and sponsors mentioned in show notes text
 */
export function extractSponsorLinks(text) {
  if (!text) return [];
  const urlRegex = /https?:\/\/[^\s<>"')]+/gi;
  const matches = text.match(urlRegex) || [];

  const sponsorKeywords = /(promo|discount|offer|sponsor|deal|save|code|partner)/i;
  const links = [];

  for (const url of matches) {
    const cleanUrl = url.replace(/[.,;:]+$/, '');
    if (sponsorKeywords.test(cleanUrl) || cleanUrl.includes('bit.ly') || cleanUrl.includes('linktr.ee')) {
      links.push(cleanUrl);
    }
  }

  return [...new Set(links)];
}

const NAMED_ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', rsquo: '\u2019', lsquo: '\u2018', rdquo: '\u201d', ldquo: '\u201c', mdash: '\u2014', ndash: '\u2013', hellip: '\u2026' };

/** Turns codes such as &amp; or &#8217; back into the characters they stand for, in one pass. */
export function decodeEntities(text) {
  return String(text).replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (whole, code) => {
    if (code[0] === '#') {
      const number = code[1].toLowerCase() === 'x' ? parseInt(code.slice(2), 16) : Number(code.slice(1));
      return number > 0 && number <= 0x10ffff ? String.fromCodePoint(number) : whole;
    }
    return NAMED_ENTITIES[code.toLowerCase()] ?? whole;
  });
}

/**
 * Cleans HTML tags and CDATA markers from show notes text
 */
export function cleanShowNotes(rawText) {
  if (!rawText) return '';
  let text = rawText.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1');
  // Some feeds send their HTML in coded form (&lt;p&gt;). Turn it back into tags first.
  if (/&lt;\/?[a-z]/i.test(text)) text = decodeEntities(text);
  text = text
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n\n')
    .replace(/<\/?[a-z][^>]*>/gi, '');
  return decodeEntities(text).trim();
}

/**
 * Parses podcast RSS XML feed
 */
export function parsePodcastRssXml(xml, feedUrl) {
  const episodes = [];
  if (!xml) return { podcastTitle: 'Unknown Podcast', episodes };

  // Podcast channel title
  const channelTitleMatch = xml.match(/<channel[\s\S]*?<title>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/title>/i);
  const podcastTitle = channelTitleMatch ? cleanShowNotes(channelTitleMatch[1]) : 'Podcast Feed';

  const itemChunks = xml.split(/<item>/i);

  for (let i = 1; i < itemChunks.length; i++) {
    const chunk = itemChunks[i].split(/<\/item>/i)[0];

    // Episode title
    const titleMatch = chunk.match(/<title>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/title>/i);
    const episodeTitle = titleMatch ? cleanShowNotes(titleMatch[1]) : `Episode #${i}`;

    // MP3 Enclosure
    const encMatch = chunk.match(/<enclosure[^>]+url=["']([^"']+)["']/i);
    const audioUrl = encMatch ? decodeEntities(encMatch[1]) : null;

    // PubDate
    const dateMatch = chunk.match(/<pubDate>([^<]+)<\/pubDate>/i);
    let publishedAt = null;
    if (dateMatch && !isNaN(new Date(dateMatch[1]).getTime())) {
      publishedAt = new Date(dateMatch[1]).toISOString();
    }

    // Duration
    const durMatch = chunk.match(/<itunes:duration>([^<]+)<\/itunes:duration>/i);
    const duration = durMatch ? durMatch[1].trim() : null;

    // Episode number
    const epMatch = chunk.match(/<itunes:episode>(\d+)<\/itunes:episode>/i);
    const episodeNumber = epMatch ? parseInt(epMatch[1], 10) : null;

    // Show notes / Description
    const descMatch = chunk.match(/<(?:content:encoded|description)>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/(?:content:encoded|description)>/i);
    const rawNotes = descMatch ? descMatch[1] : '';
    const cleanNotes = cleanShowNotes(rawNotes);

    const sponsorLinks = extractSponsorLinks(rawNotes + ' ' + cleanNotes);

    episodes.push({
      podcastTitle,
      episodeTitle,
      episodeNumber,
      publishedAt,
      duration,
      audioUrl,
      showNotes: cleanNotes,
      sponsorLinks,
      feedUrl,
      extractedAt: new Date().toISOString(),
    });
  }

  return { podcastTitle, episodes };
}

/**
 * Fetches and parses a podcast RSS XML feed
 */
export async function fetchPodcastEpisodes(feedUrl, options = {}) {
  const { maxEpisodes = 30 } = options;
  // An address typed without "https://" is still an address.
  const typed = String(feedUrl).trim();
  feedUrl = /^[a-z][a-z0-9+.-]*:\/\//i.test(typed) ? typed : `https://${typed}`;

  let problem = 'no <item> entries were found';
  try {
    const resp = await safeFetch(feedUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; OpenWebCheck/2.0)',
        'Accept': 'application/rss+xml, application/xml, text/xml, */*',
      },
      timeoutMs: 20000,
      respectRobots: false, // a podcast feed is published for apps to download
      maxBytes: 40 * 1024 * 1024,
    });

    if (resp.ok) {
      const xml = await resp.text();
      const result = parsePodcastRssXml(xml, feedUrl);
      if (result.episodes.length > 0) {
        return {
          success: true,
          podcastTitle: result.podcastTitle,
          totalFound: result.episodes.length,
          episodes: result.episodes.slice(0, maxEpisodes),
        };
      }
    }
    if (!resp.ok) problem = `the server answered HTTP ${resp.status}`;
  } catch (err) {
    problem = err.message;
  }

  // No real data: report it. Never substitute example data.
  return {
    success: false,
    episodes: [],
    error: `No episodes could be read from this feed (${problem}).`,
  };
}
