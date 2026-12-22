const TOKEN_KEY = 'dayform_token';

export function getStoredToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token) {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
}

export class ApiError extends Error {
  constructor(message, status = 0, errors = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.errors = errors;
  }
}

let unauthorizedHandler = null;

export function setUnauthorizedHandler(fn) {
  unauthorizedHandler = fn;
}

export async function apiRequest(path, options = {}) {
  const token = getStoredToken();
  const headers = {
    Accept: 'application/json',
    ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  let response;
  try {
    response = await fetch(`/api${path}`, {
      ...options,
      headers,
      body: options.body ? JSON.stringify(options.body) : undefined,
    });
  } catch {
    throw new ApiError(
      'Gagal terhubung ke server. Periksa koneksi internetmu lalu coba lagi.',
      0
    );
  }

  let data = {};
  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    data = await response.json().catch(() => ({}));
  }

  if (response.status === 401) {
    setStoredToken(null);
    if (unauthorizedHandler) {
      unauthorizedHandler();
    }
    throw new ApiError(data.message || 'Sesi berakhir. Silakan masuk kembali.', 401);
  }

  if (!response.ok) {
    throw new ApiError(
      data.message || 'Terjadi kesalahan saat memproses permintaan.',
      response.status,
      data.errors || {}
    );
  }

  return data;
}
