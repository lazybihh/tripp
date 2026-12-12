// =====================================================
// STORAGE  –  the ONLY file that touches the browser's localStorage
// -----------------------------------------------------
// Everything else in the project (pages, components, services) talks to
// the services below. In server mode (VITE_API_URL set, see api.js) the
// collections made by createCollection() call the server instead of localStorage:
//
//   createCollection(key, opts)  ->  /api/<collection>   (list, get, create, update, remove)
//
// Pages never change because they only call the async methods
// exposed by the feature services.
// =====================================================

import { API_MODE, api } from "./api";

const hasStorage = () => {
  try {
    return typeof window !== "undefined" && !!window.localStorage;
  } catch {
    return false;
  }
};

const listeners = new Map(); // key -> Set<fn>

const notify = (key) => {
  (listeners.get(key) || new Set()).forEach((fn) => fn());
};

export const storage = {
  getRaw(key) {
    return hasStorage() ? window.localStorage.getItem(key) : null;
  },
  // { silent: true } skips the change notification (used by the writer itself)
  setRaw(key, text, { silent = false } = {}) {
    if (!hasStorage()) throw new Error("Browser storage is not available.");
    window.localStorage.setItem(key, text);
    if (!silent) notify(key);
  },
  remove(key, { silent = false } = {}) {
    if (hasStorage()) window.localStorage.removeItem(key);
    if (!silent) notify(key);
  },
  getJSON(key, fallback) {
    try {
      const raw = this.getRaw(key);
      return raw === null ? fallback : JSON.parse(raw);
    } catch {
      return fallback;
    }
  },
  setJSON(key, value, options) {
    this.setRaw(key, JSON.stringify(value), options);
  },
  // Calls fn after this key changes (this tab or another tab).
  subscribe(key, fn) {
    if (!listeners.has(key)) listeners.set(key, new Set());
    listeners.get(key).add(fn);
    return () => listeners.get(key)?.delete(fn);
  },
};

// keep other open tabs in sync
if (hasStorage()) {
  window.addEventListener("storage", (event) => {
    if (event.key) notify(event.key);
  });
}

/* ---------- save errors ----------
   Local mode explains "storage is full"; in server mode the server's own message is shown. */
export const saveError = (error, localText) => (API_MODE ? error : new Error(localText, { cause: error }));

/* ---------- stable IDs ---------- */
export const makeId = (prefix) => {
  const unique =
    typeof crypto !== "undefined" && crypto.randomUUID
      ? crypto.randomUUID()
      : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
  return `${prefix}-${unique}`;
};

/* ---------- generic async CRUD collection ----------
   Local mode (this function): records are kept in localStorage.
   Server mode: if an `endpoint` is given, createApiCollection() below is used instead.
   Both have the same methods (list, get, create, update, remove, subscribe),
   so pages cannot tell the difference.
------------------------------------------------------------------ */
export function createCollection(key, { idPrefix, sort, endpoint } = {}) {
  // API mode: the same methods, served by the Express server
  if (API_MODE && endpoint) return createApiCollection(key, endpoint);

  const read = () => {
    const rows = storage.getJSON(key, []);
    return Array.isArray(rows) ? rows : [];
  };
  const write = (rows) => {
    try {
      storage.setJSON(key, rows);
    } catch (cause) {
      throw new Error("Browser storage is full. Remove some records or images and try again.", { cause });
    }
  };

  return {
    key,
    async list() {
      const rows = read();
      return sort ? [...rows].sort(sort) : rows;
    },
    async get(id) {
      return read().find((row) => row.id === id) || null;
    },
    async create(data) {
      const row = { ...data, id: data.id || makeId(idPrefix || "item"), createdAt: data.createdAt || new Date().toISOString() };
      write([row, ...read()]);
      return row;
    },
    async update(id, patch) {
      let updated = null;
      const rows = read().map((row) => {
        if (row.id !== id) return row;
        updated = { ...row, ...patch, id: row.id, updatedAt: new Date().toISOString() };
        return updated;
      });
      if (!updated) throw new Error("This record no longer exists.");
      write(rows);
      return updated;
    },
    async remove(id) {
      write(read().filter((row) => row.id !== id));
    },
    subscribe(fn) {
      return storage.subscribe(key, fn);
    },
  };
}

