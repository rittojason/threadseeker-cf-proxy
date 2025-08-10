// Constants
const API_HOST = "www.threads.net"
const CACHE_TTL = 2 * 60 * 60 // 2 hours in seconds

// Types
export interface Env {
  TS_KV: KVNamespace;
}

// Header management
class HeaderManager {
  private headers: Headers;

  constructor(headers: Headers) {
    this.headers = headers;
  }

  removeCloudflareHeaders() {
    for (const [key] of this.headers) {
      if (key.toLowerCase().startsWith('cf-') || 
          key.toLowerCase() === 'x-forwarded-for' ||
          key.toLowerCase() === 'x-real-ip') {
        continue;
      }
      this.headers.set(key, this.headers.get(key)!);
    }
  }

  setThreadsHeaders(csrfToken: string, lsd: string, tempIp: string) {
    const headers = {
      'Host': 'www.threads.net',
      'X-Forwarded-For': tempIp,
      'X-Real-Ip': tempIp,
      'sec-ch-ua': '"Microsoft Edge";v="123", "Not:A-Brand";v="8", "Chromium";v="123"',
      'DNT': '1',
      'X-FB-Friendly-Name': 'BarcelonaProfileThreadsTabQuery',
      'sec-ch-ua-platform-version': '"13.4.0"',
      'dpr': '2',
      'sec-ch-ua-full-version-list': '"Microsoft Edge";v="123.0.2420.81", "Not:A-Brand";v="8.0.0.0", "Chromium";v="123.0.6312.106"',
      'sec-ch-prefers-color-scheme': 'light',
      'X-CSRFToken': csrfToken,
      'sec-ch-ua-platform': '"macOS"',
      'X-IG-App-ID': '238260118697367',
      'sec-ch-ua-model': '""',
      'sec-ch-ua-mobile': '?0',
      'User-Agent': 'Mozilla/5.0 (Linux; Android 6.0.1; Nexus 5X Build/MMB29P) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/41.0.2272.96 Mobile Safari/537.36 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)',
      'viewport-width': '950',
      'Content-Type': 'application/x-www-form-urlencoded',
      'X-FB-LSD': lsd,
      'X-ASBD-ID': '129477',
      'Sec-Fetch-Site': 'same-origin',
      'Sec-Fetch-Mode': 'cors', 
      'Sec-Fetch-Dest': 'empty',
      'origin': 'https://www.threads.net'
    };

    Object.entries(headers).forEach(([key, value]) => {
      this.headers.set(key, value);
    });
  }
}

// Token management
class TokenManager {
  private env: Env;

  constructor(env: Env) {
    this.env = env;
  }

  async getLsd(): Promise<string> {
    const cachedLsd = await this.env.TS_KV.get('lsd');
    if (cachedLsd) {
      console.log('Using cached LSD');
      return cachedLsd;
    }

    const response = await fetch('https://www.threads.net/@instagram');
    const text = await response.text();
    const matches = text.match(/\["LSD",\[\],{"token":"([^"]*)"}/);
    
    if(matches?.[1]) {
      const lsd = matches[1];
      console.log('New LSD:', lsd);
      await this.env.TS_KV.put('lsd', lsd, {expirationTtl: CACHE_TTL});
      return lsd;
    }

    console.log('Failed to get LSD');
    return '';
  }

  async getCsrfToken(): Promise<string> {
    const cachedToken = await this.env.TS_KV.get('csrf_token');
    if (cachedToken) {
      console.log('Using cached CSRF token');
      return cachedToken;
    }

    const response = await fetch('https://www.threads.net/api/v1/web/data/shared_data/')
    const text = await response.text()
    const data = JSON.parse(text) as {config: {csrf_token: string}};
    const token = data.config.csrf_token;

    if (token) {
      console.log('New CSRF token:', token);
      await this.env.TS_KV.put('csrf_token', token, {expirationTtl: CACHE_TTL});
      return token;
    }

    console.log('Failed to get CSRF token');
    return '';
  }
}

// IP Generator
class IpGenerator {
  static generate(): string {
    const octet1 = Math.floor(Math.random() * 255) + 1;
    const octet2 = Math.floor(Math.random() * 256);
    const octet3 = Math.floor(Math.random() * 256);
    const octet4 = Math.floor(Math.random() * 256);
    return `${octet1}.${octet2}.${octet3}.${octet4}`;
  }
}

// Request Handler
class RequestHandler {
  private env: Env;
  private tokenManager: TokenManager;

  constructor(env: Env) {
    this.env = env;
    this.tokenManager = new TokenManager(env);
  }

  async handleRequest(request: Request) {
    const url = new URL(request.url);
    const pathWithParams = url.pathname + url.search;

    let modifiedRequest = new Request(request);
    const headerManager = new HeaderManager(modifiedRequest.headers);

    headerManager.removeCloudflareHeaders();

    const [csrfToken, lsd] = await Promise.all([
      this.tokenManager.getCsrfToken(),
      this.tokenManager.getLsd()
    ]);

    headerManager.setThreadsHeaders(csrfToken, lsd, IpGenerator.generate());

    const body = new URLSearchParams(
      modifiedRequest.body ? await modifiedRequest.text() : undefined
    );
    body.append('lsd', lsd);

    modifiedRequest = new Request(modifiedRequest, { body: body.toString() });
    return this.forwardRequest(modifiedRequest, pathWithParams);
  }

  private async forwardRequest(request: Request, pathWithSearch: string) {
    return fetch(`https://${API_HOST}${pathWithSearch}`, request);
  }
}

// Main export
export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext) {
    const handler = new RequestHandler(env);
    return handler.handleRequest(request);
  },
};