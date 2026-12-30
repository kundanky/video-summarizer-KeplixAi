import { APIError, ValidationError } from '../errors';

/**
 * Server-side YouTube transcript fetching.
 *
 * The watch page's caption track URLs now return an empty body without a
 * proof-of-origin token, so we ask YouTube's Innertube player endpoint as an
 * Android client instead; the caption URLs it returns still serve the
 * timedtext payload. The API key below is YouTube's public web-client key
 * (the same one embedded in every watch page), not a secret.
 */
const INNERTUBE_API_KEY = 'AIzaSyA8eiZmM1FaDVjRy-df2KTyQ_vz_yYM39w';
const INNERTUBE_PLAYER_URL = `https://www.youtube.com/youtubei/v1/player?key=${INNERTUBE_API_KEY}&prettyPrint=false`;

/** ~30k tokens of transcript is plenty of context for a summary. */
const MAX_TRANSCRIPT_CHARS = 120_000;

const VIDEO_ID_PATTERN = /^[A-Za-z0-9_-]{11}$/;

export class TranscriptUnavailableError extends APIError {
  constructor(message: string) {
    super(message, 422);
    this.name = 'TranscriptUnavailableError';
  }
}

export interface VideoTranscript {
  videoId: string;
  title?: string;
  language?: string;
  text: string;
  truncated: boolean;
}

interface CaptionTrack {
  baseUrl: string;
  languageCode?: string;
  kind?: string;
}

/** Extract the 11-character video ID from any common YouTube URL shape. */
export function extractVideoId(input: string): string {
  const value = input.trim();
  if (VIDEO_ID_PATTERN.test(value)) return value;

  let url: URL;
  try {
    url = new URL(value);
  } catch {
    throw new ValidationError('Please enter a valid YouTube URL.');
  }

  const host = url.hostname.replace(/^(www\.|m\.|music\.)/, '');
  let candidate: string | null = null;

  if (host === 'youtu.be') {
    candidate = url.pathname.split('/').filter(Boolean)[0] ?? null;
  } else if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
    if (url.pathname === '/watch') {
      candidate = url.searchParams.get('v');
    } else {
      const [, section, id] = url.pathname.split('/');
      if (['shorts', 'embed', 'live', 'v'].includes(section)) candidate = id ?? null;
    }
  }

  if (!candidate || !VIDEO_ID_PATTERN.test(candidate)) {
    throw new ValidationError('Please enter a valid YouTube URL.');
  }
  return candidate;
}

async function fetchPlayerResponse(videoId: string): Promise<any> {
  const clients = [
    { clientName: 'ANDROID', clientVersion: '20.10.38', androidSdkVersion: 30, hl: 'en', gl: 'US' },
    { clientName: 'IOS', clientVersion: '20.10.4', deviceModel: 'iPhone16,2', hl: 'en', gl: 'US' },
  ];

  let lastError: unknown;
  for (const client of clients) {
    try {
      const response = await fetch(INNERTUBE_PLAYER_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ context: { client }, videoId }),
      });
      if (!response.ok) throw new Error(`Innertube player returned ${response.status}`);
      const data = await response.json();
      if (data?.playabilityStatus?.status === 'OK') return data;
      // A definitive non-OK status (private/unavailable/age-gated) won't
      // change between clients, so surface it instead of retrying.
      const reason = data?.playabilityStatus?.reason;
      throw new TranscriptUnavailableError(
        reason
          ? `This video can't be summarized: ${reason}`
          : "This video is unavailable or private, so it can't be summarized.",
      );
    } catch (error) {
      if (error instanceof TranscriptUnavailableError) throw error;
      lastError = error;
    }
  }
  console.error('Failed to fetch YouTube player response:', lastError);
  throw new APIError("Couldn't reach YouTube to fetch this video. Please try again.", 502);
}

function pickCaptionTrack(tracks: CaptionTrack[]): CaptionTrack | undefined {
  const isEnglish = (t: CaptionTrack) => t.languageCode?.toLowerCase().startsWith('en');
  return (
    tracks.find((t) => isEnglish(t) && t.kind !== 'asr') ??
    tracks.find(isEnglish) ??
    tracks.find((t) => t.kind !== 'asr') ??
    tracks[0]
  );
}

function decodeEntities(text: string): string {
  return text
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, code) => String.fromCodePoint(parseInt(code, 16)))
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
}

/** Parse a timedtext payload, which arrives as JSON3 or XML depending on client. */
function parseTimedText(body: string): string {
  const trimmed = body.trim();
  if (!trimmed) return '';

  if (trimmed.startsWith('{')) {
    const data = JSON.parse(trimmed);
    const parts: string[] = [];
    for (const event of data.events ?? []) {
      for (const seg of event.segs ?? []) {
        if (seg.utf8) parts.push(seg.utf8);
      }
    }
    return parts.join(' ');
  }

  // XML: <p t=".." d="..">text</p>, sometimes with nested <s> segments.
  const parts: string[] = [];
  for (const match of trimmed.matchAll(/<p\b[^>]*>([\s\S]*?)<\/p>/g)) {
    parts.push(decodeEntities(match[1].replace(/<[^>]+>/g, '')));
  }
  return parts.join(' ');
}

function cleanTranscript(raw: string): string {
  return raw
    .replace(/\[[^\]]*\]/g, ' ') // [Music], [Applause], ...
    .replace(/\s+/g, ' ')
    .trim();
}

export async function fetchVideoTranscript(videoId: string): Promise<VideoTranscript> {
  const player = await fetchPlayerResponse(videoId);
  const tracks: CaptionTrack[] =
    player?.captions?.playerCaptionsTracklistRenderer?.captionTracks ?? [];
  const track = pickCaptionTrack(tracks);

  if (!track?.baseUrl) {
    throw new TranscriptUnavailableError(
      "This video doesn't have captions, so there's no transcript to summarize. Try a video with subtitles enabled.",
    );
  }

  const captionUrl = track.baseUrl.includes('fmt=')
    ? track.baseUrl
    : `${track.baseUrl}&fmt=json3`;
  const response = await fetch(captionUrl);
  if (!response.ok) {
    throw new APIError("Couldn't download this video's captions. Please try again.", 502);
  }

  const text = cleanTranscript(parseTimedText(await response.text()));
  if (!text) {
    throw new TranscriptUnavailableError(
      "This video's captions came back empty, so there's no transcript to summarize.",
    );
  }

  const truncated = text.length > MAX_TRANSCRIPT_CHARS;
  return {
    videoId,
    title: player?.videoDetails?.title,
    language: track.languageCode,
    // Keep the beginning and the end of very long videos rather than only
    // the introduction.
    text: truncated
      ? `${text.slice(0, MAX_TRANSCRIPT_CHARS * 0.75)}\n\n[... middle of transcript omitted ...]\n\n${text.slice(-MAX_TRANSCRIPT_CHARS * 0.25)}`
      : text,
    truncated,
  };
}
