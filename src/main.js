/**
 * Podcast RSS Show Notes Extractor
 * Apify Actor Main Entrypoint
 */
import { Actor } from 'apify';
import { savedKeys, saveRows } from './billing.js';
import { fetchPodcastEpisodes } from './podcast.js';

await Actor.init();

const episodeKey = (episode) => JSON.stringify([episode.feedUrl, episode.audioUrl, episode.episodeTitle, episode.publishedAt]);

try {
  const input = (await Actor.getInput()) || {};
  const {
    feedUrls = ['https://feeds.simplecast.com/54nAGcIl'],
    maxEpisodesPerFeed = 30,
  } = input;

  const rawFeeds = Array.isArray(feedUrls) ? feedUrls : [feedUrls].filter(Boolean);
  const feeds = [...new Set(rawFeeds)].map((f) => String(f).trim()).filter(Boolean);

  if (feeds.length === 0) {
    console.log('No valid podcast feed URLs provided in input.');
    await Actor.exit();
  }

  console.log(`Starting Podcast RSS Show Notes Extractor for ${feeds.length} feed(s)...`);
  console.log(`Max Episodes/Feed: ${maxEpisodesPerFeed}`);

  // Restart safety
  const kvStore = await Actor.openKeyValueStore();
  const stateKey = 'STATE_PROCESSED_PODCAST_FEEDS';
  const processedFeeds = new Set((await kvStore.getValue(stateKey)) || []);

  let totalEpisodesPushed = 0;
  const saved = await savedKeys(episodeKey);
  if (saved.size) console.log(`Resuming: ${saved.size} episode(s) are already saved and will not be charged again.`);
  let stoppedByLimit = false;

  const failures = [];

  for (let i = 0; i < feeds.length; i++) {
    const feed = feeds[i];
    if (processedFeeds.has(feed)) {
      console.log(`[${i + 1}/${feeds.length}] Skipping previously completed feed: "${feed}"`);
      continue;
    }

    console.log(`\n[${i + 1}/${feeds.length}] Parsing podcast feed: "${feed}"...`);
    const result = await fetchPodcastEpisodes(feed, {
      maxEpisodes: maxEpisodesPerFeed,
    });

    if (!result.success) {
      console.warn(`Failed: ${feed}: ${result.error}`);
      failures.push(`${feed}: ${result.error}`);
      continue; // not marked as done, so a later run can try again
    }

    if (result.success && result.episodes.length > 0) {
      console.log(`✓ Retrieved ${result.episodes.length} episodes from "${result.podcastTitle}".`);

      const outcome = await saveRows(result.episodes, { event: 'podcast-episode', keyOf: episodeKey, saved });
      totalEpisodesPushed += outcome.added;
      stoppedByLimit = outcome.stopped;
    } else {
      console.log(`No episodes found for feed "${feed}".`);
    }

    if (stoppedByLimit) {
      // Not marked as done, so a resurrected run with a higher limit finishes it.
      console.warn('Reached your maximum cost. Stopping here.');
      break;
    }

    processedFeeds.add(feed);
    await kvStore.setValue(stateKey, Array.from(processedFeeds));
  }

  // Nothing real was retrieved: end as failed so nobody mistakes it for success.
  if (saved.size === 0 && !stoppedByLimit && failures.length > 0) {
    await Actor.fail(`Nothing could be extracted. ${failures[0]}`);
  }

  console.log(`\n======================================================`);
  console.log(`Podcast RSS extraction completed successfully!`);
  console.log(`Total Episodes Pushed: ${totalEpisodesPushed}`);
  console.log(`======================================================`);
} catch (err) {
  console.error('Fatal error during execution:', err);
  await Actor.fail(`Run failed: ${err.message}`);
} finally {
  await Actor.exit();
}
