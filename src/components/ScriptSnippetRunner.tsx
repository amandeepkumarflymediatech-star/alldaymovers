"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

export function ScriptSnippetRunner({
  html,
  target,
}: {
  html: string;
  target: "head" | "footer";
}) {
  const pathname = usePathname();
  const isAdmin = pathname?.startsWith("/admin");

  useEffect(() => {
    if (isAdmin) return;
    const trimmed = (html || "").trim();
    if (!trimmed) return;

    const mountTarget = target === "head" ? document.head : document.body;
    const inserted: HTMLElement[] = [];

    const hasHtmlTags = /<\s*(script|meta|link|style|noscript|iframe|div|span)\b/i.test(
      trimmed
    );

    if (!hasHtmlTags) {
      const s = document.createElement("script");
      s.setAttribute("data-adm-global-script", target);
      s.text = trimmed;
      document.head.appendChild(s);
      inserted.push(s);
    } else {
      const tpl = document.createElement("template");
      tpl.innerHTML = trimmed;
      const nodes = Array.from(tpl.content.childNodes);

      for (const node of nodes) {
        if (node.nodeType === Node.ELEMENT_NODE) {
          const el = node as HTMLElement;
          if (el.tagName.toLowerCase() === "script") {
            const s = document.createElement("script");
            for (const attr of Array.from(el.attributes)) {
              s.setAttribute(attr.name, attr.value);
            }
            s.setAttribute("data-adm-global-script", target);
            if (!el.getAttribute("src") && el.textContent) {
              s.text = el.textContent;
            }
            document.head.appendChild(s);
            inserted.push(s);
          } else {
            const clone = el.cloneNode(true) as HTMLElement;
            clone.setAttribute("data-adm-global-script", target);
            mountTarget.appendChild(clone);
            inserted.push(clone);
          }
        }
      }
    }

    return () => {
      inserted.forEach((n) => n.remove());
    };
  }, [html, target, isAdmin]);

  return null;
}
