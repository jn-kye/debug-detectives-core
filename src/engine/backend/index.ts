import { localDemoBackend } from "./localDemoBackend";
import { createSupabaseBackend } from "./supabaseBackend";
import type { GameBackend } from "../types";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined;

export const isDemoMode = !supabaseUrl || !supabaseKey;

export const backend: GameBackend =
  supabaseUrl && supabaseKey ? createSupabaseBackend(supabaseUrl, supabaseKey) : localDemoBackend;

export const HOST_PASSCODE =
  (import.meta.env.VITE_HOST_PASSCODE as string | undefined)?.trim() || "host123";
