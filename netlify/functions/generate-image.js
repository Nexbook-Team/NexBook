// netlify/functions/generate-image.js
// Google Imagen 3 Fast Image Generation with Pollinations.ai Fallback

exports.handler = async (event) => {
  // Handle CORS preflight
  if (event.httpMethod === 'OPTIONS') {
    return {
      statusCode: 200,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
      },
      body: ''
    };
  }

  const CORS_HEADERS = {
    'Access-Control-Allow-Origin': '*',
    'Content-Type': 'application/json'
  };

  try {
    const { prompt, style, ratio, count } = JSON.parse(event.body);

    // Style enhancement prompts for better image quality
    const styleEnhancementMap = {
      'Realistic':    ', photorealistic, highly detailed, 8k ultra, professional photography',
      'Anime':        ', anime style, vibrant colors, detailed illustration, cel shaded',
      '3D':           ', 3D render, octane render, highly detailed, CGI, studio lighting',
      'Cinematic':    ', cinematic lighting, dramatic, film still, anamorphic lens, professional',
      'Oil Painting': ', oil painting style, artistic, classical art, painterly brushwork'
    };
    const enhancement = styleEnhancementMap[style] || ', highly detailed, 8k, professional';
    const finalPrompt = (prompt || '').trim() + enhancement;
    const sampleCount = Math.min(parseInt(count) || 1, 4);

    // ════════════════════════════════════════════════════════════
    // PRIMARY: Google Imagen 3 Fast (Free tier — no billing needed)
    // ════════════════════════════════════════════════════════════
    const apiKey = process.env.IMAGEN_API_KEY;

    if (apiKey) {
      // Map aspect ratio to Imagen 3 supported values
      const aspectRatioMap = {
        '1:1': '1:1', '16:9': '16:9', '9:16': '9:16', '4:3': '4:3', '3:4': '3:4'
      };
      const aspectRatio = aspectRatioMap[ratio] || '1:1';

      const apiResponse = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/imagen-3.0-fast-generate-001:predict?key=${apiKey}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            instances: [{ prompt: finalPrompt }],
            parameters: { sampleCount, aspectRatio }
          })
        }
      );

      // 429 → propagate so frontend can show countdown & retry
      if (apiResponse.status === 429) {
        return {
          statusCode: 429,
          headers: CORS_HEADERS,
          body: JSON.stringify({ error: 'Rate limit hit. Retrying via fallback...' })
        };
      }

      if (apiResponse.ok) {
        const data = await apiResponse.json();
        if (data.predictions && data.predictions.length > 0) {
          const images = data.predictions.map(pred => ({
            base64: pred.bytesBase64Encoded,
            mimeType: pred.mimeType || 'image/png'
          }));
          return {
            statusCode: 200,
            headers: CORS_HEADERS,
            body: JSON.stringify({ images, source: 'google' })
          };
        }
      }

      // Google failed for any reason → fall through to Pollinations
      console.warn('Google Imagen failed, falling back to Pollinations');
    }

    // ════════════════════════════════════════════════════════════
    // FALLBACK: Pollinations.ai (100% Free, no API key needed)
    // ════════════════════════════════════════════════════════════
    const pollinationsImages = [];
    const ratioToSize = {
      '16:9': { w: 1280, h: 720 },
      '9:16': { w: 720,  h: 1280 },
      '4:3':  { w: 1024, h: 768 },
      '3:4':  { w: 768,  h: 1024 },
      '1:1':  { w: 1024, h: 1024 }
    };
    const { w, h } = ratioToSize[ratio] || ratioToSize['1:1'];

    for (let i = 0; i < sampleCount; i++) {
      const seed = Math.floor(Math.random() * 9999999) + i;
      const url = `https://image.pollinations.ai/prompt/${encodeURIComponent(finalPrompt)}?nologo=true&seed=${seed}&model=flux&width=${w}&height=${h}`;
      pollinationsImages.push({ url, seed });
    }

    return {
      statusCode: 200,
      headers: CORS_HEADERS,
      body: JSON.stringify({ pollinationsImages, source: 'pollinations' })
    };

  } catch (err) {
    console.error('generate-image error:', err);
    return {
      statusCode: 500,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ error: err.message || 'Image generation failed' })
    };
  }
};
