const keys = {
  geminiKey: process.env.GEMINI_API_KEY || process.env.Gemini_Key || "",
  groqKey: process.env.GROQ_API_KEY || process.env.Groq_Key || "",
  openRouterKey: process.env.OPENROUTER_API_KEY || process.env.OpenRouter_Key || "",
  cohereKey: process.env.COHERE_API_KEY || process.env.Cohere_Key || "",
  huggingFaceKey: process.env.HUGGINGFACE_API_KEY || process.env.HuggingFace_Key || "",
  mistralKey: process.env.MISTRAL_API_KEY || process.env.Mistral_Key || "",
  sambaNovaKey: process.env.SAMBANOVA_API_KEY || process.env.SambaNova_Key || "",
  zenMuxKey: process.env.ZENMUX_API_KEY || process.env.Zenmux_Key || process.env.ZenMux_Key || "",
  nvidiaKey: process.env.NVIDIA_API_KEY || process.env.NVIDIA_Key || "",
  anthropicKey: process.env.ANTHROPIC_API_KEY || process.env.Anthropic_Key || "",
  openaiKey: process.env.OPENAI_API_KEY || process.env.OpenAI_Key || "",
  deepseekKey: process.env.DEEPSEEK_API_KEY || process.env.DeepSeek_Key || "",
  githubKey: process.env.GITHUB_API_KEY || process.env.GitHub_Key || ""
};

export const config = {
  runtime: 'edge'
};

const PROVIDER_TARGETS = {
  groq: { host: 'https://api.groq.com', prefix: '' },
  openrouter: { host: 'https://openrouter.ai', prefix: '' },
  cohere: { host: 'https://api.cohere.com', prefix: '' },
  mistral: { host: 'https://api.mistral.ai', prefix: '' },
  sambanova: { host: 'https://api.sambanova.ai', prefix: '' },
  huggingface: { host: 'https://router.huggingface.co', prefix: '' },
  zenmux: { host: 'https://zenmux.ai', prefix: '' },
  nvidia: { host: 'https://integrate.api.nvidia.com', prefix: '/v1' },
  anthropic: { host: 'https://api.anthropic.com', prefix: '' },
  openai: { host: 'https://api.openai.com', prefix: '/v1' },
  deepseek: { host: 'https://api.deepseek.com', prefix: '' },
  github: { host: 'https://models.inference.ai.azure.com', prefix: '' },
  gemini: { host: 'https://generativelanguage.googleapis.com', prefix: '' }
};

const PROVIDER_ENV_KEYS = {
  groq: 'GROQ_API_KEY',
  openrouter: 'OPENROUTER_API_KEY',
  cohere: 'COHERE_API_KEY',
  mistral: 'MISTRAL_API_KEY',
  sambanova: 'SAMBANOVA_API_KEY',
  huggingface: 'HUGGINGFACE_API_KEY',
  zenmux: 'ZENMUX_API_KEY',
  nvidia: 'NVIDIA_API_KEY',
  anthropic: 'ANTHROPIC_API_KEY',
  openai: 'OPENAI_API_KEY',
  gemini: 'GEMINI_API_KEY',
  deepseek: 'DEEPSEEK_API_KEY',
  github: 'GITHUB_API_KEY'
};

// In-memory rate limiting (per Edge instance)
const rateLimitMap = new Map();
const RATE_LIMIT_WINDOW_MS = 60 * 1000; // 1 minute
const MAX_REQUESTS_PER_WINDOW = 60; // 60 requests per minute

function isRateLimited(ip) {
  const now = Date.now();
  const userData = rateLimitMap.get(ip);

  if (!userData) {
    rateLimitMap.set(ip, { count: 1, resetTime: now + RATE_LIMIT_WINDOW_MS });
    return false;
  }

  if (now > userData.resetTime) {
    userData.count = 1;
    userData.resetTime = now + RATE_LIMIT_WINDOW_MS;
    return false;
  }

  userData.count += 1;
  return userData.count > MAX_REQUESTS_PER_WINDOW;
}

