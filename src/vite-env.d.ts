/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Gemini API key for the SmartExtractorPanel screenshot-import feature */
  readonly VITE_GEMINI_API_KEY?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}