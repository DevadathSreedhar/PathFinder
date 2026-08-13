const BASE = '/api';

async function request(path, options = {}) {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(err.detail || `HTTP ${res.status}`);
  }
  return res.json();
}

export const startSession = () => request('/session/start', { method: 'POST' });

export const sendMessage = (session_id, user_message) =>
  request('/chat', {
    method: 'POST',
    body: JSON.stringify({ session_id, user_message }),
  });

export const whatIf = (session_id, hypothetical_rank) =>
  request('/what-if', {
    method: 'POST',
    body: JSON.stringify({ session_id, hypothetical_rank }),
  });

export const deleteSession = (session_id) =>
  request(`/session/${session_id}`, { method: 'DELETE' });

export const updateProfile = (session_id, profileData) =>
  request(`/session/${session_id}/update`, {
    method: 'POST',
    body: JSON.stringify(profileData),
  });
