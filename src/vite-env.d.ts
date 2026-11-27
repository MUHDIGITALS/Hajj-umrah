/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Optional URL that receives booking enquiries as JSON (POST). */
  readonly VITE_ENQUIRY_ENDPOINT?: string;
}
