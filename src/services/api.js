import axios from 'axios';
import { reportClientError, reportClientRecovery } from '../utils/errorReporter';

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

const normalizeApiTimestamps = (value) => {
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}(?::\d{2}(?:\.\d+)?)?$/.test(value)) {
    return `${value.replace(' ', 'T')}Z`;
  }
  if (Array.isArray(value)) return value.map(normalizeApiTimestamps);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([key, entry]) => [key, normalizeApiTimestamps(entry)]));
  }
  return value;
};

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
  (response) => {
    const url = String(response.config?.url || '');
    if (url && !url.includes('/api/audit-logs/')) {
      const method = String(response.config?.method || 'GET').toUpperCase();
      let path = url;
      try {
        path = new URL(url, resolveApiBaseUrl()).pathname;
      } catch {
        path = path.split('?')[0];
      }
      reportClientRecovery(`${method} ${path}`);
    }
    return normalizeApiTimestamps(response.data);
  },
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

    if (!String(error.config?.url || '').includes('/api/audit-logs/client-error')) {
      const status = error.response?.status;
      const isNetworkError = !error.response && (error.message === 'Network Error' || error.code === 'ERR_NETWORK');
      const isOperationalHttpError = status >= 500 || status === 408 || status === 429;
      if (isNetworkError || isOperationalHttpError) {
      const method = String(error.config?.method || 'GET').toUpperCase();
      let operationPath = String(error.config?.url || '');
      try {
        operationPath = new URL(operationPath, resolveApiBaseUrl()).pathname;
      } catch {
        operationPath = operationPath.split('?')[0];
      }
      reportClientError({
        message: `${error.response?.status || 'Network'} ${error.config?.method?.toUpperCase() || 'API'} ${error.config?.url || ''}: ${message}`,
        source: isNetworkError ? 'Network Error' : 'API Error',
        requestId,
        operation: `${method} ${operationPath}`,
      });
      }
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
  { match: (url) => url.includes('/projects'), ttl: 10000 },
  { match: (url) => url.includes('/tasks') || url.includes('/kanban') || url.includes('/sprint'), ttl: 10000 },
  { match: (url) => url.includes('/finance'), ttl: 10000 },
  { match: (url) => url.includes('/events') || url.includes('/calendar'), ttl: 10000 },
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
    const authScope = sessionStorage.getItem('mpx_auth_token')?.slice(-16) || 'anonymous';
    const cacheKey = `GET:${authScope}:${url}:${JSON.stringify(config?.params || {})}`;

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