export default async function handler(req) {
  const url = new URL(req.url);
  const pathParts = url.pathname.split('/').filter(Boolean); // e.g. ["api", "cohere", "v2", "chat"]

  if (pathParts[0] !== 'api' || pathParts.length < 2) {
    return new Response(JSON.stringify({ error: 'Invalid API path' }), {
      status: 400,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  const provider = pathParts[1].toLowerCase();

  if (provider === 'keys') {
    const keysResponse = {
      geminiKey: process.env.GEMINI_API_KEY || keys.geminiKey,
      groqKey: process.env.GROQ_API_KEY || keys.groqKey,
      openRouterKey: process.env.OPENROUTER_API_KEY || keys.openRouterKey,
      cohereKey: process.env.COHERE_API_KEY || keys.cohereKey,
      huggingFaceKey: process.env.HUGGINGFACE_API_KEY || keys.huggingFaceKey,
      mistralKey: process.env.MISTRAL_API_KEY || keys.mistralKey,
      sambaNovaKey: process.env.SAMBANOVA_API_KEY || keys.sambaNovaKey,
      zenMuxKey: process.env.ZENMUX_API_KEY || keys.zenMuxKey,
      nvidiaKey: process.env.NVIDIA_API_KEY || keys.nvidiaKey,
      anthropicKey: process.env.ANTHROPIC_API_KEY || keys.anthropicKey,
      openaiKey: process.env.OPENAI_API_KEY || keys.openaiKey || keys.openAIKey,
      openAIKey: process.env.OPENAI_API_KEY || keys.openaiKey || keys.openAIKey,
      deepseekKey: process.env.DEEPSEEK_API_KEY || keys.deepseekKey,
      githubKey: process.env.GITHUB_API_KEY || keys.githubKey
    };
    return new Response(JSON.stringify(keysResponse), {
      status: 200,
      headers: {
        'Content-Type': 'application/json',
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS, PUT, DELETE',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization'
      }
    });
  }

  const targetConfig = PROVIDER_TARGETS[provider];

  if (!targetConfig) {
    return new Response(JSON.stringify({ error: `Unsupported provider: ${provider}` }), {
      status: 404,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  // Rate limit check
  const ip = req.headers.get('x-real-ip') || req.headers.get('x-forwarded-for') || 'global';
  if (isRateLimited(ip)) {
    return new Response(JSON.stringify({ error: 'Too many requests. Please wait a minute before trying again.' }), {
      status: 429,
      headers: { 'Content-Type': 'application/json' }
    });
  }

  // Extract the remaining path, e.g. ["v2", "chat"] -> "/v2/chat"
  const remainingPath = '/' + pathParts.slice(2).join('/');
  const targetUrl = targetConfig.host + targetConfig.prefix + remainingPath;

  // Build clean headers: discard browser-specific tracking/CORS headers
  const cleanHeaders = new Headers();
  
  const envKey = PROVIDER_ENV_KEYS[provider];
  const envKeyValue = envKey ? process.env[envKey] : null;

  if (envKeyValue) {
    if (provider === 'anthropic') {
      cleanHeaders.set('x-api-key', envKeyValue);
    } else {
      cleanHeaders.set('authorization', `Bearer ${envKeyValue}`);
    }
  } else {
    const authHeader = req.headers.get('authorization');
    if (authHeader) {
      cleanHeaders.set('authorization', authHeader);
    }
    if (provider === 'anthropic') {
      const xApiKey = req.headers.get('x-api-key');
      if (xApiKey) {
        cleanHeaders.set('x-api-key', xApiKey);
      }
    }
  }
  
  const contentType = req.headers.get('content-type');
  if (contentType) {
    cleanHeaders.set('content-type', contentType);
  }
  
  // Set standard headers
  cleanHeaders.set('accept', 'application/json, text/event-stream');
  cleanHeaders.set('user-agent', 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36');

  if (provider === 'anthropic') {
    cleanHeaders.set('anthropic-version', '2023-06-01');
  }

  try {
    const fetchOptions = {
      method: req.method,
      headers: cleanHeaders,
      signal: req.signal
    };

    if (req.method !== 'GET' && req.method !== 'HEAD') {
      fetchOptions.body = req.body;
    }

    const upstreamRes = await fetch(targetUrl, fetchOptions);

    // Forward the headers, stripping any security/CORS/cookie headers that might conflict
    const resHeaders = new Headers();
    upstreamRes.headers.forEach((val, key) => {
      const k = key.toLowerCase();
      if (!['content-encoding', 'transfer-encoding', 'connection', 'keep-alive', 'set-cookie'].includes(k)) {
        resHeaders.set(key, val);
      }
    });
    
    // Add default CORS headers for safety
    resHeaders.set('Access-Control-Allow-Origin', '*');
    resHeaders.set('Access-Control-Allow-Methods', 'GET, POST, OPTIONS, PUT, DELETE');
    resHeaders.set('Access-Control-Allow-Headers', 'Content-Type, Authorization');

    return new Response(upstreamRes.body, {
      status: upstreamRes.status,
      headers: resHeaders
    });
  } catch (err) {
    console.error(`Edge proxy error for ${targetUrl}:`, err);
    return new Response(JSON.stringify({ error: 'Proxy Request Failed', details: err.message }), {
      status: 502,
      headers: { 'Content-Type': 'application/json' }
    });
  }
}
