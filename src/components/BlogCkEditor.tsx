"use client";

import React, { useEffect, useRef, useState } from "react";
import "ckeditor5/ckeditor5.css";
import type { ClassicEditor as ClassicEditorType } from "ckeditor5";

interface BlogCkEditorProps {
  value: string;
  onChange: (html: string) => void;
}

export function BlogCkEditor({ value, onChange }: BlogCkEditorProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const editorRef = useRef<ClassicEditorType | null>(null);
  const onChangeRef = useRef(onChange);
  const latestValueRef = useRef(value);
  const [ready, setReady] = useState(false);

  onChangeRef.current = onChange;
  latestValueRef.current = value;

  useEffect(() => {
    let cancelled = false;
    const container = hostRef.current;
    if (!container) return;

    const mountEl = document.createElement("div");
    container.innerHTML = "";
    container.appendChild(mountEl);

    (async () => {
      const ck = await import("ckeditor5");
      if (cancelled) return;

      const editor = await ck.ClassicEditor.create(mountEl, {
        licenseKey: "GPL",
        plugins: [
          ck.Essentials,
          ck.Paragraph,
          ck.Heading,
          ck.Bold,
          ck.Italic,
          ck.Underline,
          ck.Link,
          ck.List,
          ck.BlockQuote,
          ck.Alignment,
          ck.Table,
          ck.TableToolbar,
          ck.GeneralHtmlSupport,
          ck.SourceEditing,
          ck.Undo,
        ],
        toolbar: {
          items: [
            "undo",
            "redo",
            "|",
            "heading",
            "|",
            "bold",
            "italic",
            "underline",
            "|",
            "link",
            "bulletedList",
            "numberedList",
            "blockQuote",
            "insertTable",
            "|",
            "alignment",
            "|",
            "sourceEditing",
          ],
          shouldNotGroupWhenFull: true,
        },
        heading: {
          options: [
            { model: "paragraph", title: "Paragraph", class: "ck-heading_paragraph" },
            { model: "heading2", view: "h2", title: "Heading 2", class: "ck-heading_heading2" },
            { model: "heading3", view: "h3", title: "Heading 3", class: "ck-heading_heading3" },
            { model: "heading4", view: "h4", title: "Heading 4", class: "ck-heading_heading4" },
          ],
        },
        htmlSupport: {
          allow: [
            {
              name: /.*/,
              attributes: true,
              classes: true,
              styles: true,
            },
          ],
        },
        table: {
          contentToolbar: ["tableColumn", "tableRow", "mergeTableCells"],
        },
        initialData: latestValueRef.current || "<p></p>",
      });

      if (cancelled) {
        await editor.destroy();
        return;
      }

      editorRef.current = editor;
      setReady(true);

      editor.model.document.on("change:data", () => {
        const html = editor.getData();
        latestValueRef.current = html;
        onChangeRef.current(html);
      });
    })().catch((err) => {
      console.error("[CKEditor init error]", err);
    });

    return () => {
      cancelled = true;
      setReady(false);
      const instance = editorRef.current;
      editorRef.current = null;
      if (instance) {
        void instance.destroy().catch(() => undefined);
      }
    };
  }, []);

  useEffect(() => {
    const editor = editorRef.current;
    if (!editor) return;
    if (editor.getData() !== value) {
      editor.setData(value || "");
    }
  }, [value]);

  return (
    <div className="adm-ckeditor-wrap">
      {!ready && (
        <div
          style={{
            padding: 16,
            border: "1px solid #cbd5e1",
            borderRadius: 8,
            background: "#f8fafc",
            color: "#64748b",
            fontSize: 13.5,
          }}
        >
          Loading CKEditor...
        </div>
      )}
      <div ref={hostRef} />
    </div>
  );
}
