import type { BehaviorCheck, CodeBundle } from "../types";
import { buildPreviewSrcDoc } from "./iframeHtml";

export interface CheckRunResult {
  id: string;
  label: string;
  isRegression: boolean;
  passed: boolean;
  detail: string;
}

export function runChecksInSandbox(
  code: CodeBundle,
  checks: BehaviorCheck[],
): Promise<{ results: CheckRunResult[]; runtimeError: string | null }> {
  return new Promise((resolve) => {
    const runId = "run-" + Math.random().toString(36).slice(2);
    const iframe = document.createElement("iframe");
    iframe.setAttribute("sandbox", "allow-scripts");
    iframe.style.position = "fixed";
    iframe.style.left = "-9999px";
    iframe.style.top = "0";
    iframe.style.width = "640px";
    iframe.style.height = "640px";
    iframe.style.border = "none";

    let runtimeError: string | null = null;
    let settled = false;

    const cleanup = () => {
      window.removeEventListener("message", handleMessage);
      clearTimeout(timer);
      iframe.remove();
    };

    const timer = window.setTimeout(() => {
      if (settled) return;
      settled = true;
      cleanup();
      resolve({
        results: checks.map((c) => ({
          id: c.id,
          label: c.label,
          isRegression: Boolean(c.isRegression),
          passed: false,
          detail: "Check runner timed out (check for infinite loops).",
        })),
        runtimeError,
      });
    }, 4000);

    const handleMessage = (event: MessageEvent) => {
      if (event.source !== iframe.contentWindow) return;
      const data = event.data as
        | { type?: string; runId?: string; results?: CheckRunResult[]; message?: string }
        | undefined;
      if (!data) return;

      if (data.type === "dd-runtime-error") {
        runtimeError = data.message ?? "Runtime error";
      } else if (data.type === "dd-check-results" && data.runId === runId) {
        if (settled) return;
        settled = true;
        cleanup();
        resolve({ results: data.results ?? [], runtimeError });
      }
    };

    window.addEventListener("message", handleMessage);
    iframe.addEventListener("load", () => {
      iframe.contentWindow?.postMessage({ type: "dd-run-checks", runId, checks }, "*");
    });

    iframe.srcdoc = buildPreviewSrcDoc(code, false);
    document.body.appendChild(iframe);
  });
}
