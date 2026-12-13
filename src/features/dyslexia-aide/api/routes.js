'use strict';

const fetch = require('node-fetch');

function registerRoutes(app) {
  app.get('/youtube/search', async (req, res) => {
    const { q } = req.query;
    if (!q) return res.status(400).json({ error: 'Query required' });
    if (!process.env.YOUTUBE_API_KEY) {
      return res.status(503).json({ error: 'Visual Story search is not configured. Add YOUTUBE_API_KEY to .env.' });
    }

    try {
      const searchUrl = `https://www.googleapis.com/youtube/v3/search?part=snippet&maxResults=3&q=${encodeURIComponent(q + ' educational story for kids')}&type=video&key=${process.env.YOUTUBE_API_KEY}`;
      const apiRes = await fetch(searchUrl);
      const data = await apiRes.json();

      if (data.error) {
        console.error('YouTube API Error:', data.error);
        return res.status(data.error.code || 500).json({ error: data.error.message });
      }

      if (data.items && data.items.length > 0) {
        res.json({
          videoId: data.items[0].id.videoId,
          items: data.items.map(({ id, snippet }) => ({
            id: { videoId: id.videoId },
            snippet: { title: snippet.title },
          })),
        });
      } else {
        res.status(404).json({ error: 'No videos found' });
      }
    } catch (err) {
      console.error('YouTube Search Proxy error:', err);
      res.status(500).json({ error: 'YouTube search failed' });
    }
  });

  app.post('/replicate/prediction', async (req, res) => {
    const { prompt } = req.body || {};
    if (!prompt) return res.status(400).json({ error: 'Prompt required' });

    try {
      const apiRes = await fetch('https://api.replicate.com/v1/predictions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Token ${process.env.REPLICATE_API_KEY}`,
        },
        body: JSON.stringify({
          version: 'beecf59c4aee8d81bfad4f00bc310bc95145cd2336602e1c986950f688a2673d',
          input: {
            prompt,
            n_prompt: 'low quality, blurry, static, distorted',
            guidance_scale: 7.5,
            num_inference_steps: 25,
          },
        }),
      });
      const data = await apiRes.json();
      if (apiRes.status !== 201) {
        return res.status(apiRes.status).json({ error: data.detail || 'Failed to connect to AI service' });
      }
      res.json(data);
    } catch (err) {
      console.error('Proxy create error:', err);
      res.status(500).json({ error: 'Check your internet or API key' });
    }
  });

  app.get('/replicate/prediction/:id', async (req, res) => {
    const { id } = req.params;
    try {
      const apiRes = await fetch(`https://api.replicate.com/v1/predictions/${id}`, {
        headers: { Authorization: `Token ${process.env.REPLICATE_API_KEY}` },
      });
      const data = await apiRes.json();
      res.json(data);
    } catch (err) {
      console.error('Proxy poll error:', err);
      res.status(500).json({ error: 'Proxy polling failed' });
    }
  });
}

module.exports = { registerRoutes };
