import { create } from "zustand";
const STORAGE_KEY = "angelx_auth";
const normalizeUser = (user) => user ? { ...user, id: user.id || user.user_id } : null;
const loadInitial = () => {
    try {
        const raw = localStorage.getItem(STORAGE_KEY) || sessionStorage.getItem(STORAGE_KEY);
        if (!raw)
            return { token: null, user: null, remember: true };
        const stored = JSON.parse(raw);
        return {
            ...stored,
            user: normalizeUser(stored.user),
            remember: Boolean(localStorage.getItem(STORAGE_KEY)),
        };
    }
    catch {
        return { token: null, user: null, remember: true };
    }
};
const persist = (token, user, remember = true) => {
    localStorage.removeItem(STORAGE_KEY);
    sessionStorage.removeItem(STORAGE_KEY);
    if (token && user) {
        const storage = remember ? localStorage : sessionStorage;
        storage.setItem(STORAGE_KEY, JSON.stringify({ token, user }));
    }
};
const initial = loadInitial();
export const useAuthStore = create((set, get) => ({
    token: initial.token,
    user: initial.user,
    remember: initial.remember,
    isAuthenticated: Boolean(initial.token),
    setAuth: (token, user, remember = true) => {
        const normalizedUser = normalizeUser(user);
        persist(token, normalizedUser, remember);
        set({ token, user: normalizedUser, remember, isAuthenticated: true });
    },
    updateUser: (partial) => {
        const current = get().user;
        if (!current)
            return;
        const updated = { ...current, ...partial };
        persist(get().token, updated, get().remember);
        set({ user: updated });
    },
    logout: () => {
        persist(null, null);
        set({ token: null, user: null, isAuthenticated: false });
    },
}));
