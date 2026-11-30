# Podcast Feed Episode Reader

Reads episodes from a public podcast RSS feed.

It returns what the source sends at the time of the run. If the source cannot be read, you get an error. No example data is substituted.

## What you get

One row per episode: podcast and episode titles, episode number, publish date, duration, audio link, show notes as plain text, and links that look like sponsor links (matched by words such as "promo" or "discount", so some can be missed or wrong). Values the feed lacks are empty.

## Limits

- Does not transcribe audio or identify guests.
- Episodes come in the order the feed lists them.
- Show notes and audio belong to the podcast's owner. Check their terms before reusing them.

## Input

| Field | Meaning |
|---|---|
| `feedUrls` | Public RSS feed links. |
| `maxEpisodesPerFeed` | Most episodes per feed. |

## Status

Not yet published on Apify Store. No price is set.
