# Publishing Checklist: podcast-rss-show-notes-extractor

## 1. Actor Metadata
- **Name:** `podcast-rss-show-notes-extractor`
- **Title:** `Podcast RSS Show Notes & Links Extractor`
- **Description:** `Extracts episode titles, publication dates, MP3 audio links, duration, sponsor links, and show notes from podcast RSS feeds.`
- **Version:** `0.1.0`
- **Category:** Media & Podcasting / Audio Intelligence / Content Extraction

## 2. Tested Performance
- Unit Tests: 4/4 passed via `node --test "test/*.test.js"`.
- Live and XML parsing tested against RSS feeds with enclosure links and sponsor URL detection.

## 3. PPE Pricing Setup
- **Primary Event:** `podcast-episode`
  - Title: `Podcast Episode`
  - Price: `$0.002`
  - Description: `Charged for each podcast episode extracted with MP3 link, show notes, and sponsor links.`
- **Start Event:** `apify-actor-start`
  - Title: `Actor Start`
  - Price: `$0.00005`
  - Description: `Charged once per run start.`
- **Minimum Run Limit:** `$0.01`
- Remove default `apify-default-dataset-item` result charge.
