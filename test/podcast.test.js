import { describe, it, test } from 'node:test';
import assert from 'node:assert/strict';
import { cleanShowNotes, extractSponsorLinks, parsePodcastRssXml, fetchPodcastEpisodes } from '../src/podcast.js';

describe('Podcast RSS Show Notes Extractor Tests', () => {
  it('should clean HTML tags and CDATA markers from show notes', () => {
    const raw = '<![CDATA[<p>Welcome to the show! Visit our site &amp; subscribe.<br/>Enjoy the episode.</p>]]>';
    const cleaned = cleanShowNotes(raw);
    assert.ok(!cleaned.includes('<p>'));
    assert.ok(!cleaned.includes('CDATA'));
    assert.ok(cleaned.includes('Visit our site & subscribe.'));
  });

  it('should extract sponsor and promo links from text', () => {
    const text = `
      Thanks to our sponsors:
      Check out https://nordvpn.com/promo/deal to save 70% off.
      Also visit https://squarespace.com/offer/creator for a discount.
      Follow our host at https://twitter.com/host.
    `;

    const links = extractSponsorLinks(text);
    assert.ok(links.some(l => l.includes('nordvpn.com')));
    assert.ok(links.some(l => l.includes('squarespace.com')));
  });

  it('should parse podcast RSS XML feed properly', () => {
    const sampleXml = `
      <?xml version="1.0" encoding="UTF-8"?>
      <rss version="2.0" xmlns:itunes="http://www.itunes.com/dtds/podcast-1.0.dtd">
        <channel>
          <title><![CDATA[The Tech Deep Dive]]></title>
          <item>
            <title><![CDATA[Episode 42: Building Autonomous Software]]></title>
            <enclosure url="https://traffic.libsyn.com/sample/ep42.mp3" type="audio/mpeg" length="45000000" />
            <pubDate>Mon, 18 Nov 2026 12:00:00 GMT</pubDate>
            <itunes:duration>54:30</itunes:duration>
            <itunes:episode>42</itunes:episode>
            <description><![CDATA[<p>Full breakdown of AI software engineering. Sponsor discount: https://hosting.com/promo/tech</p>]]></description>
          </item>
        </channel>
      </rss>
    `;

    const { podcastTitle, episodes } = parsePodcastRssXml(sampleXml, 'https://podcast.com/feed.xml');
    assert.equal(podcastTitle, 'The Tech Deep Dive');
    assert.equal(episodes.length, 1);
    const ep = episodes[0];
    assert.equal(ep.episodeTitle, 'Episode 42: Building Autonomous Software');
    assert.equal(ep.episodeNumber, 42);
    assert.equal(ep.duration, '54:30');
    assert.equal(ep.audioUrl, 'https://traffic.libsyn.com/sample/ep42.mp3');
    assert.ok(ep.sponsorLinks.includes('https://hosting.com/promo/tech'));
  });

  it('should fetch podcast episodes', async () => {
    const res = await fetchPodcastEpisodes('https://feeds.simplecast.com/54nAGcIl', { maxEpisodes: 5 });
    assert.equal(res.success, true);
    assert.ok(res.episodes.length > 0);
    assert.ok(res.episodes[0].episodeTitle);
    assert.ok(res.episodes[0].audioUrl);
  });
});

test('refuses private network addresses', async () => {
  for (const url of ['http://127.0.0.1:9/x', 'http://[::ffff:127.0.0.1]/x', 'http://localtest.me/x']) {
    const res = await fetchPodcastEpisodes(url);
    assert.equal(res.success, false, url);
    assert.match(res.error, /private network/, url);
    assert.equal((res.episodes || []).length, 0);
  }
});

test('web codes in titles, notes and audio links are decoded', () => {
  const xml = '<rss><channel><title>A &amp; B</title><item><title>Rock &amp; roll &#8217;n&#x2019;</title>'
    + '<enclosure url="https://x.test/a.mp3?a=1&amp;b=2"/><description>&lt;p&gt;Tom&amp;amp;Jerry said &amp;ldquo;hi&amp;rdquo;&lt;/p&gt;</description></item></channel></rss>';
  const { podcastTitle, episodes } = parsePodcastRssXml(xml, 'f');
  assert.equal(podcastTitle, 'A & B');
  assert.equal(episodes[0].episodeTitle, 'Rock & roll \u2019n\u2019');
  assert.equal(episodes[0].audioUrl, 'https://x.test/a.mp3?a=1&b=2');
  assert.equal(episodes[0].showNotes, 'Tom&Jerry said \u201chi\u201d');
});
