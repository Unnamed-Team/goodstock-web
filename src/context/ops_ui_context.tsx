import { createContext, useContext, useEffect, useMemo, useReducer } from "react";
import type { ReactElement, ReactNode } from "react";

export type ThemeMode = "system" | "light" | "dark";
export type SpatialTabId = "3d" | "cameras" | "plan";

export type OpsUiState = {
  themeMode: ThemeMode;
  spatialTab: SpatialTabId;
  manualCameraId: string | null;
  devMenuOpen: boolean;
};

export type OpsUiAction =
  | { type: "SET_THEME"; themeMode: ThemeMode }
  | { type: "SET_SPATIAL_TAB"; tab: SpatialTabId }
  | { type: "SELECT_CAMERA"; cameraId: string }
  | { type: "TOGGLE_DEV_MENU" }
  | { type: "SET_DEV_MENU"; open: boolean };

type OpsUiContextValue = {
  state: OpsUiState;
  setThemeMode: (themeMode: ThemeMode) => void;
  setSpatialTab: (tab: SpatialTabId) => void;
  selectCamera: (cameraId: string) => void;
  toggleDevMenu: () => void;
  setDevMenuOpen: (open: boolean) => void;
};

const THEME_STORAGE_KEY = "goodstock.theme";

function readInitialThemeMode(): ThemeMode {
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (stored === "light" || stored === "dark" || stored === "system") {
      return stored;
    }
  } catch {
    return "system";
  }
  return "system";
}

function createInitialState(): OpsUiState {
  return {
    themeMode: readInitialThemeMode(),
    spatialTab: "3d",
    manualCameraId: null,
    devMenuOpen: false,
  };
}

export function opsUiReducer(state: OpsUiState, action: OpsUiAction): OpsUiState {
  switch (action.type) {
    case "SET_THEME":
      return { ...state, themeMode: action.themeMode };
    case "SET_SPATIAL_TAB":
      return {
        ...state,
        spatialTab: action.tab,
        manualCameraId: action.tab === "cameras" ? state.manualCameraId : null,
      };
    case "SELECT_CAMERA":
      return { ...state, manualCameraId: action.cameraId };
    case "TOGGLE_DEV_MENU":
      return { ...state, devMenuOpen: !state.devMenuOpen };
    case "SET_DEV_MENU":
      return { ...state, devMenuOpen: action.open };
  }
}

const OpsUiContext = createContext<OpsUiContextValue | null>(null);

export function OpsUiProvider({ children }: { children: ReactNode }): ReactElement {
  const [state, dispatch] = useReducer(opsUiReducer, undefined, createInitialState);

  useEffect(() => {
    const root = document.documentElement;
    if (state.themeMode === "system") {
      root.removeAttribute("data-theme");
    } else {
      root.setAttribute("data-theme", state.themeMode);
    }
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, state.themeMode);
    } catch {
      return;
    }
  }, [state.themeMode]);

  const value = useMemo(
    (): OpsUiContextValue => ({
      state,
      setThemeMode: (themeMode) => dispatch({ type: "SET_THEME", themeMode }),
      setSpatialTab: (tab) => dispatch({ type: "SET_SPATIAL_TAB", tab }),
      selectCamera: (cameraId) => dispatch({ type: "SELECT_CAMERA", cameraId }),
      toggleDevMenu: () => dispatch({ type: "TOGGLE_DEV_MENU" }),
      setDevMenuOpen: (open) => dispatch({ type: "SET_DEV_MENU", open }),
    }),
    [state],
  );

  return <OpsUiContext.Provider value={value}>{children}</OpsUiContext.Provider>;
}

export function useOpsUi(): OpsUiContextValue {
  const ctx = useContext(OpsUiContext);
  if (ctx === null) {
    throw new Error("useOpsUi must be used inside OpsUiProvider");
  }
  return ctx;
}
