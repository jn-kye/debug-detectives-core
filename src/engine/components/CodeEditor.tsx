import { useEffect, useRef, useState } from "react";
import { basicSetup } from "codemirror";
import { EditorState } from "@codemirror/state";
import { EditorView } from "@codemirror/view";
import { html } from "@codemirror/lang-html";
import { css } from "@codemirror/lang-css";
import { javascript } from "@codemirror/lang-javascript";
import { oneDark } from "@codemirror/theme-one-dark";
import type { CodeBundle } from "../types";

type FileTab = keyof CodeBundle;

interface CodeEditorProps {
  code: CodeBundle;
  onChange: (next: CodeBundle) => void;
  onReset: () => void;
}

const TAB_LABELS: Record<FileTab, string> = {
  html: "index.html",
  css: "style.css",
  js: "script.js",
};

export function CodeEditor({ code, onChange, onReset }: CodeEditorProps) {
  const [activeTab, setActiveTab] = useState<FileTab>("css");
  const hostRef = useRef<HTMLDivElement | null>(null);
  const viewRef = useRef<EditorView | null>(null);
  const latestCodeRef = useRef<CodeBundle>(code);
  const onChangeRef = useRef(onChange);

  latestCodeRef.current = code;
  onChangeRef.current = onChange;

  useEffect(() => {
    const container = hostRef.current;
    if (!container) return;

    const langExt =
      activeTab === "html" ? html() : activeTab === "css" ? css() : javascript();

    const state = EditorState.create({
      doc: latestCodeRef.current[activeTab],
      extensions: [
        basicSetup,
        oneDark,
        langExt,
        EditorView.lineWrapping,
        EditorView.updateListener.of((update) => {
          if (update.docChanged) {
            const value = update.state.doc.toString();
            onChangeRef.current({
              ...latestCodeRef.current,
              [activeTab]: value,
            });
          }
        }),
      ],
    });

    const view = new EditorView({ state, parent: container });
    viewRef.current = view;

    return () => {
      view.destroy();
      viewRef.current = null;
    };
  }, [activeTab]);

  // Sync external reset when code prop changes without editor input
  useEffect(() => {
    const view = viewRef.current;
    if (!view) return;
    const currentDoc = view.state.doc.toString();
    if (currentDoc !== code[activeTab]) {
      view.dispatch({
        changes: { from: 0, to: currentDoc.length, insert: code[activeTab] },
      });
    }
  }, [code, activeTab]);

  return (
    <div className="dd-editor-panel">
      <div className="dd-editor-header">
        <div className="dd-file-tabs" role="tablist" aria-label="Code files">
          {(["html", "css", "js"] as FileTab[]).map((tab) => (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={activeTab === tab}
              className={`dd-file-tab ${activeTab === tab ? "is-active" : ""}`}
              onClick={() => setActiveTab(tab)}
            >
              {TAB_LABELS[tab]}
            </button>
          ))}
        </div>
        <button type="button" className="dd-btn dd-btn-ghost dd-btn-sm" onClick={onReset}>
          Reset code
        </button>
      </div>
      <div ref={hostRef} className="dd-codemirror-host" />
    </div>
  );
}
