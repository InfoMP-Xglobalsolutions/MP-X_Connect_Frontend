import axios from 'axios';

// Smart resolution of backend API URL across local testing and multi-device LAN testing
export const resolveApiBaseUrl = () => {
  const envUrl = import.meta.env.VITE_API_BASE_URL;
  if (typeof window !== 'undefined' && window.location) {
    const hostname = window.location.hostname;
    // When accessing from Laptop 1 locally via localhost or 127.0.0.1
    if (hostname === 'localhost' || hostname === '127.0.0.1') {
      if (envUrl && (envUrl.includes('localhost') || envUrl.includes('127.0.0.1'))) {
        return envUrl;
      }
      return 'http://127.0.0.1:8000';
    }
    // When accessing from Laptop 2 on LAN (e.g. http://192.168.1.8:3000)
    if (envUrl && !envUrl.includes('localhost') && !envUrl.includes('127.0.0.1')) {
      return envUrl;
    }
     // Use Cloudflare URL whenever configured
    if (envUrl) {
      return envUrl;
    }
    const protocol = window.location.protocol || 'http:';
    return `${protocol}//${hostname}:8000`;
  }
  return envUrl || 'http://127.0.0.1:8000';
};

const hostname = window.location.hostname;

const isCloudflare = hostname.endsWith('.trycloudflare.com');

const API_BASE_URL = isCloudflare
    ? import.meta.env.VITE_API_URL_CLOUDFLARE
    : `http://${hostname}:8000`;

const apiInstance = axios.create({
  baseURL: resolveApiBaseUrl(),
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request Interceptor
apiInstance.interceptors.request.use(
  (config) => {
    const token = sessionStorage.getItem('mpx_auth_token');

    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }

    return config;
  },
  (error) => Promise.reject(error)
);

// Response Interceptor
apiInstance.interceptors.response.use(
  (response) => response.data,
  (error) => {
    if (error.response?.status === 401) {
      sessionStorage.removeItem('mpx_auth_token');
      sessionStorage.removeItem('mpx_auth_user');
      localStorage.removeItem('mpx_auth_token');
      localStorage.removeItem('mpx_auth_user');

      if (!window.location.hash.includes('#/login') && window.location.pathname !== '/login') {
        window.location.hash = '#/login';
      }
    }

    if (error.response?.status === 429) {
      const retryAfter = error.response?.headers?.['retry-after'] || error.response?.data?.retry_after_seconds;
      const retryMsg = retryAfter ? ` (retry in ${retryAfter}s)` : '';
      const customDetail = error.response?.data?.detail;
      return Promise.reject(new Error(customDetail || `Rate limit reached${retryMsg}. Please wait before making more requests.`));
    }

    const requestId = error.response?.headers?.['x-request-id'];
    const reqTag = requestId ? ` [Req: ${requestId.slice(0, 8)}]` : '';

    let message = 'An unexpected error occurred';
    const errorData = error.response?.data;

    if (errorData) {
      if (typeof errorData.detail === 'string') {
        message = errorData.detail;
      } else if (Array.isArray(errorData.detail)) {
        message = errorData.detail.map((err) => err.msg || err.message || JSON.stringify(err)).join('; ');
      } else if (typeof errorData.detail === 'object' && errorData.detail !== null) {
        message = errorData.detail.message || JSON.stringify(errorData.detail);
      } else if (errorData.message) {
        message = errorData.message;
      }
    } else if (error.message === 'Network Error' || error.code === 'ERR_NETWORK') {
      message = `Network Error: Backend server is unreachable (${resolveApiBaseUrl()}). Please check the server connection.`;
    } else if (error.message) {
      message = error.message;
    }

    // Attach request ID tag to 500 or unexpected server errors for fast debugging
    if (error.response?.status >= 500 && reqTag) {
      message = `${message}${reqTag}`;
    }

    return Promise.reject(new Error(message));
  }
);

// In-flight GET request deduplicator
const pendingRequests = new Map();

// Client-side In-Memory Cache Store with TTL & Mutation Eviction
const clientCache = new Map();

// Default TTL policies for common read endpoints (in milliseconds)
const CACHE_RULES = [
  { match: (url) => url.includes('/dashboard'), ttl: 45000 },
  { match: (url) => url.includes('/settings'), ttl: 120000 },
  { match: (url) => url.includes('/employees') && !url.includes('/export'), ttl: 30000 },
  { match: (url) => url.includes('/customers') && !url.includes('/export'), ttl: 30000 },
  { match: (url) => url.includes('/products') && !url.includes('/export'), ttl: 30000 },
  { match: (url) => url.includes('/services') && !url.includes('/export'), ttl: 30000 },
];

/**
 * Invalidate client cache entries that match a resource or trigger tags.
 * When an entity is mutated (POST/PUT/PATCH/DELETE), related caches are cleared immediately.
 */
export const invalidateClientCache = (resourcePath = '') => {
  if (!resourcePath) {
    clientCache.clear();
    return;
  }
  const lower = resourcePath.toLowerCase();
  for (const key of clientCache.keys()) {
    const keyLower = key.toLowerCase();
    if (keyLower.includes(lower)) {
      clientCache.delete(key);
    } else if (
      (lower.includes('employee') || lower.includes('project') || lower.includes('task') || lower.includes('finance') || lower.includes('customer')) &&
      keyLower.includes('/dashboard')
    ) {
      // Related dashboard metrics invalidation
      clientCache.delete(key);
    }
  }
};

const api = {
  get: (url, config) => {
    const shouldSkipCache = Boolean(
      config?.skipCache ||
      config?.cache === false ||
      config?.responseType ||
      config?.paramsSerializer
    );
    const cacheKey = `GET:${url}:${JSON.stringify(config?.params || {})}`;

    // Return from client cache if fresh
    if (!shouldSkipCache) {
      const cached = clientCache.get(cacheKey);
      if (cached && Date.now() < cached.expiresAt) {
        return Promise.resolve(cached.data);
      }
    }

    // Deduplicate concurrent in-flight GET requests
    if (pendingRequests.has(cacheKey)) {
      return pendingRequests.get(cacheKey);
    }

    const promise = apiInstance.get(url, config)
      .then((data) => {
        if (!shouldSkipCache) {
          let ttl = config?.ttl;
          if (!ttl) {
            const matchedRule = CACHE_RULES.find((r) => r.match(url));
            if (matchedRule) {
              ttl = matchedRule.ttl;
            }
          }
          if (ttl && ttl > 0) {
            clientCache.set(cacheKey, {
              data,
              expiresAt: Date.now() + ttl,
            });
          }
        }
        return data;
      })
      .finally(() => {
        pendingRequests.delete(cacheKey);
      });

    pendingRequests.set(cacheKey, promise);
    return promise;
  },
  post: (url, data, config) => {
    invalidateClientCache(url);
    return apiInstance.post(url, data, config);
  },
  put: (url, data, config) => {
    invalidateClientCache(url);
    return apiInstance.put(url, data, config);
  },
  patch: (url, data, config) => {
    invalidateClientCache(url);
    return apiInstance.patch(url, data, config);
  },
  delete: (url, config) => {
    invalidateClientCache(url);
    return apiInstance.delete(url, config);
  },
  clearCache: (prefix) => invalidateClientCache(prefix),
  interceptors: apiInstance.interceptors,
  defaults: apiInstance.defaults,
};

export default api;
