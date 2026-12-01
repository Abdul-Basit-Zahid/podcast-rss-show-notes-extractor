# Podcast Feed Episode Reader

Turn a public podcast RSS feed into one row per episode: title, date, duration, audio file link and clean show notes.

It returns what the source sends at the time of the run. If a source cannot be read, you get an error instead. No example data is substituted.

## What you get

| Field | What it is |
| --- | --- |
| `podcastTitle`, `episodeTitle`, `episodeNumber` | From the feed (number only when the feed has it) |
| `publishedAt`, `duration` | Duration is written as the feed writes it: seconds or h:mm:ss |
| `audioUrl` | The episode audio link from the feed |
| `showNotes` | Show notes with page code removed |
| `sponsorLinks` | A keyword guess: links containing words such as promo or sponsor, and some short-link services |

## How to use it

1. Find the podcast's RSS feed address.
2. Paste one feed per line into **Feed addresses**.
3. Start the run, then open the **Output** tab.

## Input

| Field | What it does |
| --- | --- |
| `feedUrls` | RSS feed addresses, one per line |
| `maxEpisodesPerFeed` | Most episodes per feed, taken in feed order |

## Input example

```json
{
  "feedUrls": [
    "https://feeds.npr.org/510289/podcast.xml"
  ],
  "maxEpisodesPerFeed": 10
}
```

## Output example

One row from a test run on 1 December 2026. Long text and lists are shortened here with `…`.

```json
{
  "podcastTitle": "The Daily",
  "episodeTitle": "Why A.I. Is Pitting Schools Against Google",
  "episodeNumber": null,
  "publishedAt": "2026-11-30T10:45:00.000Z",
  "duration": "00:26:22",
  "audioUrl": "https://dts.podtrac.com/redirect.mp3/pdst.fm/e/pfx.vpixl.com/6qj4J/pscrb.fm/rss/p/tracking…",
  "showNotes": "As the public grows increasingly concerned with artificial intelligence, a question has em…",
  "sponsorLinks": [],
  "feedUrl": "https://feeds.simplecast.com/54nAGcIl",
  "extractedAt": "2026-12-01T07:01:12.522Z"
}
```

## Limits

- It needs the RSS feed itself, not a podcast app page.
- It does not download audio or make transcripts.
- It does not find guest names or chapter times.
- Very large feeds (over 40 MB) are not read.
- A feed that cannot be read is named in the run log and gets no row.

## Rules and privacy

- Show notes and audio belong to the publisher. Check your right to reuse them.
- A podcast feed is published for apps to download, so the site's robots.txt is not applied to the feed itself.

## FAQ

**Why is sponsorLinks empty?**
No link matched the keyword guess. It can also miss real sponsor links.

**Can I get all episodes?**
Raise `maxEpisodesPerFeed`. You get only what the feed still lists.

**Does it work with private feeds?**
Only if the address itself works without signing in.
