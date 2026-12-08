import { transcribe } from 'ai';

export const config = {
  api: {
    bodyParser: { sizeLimit: '4mb' },
  },
};

const MAX_AUDIO_BYTES = 2_800_000;
const requestHistory = new Map<string, number[]>();

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed.' });
  }

  const forwardedFor = req.headers['x-forwarded-for'];
  const clientIp = String(Array.isArray(forwardedFor) ? forwardedFor[0] : forwardedFor || 'unknown').split(',')[0].trim();
  const now = Date.now();
  const recentRequests = (requestHistory.get(clientIp) || []).filter((time) => now - time < 10 * 60 * 1000);
  if (recentRequests.length >= 5) {
    return res.status(429).json({ error: 'Too many transcription requests. Please wait a few minutes and try again.' });
  }
  recentRequests.push(now);
  requestHistory.set(clientIp, recentRequests);
  if (requestHistory.size > 500) {
    for (const [ip, times] of requestHistory) {
      if (!times.some((time) => now - time < 10 * 60 * 1000)) requestHistory.delete(ip);
    }
  }

  const body = req.body || {};
  const audioBase64 = body.audioBase64;
  const mimeType = typeof body.mimeType === 'string' ? body.mimeType : 'audio/mpeg';
  if (typeof audioBase64 !== 'string' || !audioBase64.length) {
    return res.status(400).json({ error: 'No audio data was received.' });
  }
  if (!mimeType.startsWith('audio/')) {
    return res.status(400).json({ error: 'Please upload a supported audio file.' });
  }
  if (audioBase64.length > Math.ceil(MAX_AUDIO_BYTES * 4 / 3) + 8) {
    return res.status(413).json({ error: 'Audio file is too large. The current limit is 2.8 MB.' });
  }

  try {
    const binaryAudio = atob(audioBase64);
    const audio = Uint8Array.from(binaryAudio, (character) => character.charCodeAt(0));
    if (!audio.length || audio.length > MAX_AUDIO_BYTES) {
      return res.status(413).json({ error: 'Audio file is empty or exceeds the 2.8 MB limit.' });
    }

    const result = await transcribe({
      model: 'microsoft/mai-transcribe-2.5',
      audio,
      maxRetries: 1,
    });

    return res.status(200).json({
      text: result.text,
      segments: result.segments,
      language: result.language,
      durationInSeconds: result.durationInSeconds,
      model: 'microsoft/mai-transcribe-2.5',
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown transcription error';
    console.error('[AKVERSE transcription] Request failed:', message);
    return res.status(502).json({ error: 'The transcription service could not process this audio. Please try again later.' });
  }
}
