const BASE_URL = import.meta.env.VITE_API_URL || '';

async function request(path, options = {}) {
  const res = await fetch(`${BASE_URL}${path}`, {
    credentials: 'include', // send the Flask session cookie on every request
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
    ...options,
  });

  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }

  if (!res.ok) {
    const message = (data && (data.error || data.message)) || `Request failed with status ${res.status}`;
    const error = new Error(message);
    error.status = res.status;
    error.data = data;
    throw error;
  }

  if (data === null) {
    const error = new Error(
      `Expected a JSON response from ${path} but got something else (status ${res.status}). ` +
      `This usually means the request didn't actually reach the backend - check your API URL / reverse proxy config.`
    );
    error.status = res.status;
    throw error;
  }


  return data;
}

export const API_BASE_URL = BASE_URL;

export const api = {
  get: (path) => request(path, { method: 'GET' }),
  post: (path, body) => request(path, { method: 'POST', body: JSON.stringify(body) }),
};
