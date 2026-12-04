import { create } from "zustand";

export type ThemeMode = "system" | "light" | "dark";
export type SpatialTabId = "3d" | "cameras" | "plan";

export type OpsUiState = {
  themeMode: ThemeMode;
  spatialTab: SpatialTabId;
  manualCameraId: string | null;
  devMenuOpen: boolean;
  sidebarCollapsed: boolean;
  hydratePreferences: () => void;
  setThemeMode: (themeMode: ThemeMode) => void;
  setSpatialTab: (tab: SpatialTabId) => void;
  selectCamera: (cameraId: string) => void;
  toggleDevMenu: () => void;
  setDevMenuOpen: (open: boolean) => void;
  toggleSidebar: () => void;
};

const THEME_STORAGE_KEY = "goodstock.theme";
const SIDEBAR_STORAGE_KEY = "goodstock.sidebar_collapsed";

function applyThemeToDocument(themeMode: ThemeMode): void {
  if (typeof document === "undefined") {
    return;
  }
  const root = document.documentElement;
  if (themeMode === "system") {
    root.removeAttribute("data-theme");
  } else {
    root.setAttribute("data-theme", themeMode);
  }
}

function readInitialThemeMode(): ThemeMode {
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (stored === "light" || stored === "dark" || stored === "system") {
      applyThemeToDocument(stored);
      return stored;
    }
  } catch {
    return "system";
  }
  return "system";
}

function readInitialSidebarCollapsed(): boolean {
  try {
    return window.localStorage.getItem(SIDEBAR_STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

export const useOpsUiStore = create<OpsUiState>((set) => ({
  themeMode: "system",
  spatialTab: "3d",
  manualCameraId: null,
  devMenuOpen: false,
  sidebarCollapsed: false,

  hydratePreferences: (): void => {
    const themeMode = readInitialThemeMode();
    const sidebarCollapsed = readInitialSidebarCollapsed();
    set({ themeMode, sidebarCollapsed });
  },

  setThemeMode: (themeMode: ThemeMode): void => {
    applyThemeToDocument(themeMode);
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, themeMode);
    } catch {
      return;
    }
    set({ themeMode });
  },

  setSpatialTab: (tab: SpatialTabId): void =>
    set((state) => ({
      spatialTab: tab,
      manualCameraId: tab === "cameras" ? state.manualCameraId : null,
    })),

  selectCamera: (cameraId: string): void => set({ manualCameraId: cameraId }),

  toggleDevMenu: (): void => set((state) => ({ devMenuOpen: !state.devMenuOpen })),

  setDevMenuOpen: (open: boolean): void => set({ devMenuOpen: open }),

  toggleSidebar: (): void =>
    set((state) => {
      const next = !state.sidebarCollapsed;
      try {
        window.localStorage.setItem(SIDEBAR_STORAGE_KEY, next ? "1" : "0");
      } catch {
        return { sidebarCollapsed: next };
      }
      return { sidebarCollapsed: next };
    }),
}));