/* ---------- the same collection, backed by the REST API ----------
   `endpoint` is the address given to createCollection, for example "/bookings".
   Each method below is ONE call to the server (the admin tables use these):

     list()          GET    /api/<endpoint>
     get(id)         GET    /api/<endpoint>/:id
     create(data)    POST   /api/<endpoint>
     update(id, p)   PATCH  /api/<endpoint>/:id
     remove(id)      DELETE /api/<endpoint>/:id

   Endpoints in use and the server file that answers each one:
     "/bookings"   -> server/routes/bookings.js
     "/customers"  -> server/routes/customers.js
     "/reviews"    -> server/routes/reviews.js
     "/messages"   -> server/routes/messages.js
     "/trips"      -> server/routes/trips.js
   (The browser console prints every call: see src/services/api.js.)
------------------------------------------------------------------ */
function createApiCollection(key, endpoint) {
  const listeners = new Set();
  const changed = () => listeners.forEach((fn) => fn());

  return {
    key,
    // BACKEND CALL: GET /api/:collection  -> the route matching the endpoint
    list: () => api(endpoint),
    async get(id) {
      try {
        // BACKEND CALL: GET /api/:collection/:id  -> the matching CRUD route
        return await api(`${endpoint}/${encodeURIComponent(id)}`);
      } catch (error) {
        if (error.status === 404) return null;
        throw error;
      }
    },
    async create(data) {
      // BACKEND CALL: POST /api/:collection  -> the matching CRUD route
      const row = await api(endpoint, { method: "POST", body: data });
      changed();
      return row;
    },
    async update(id, patch) {
      // BACKEND CALL: PATCH /api/:collection/:id  -> the matching CRUD route
      const row = await api(`${endpoint}/${encodeURIComponent(id)}`, { method: "PATCH", body: patch });
      changed();
      return row;
    },
    async remove(id) {
      // BACKEND CALL: DELETE /api/:collection/:id  -> the matching CRUD route
      await api(`${endpoint}/${encodeURIComponent(id)}`, { method: "DELETE" });
      changed();
    },
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
  };
}


// Shared request and local-cache mechanics. Each page keeps its own defaults and endpoint in its service file.
export function createPageService({ endpoint, defaults = {}, storageKey, onLoad }) {
  let content = { ...defaults };
  let saved = {};
  let version = 0;
  const listeners = new Set();
  const emit = () => { version += 1; listeners.forEach((listener) => listener()); };
  const localKey = storageKey || `page:${endpoint}`;

  return {
    async init() {
      if (!API_MODE) {
        content = { ...defaults, ...storage.getJSON(localKey, {}) };
        emit();
        return "";
      }
      try {
        const result = await api(endpoint);
        content = { ...defaults, ...(result?.content || {}) };
        onLoad?.(result);
        emit();
        return "";
      } catch (error) {
        return `${endpoint}: ${error.message || "request failed"}`;
      }
    },
    async getEditorMeta() {
      if (!API_MODE) throw new Error("Connect the backend to load page editor definitions.");
      const result = await api(`${endpoint}/editor`);
      return result?.meta && typeof result.meta === "object" && !Array.isArray(result.meta)
        ? result.meta
        : {};
    },
    get(key) { return content[key] ?? defaults[key]; },
    getDefault(key) { return defaults[key]; },
    getAll() { return content; },
    async saveMany(values) {
      if (API_MODE) await api(endpoint, { method: "PUT", body: { values } });
      else storage.setJSON(localKey, { ...content, ...values });
      content = { ...content, ...values };
      emit();
    },
    async commitKeys(keys) {
      if (API_MODE) {
        const result = await api(`${endpoint}/commit`, { method: "POST", body: { keys } });
        saved = result?.saved || saved;
      } else {
        saved = { ...saved };
        keys.forEach((key) => { if (key in content) saved[key] = content[key]; });
        storage.setJSON(`${localKey}:saved`, saved);
      }
    },
    async revertKeys(keys) {
      if (API_MODE) {
        const result = await api(`${endpoint}/revert`, { method: "POST", body: { keys } });
        content = { ...content, ...(result?.content || {}) };
      } else {
        saved = storage.getJSON(`${localKey}:saved`, saved);
        content = { ...content };
        keys.forEach((key) => { content[key] = key in saved ? saved[key] : defaults[key]; });
        storage.setJSON(localKey, content);
      }
      emit();
    },
    hasUncommitted(keys) { return keys.some((key) => JSON.stringify(content[key]) !== JSON.stringify(saved[key])); },
    subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); },
    getVersion() { return version; },
  };
}
