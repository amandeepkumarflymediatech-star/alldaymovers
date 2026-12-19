"use client";

import React, { useEffect, useMemo, useRef } from "react";
import { useRouter } from "next/navigation";
import type { PageData } from "@/types/site";
import { optimizePageBodyHtml } from "@/lib/html-perf";
import {
  showErrorAlert,
  showSuccessAlert,
  showSuccessToast,
} from "@/lib/swal";

declare global {
  interface Window {
    setFormMoveType?: (btn: HTMLElement, val: string) => void;
    handleSidebarQuoteSubmit?: (e: Event) => void;
    toggleFaqAccordion?: (btn: HTMLElement) => void;
    copyArticleLink?: () => void;
    handleBlogQuoteSubmit?: (e: Event) => void;
    selectAthaType?: (el: HTMLElement, moveType: string) => void;
    selectBanffType?: (el: HTMLElement, moveType: string) => void;
    selectBarrType?: (el: HTMLElement, moveType: string) => void;
    selectChestType?: (el: HTMLElement, moveType: string) => void;
    selectLangdonType?: (el: HTMLElement, moveType: string) => void;
    selectStrathType?: (el: HTMLElement, moveType: string) => void;
    __bootLongDistance?: () => void;
    __bootLocationPages?: () => void;
    turnstile?: {
      render: (
        container: HTMLElement,
        options: { sitekey: string; theme?: "light" | "dark" | "auto" }
      ) => string;
      reset: (widgetId?: string) => void;
      remove: (widgetId?: string) => void;
    };
  }
}

export function PageContentRenderer({ page }: { page: PageData }) {
  const router = useRouter();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const optimizedBodyHtml = useMemo(
    () => optimizePageBodyHtml(page.bodyHtml, page.slug),
    [page.bodyHtml, page.slug]
  );

  useEffect(() => {
    const root = containerRef.current;
    if (!root) return;

    const cleanups: Array<() => void> = [];
    const todayStr = new Date().toISOString().split("T")[0];
    const formLoadTime = Math.floor(Date.now() / 1000);
    const turnstileSiteKey =
      process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY?.trim() || "";
    let contactTurnstileWidgetId: string | undefined;

    // 0. Mount Cloudflare Turnstile widget on Contact Page Form
    const contactForm = root.querySelector<HTMLFormElement>(".contact-form-card form");
    if (contactForm && turnstileSiteKey) {
      let slot = contactForm.querySelector<HTMLElement>(".turnstile-slot");
      if (!slot) {
        slot = document.createElement("div");
        slot.className = "turnstile-slot";
        slot.style.margin = "4px 0";
        const submitBtn = contactForm.querySelector('button[type="submit"]');
        if (submitBtn) {
          contactForm.insertBefore(slot, submitBtn);
        } else {
          contactForm.appendChild(slot);
        }
      }

      const mountTurnstile = () => {
        if (!slot || !window.turnstile || contactTurnstileWidgetId) return;
        slot.innerHTML = "";
        contactTurnstileWidgetId = window.turnstile.render(slot, {
          sitekey: turnstileSiteKey,
          theme: "light",
        });
      };

      if (window.turnstile) {
        mountTurnstile();
      } else {
        let script = document.querySelector<HTMLScriptElement>(
          'script[data-cf-turnstile="true"]'
        );
        if (!script) {
          script = document.createElement("script");
          script.src =
            "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
          script.async = true;
          script.defer = true;
          script.setAttribute("data-cf-turnstile", "true");
          document.head.appendChild(script);
        }
        script.addEventListener("load", mountTurnstile);
        cleanups.push(() => script?.removeEventListener("load", mountTurnstile));
      }

      cleanups.push(() => {
        if (contactTurnstileWidgetId && window.turnstile) {
          try {
            window.turnstile.remove(contactTurnstileWidgetId);
          } catch {
            // ignore cleanup errors
          }
          contactTurnstileWidgetId = undefined;
        }
      });
    }

    // 1. Enforce min=today on date pickers and fix YouTube/Map iframe referrerPolicy
    root.querySelectorAll<HTMLInputElement>('input[type="date"]').forEach((el) => {
      el.min = todayStr;
    });

    root.querySelectorAll<HTMLIFrameElement>("iframe").forEach((iframe) => {
      const src = iframe.getAttribute("src") || "";
      if (
        src.includes("youtube.com") ||
        src.includes("youtube-nocookie.com") ||
        src.includes("google.com/maps")
      ) {
        if (iframe.getAttribute("referrerpolicy") !== "strict-origin-when-cross-origin") {
          iframe.setAttribute("referrerpolicy", "strict-origin-when-cross-origin");
          iframe.referrerPolicy = "strict-origin-when-cross-origin";
        }
      }
    });

    // Click-to-play handler for lightweight YouTube facade embeds
    const onYtFacadeClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      const btn = target?.closest<HTMLButtonElement>(".yt-facade-btn");
      if (!btn) return;
      const videoId = btn.getAttribute("data-yt-id");
      if (!videoId) return;
      const title = btn.getAttribute("data-yt-title") || "YouTube video";

      const iframe = document.createElement("iframe");
      iframe.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(
        videoId
      )}?autoplay=1&rel=0`;
      iframe.title = title;
      iframe.allow =
        "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
      iframe.allowFullscreen = true;
      iframe.referrerPolicy = "strict-origin-when-cross-origin";
      iframe.setAttribute("frameborder", "0");
      btn.replaceWith(iframe);
    };
    root.addEventListener("click", onYtFacadeClick);
    cleanups.push(() => root.removeEventListener("click", onYtFacadeClick));

    // 2. Global helpers expected by inline onclick/onsubmit attributes in migrated HTML
    window.setFormMoveType = (btn: HTMLElement, val: string) => {
      const form = btn.closest("form") || btn.parentElement?.parentElement;
      if (!form) return;
      form
        .querySelectorAll(
          ".type-btn, .strath-type-btn, .atha-type-btn, .langdon-type-btn, .barr-type-btn, .banff-type-btn, .chest-type-btn, .loc-type-btn"
        )
        .forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      const hiddenInput = form.querySelector<HTMLInputElement>('input[name="service"]');
      if (hiddenInput) hiddenInput.value = val;
    };

    const bindTypeSelector = (containerId: string, btnSelector: string) => (el: HTMLElement) => {
      document.querySelectorAll(`#${containerId} ${btnSelector}`).forEach((b) => b.classList.remove("active"));
      el.classList.add("active");
    };
    window.selectAthaType = bindTypeSelector("athaMoveTypes", ".atha-type-btn");
    window.selectBanffType = bindTypeSelector("banffMoveTypes", ".banff-type-btn");
    window.selectBarrType = bindTypeSelector("barrMoveTypes", ".barr-type-btn");
    window.selectChestType = bindTypeSelector("chestMoveTypes", ".chest-type-btn");
    window.selectLangdonType = bindTypeSelector("langdonMoveTypes", ".langdon-type-btn");
    window.selectStrathType = bindTypeSelector("strathMoveTypes", ".strath-type-btn");

    window.toggleFaqAccordion = (btn: HTMLElement) => {
      const item = btn.closest(".faq-accordion-item");
      if (!item) return;
      const isOpen = item.classList.contains("is-open");
      document.querySelectorAll(".faq-accordion-item").forEach((i) => i.classList.remove("is-open"));
      if (!isOpen) item.classList.add("is-open");
    };

    window.copyArticleLink = () => {
      navigator.clipboard?.writeText(window.location.href).then(() => {
        const btnText = document.getElementById("copyBtnText");
        if (btnText) {
          const old = btnText.textContent;
          btnText.textContent = "Copied!";
          setTimeout(() => {
            btnText.textContent = old;
          }, 2000);
        }
        void showSuccessToast("Link copied to clipboard!");
      });
    };

    window.handleBlogQuoteSubmit = (e: Event) => {
      e.preventDefault();
      const form = e.target as HTMLFormElement;
      const statusDiv = document.getElementById("blogQuoteStatus");
      const btn = form.querySelector<HTMLButtonElement>('button[type="submit"]');
      if (btn) {
        btn.disabled = true;
        btn.innerHTML = "<span>Sending Quote Request...</span>";
      }
      const formData = new FormData(form);
      if (!formData.has("form_type")) {
        formData.append("form_type", "Blog Sidebar Quote");
      }
      formData.append("pageUrl", window.location.href);
      fetch("/api/submit-inquiry/", { method: "POST", body: formData })
        .then((r) => r.json())
        .then((data: { success?: boolean; message?: string }) => {
          if (statusDiv) {
            statusDiv.style.display = "block";
            statusDiv.style.padding = "8px 12px";
            statusDiv.style.borderRadius = "6px";
            if (data.success) {
              statusDiv.style.color = "#166534";
              statusDiv.style.background = "#dcfce7";
              statusDiv.innerHTML = "<strong>Request Sent!</strong> A moving coordinator will contact you shortly.";
              form.reset();
              void showSuccessAlert(
                "Request Sent!",
                "A moving coordinator will contact you shortly."
              );
            } else {
              statusDiv.style.color = "#991b1b";
              statusDiv.style.background = "#fee2e2";
              const msg = data.message || "Error sending request. Please call us directly.";
              statusDiv.textContent = msg;
              void showErrorAlert("Unable to Send", msg);
            }
          }
        })
        .catch(() => {
          if (statusDiv) {
            statusDiv.style.display = "block";
            statusDiv.style.color = "#991b1b";
            statusDiv.textContent = "Connection error. Please call (587) 839-9052.";
          }
          void showErrorAlert(
            "Connection Error",
            "Please call us directly at (587) 839-9052."
          );
        })
        .finally(() => {
          if (btn) {
            btn.disabled = false;
            btn.innerHTML = "<span>Get Free Estimate &rarr;</span>";
          }
        });
    };

    window.handleSidebarQuoteSubmit = (e: Event) => {
      e.preventDefault();
      const form = e.target as HTMLFormElement;
      const submitBtn =
        form.querySelector<HTMLButtonElement>(".sidebar-submit-btn") ||
        form.querySelector<HTMLButtonElement>('button[type="submit"]');
      const successMsg =
        form.querySelector<HTMLElement>(".sidebar-form-success") ||
        document.getElementById("sidebarFormSuccess");

      const originalBtnHtml = submitBtn ? submitBtn.innerHTML : "Send Message";
      const formData = new FormData(form);
      const isContactCardForm = Boolean(form.closest(".contact-form-card"));

      if (isContactCardForm && turnstileSiteKey) {
        const token = String(formData.get("cf-turnstile-response") || "").trim();
        if (!token) {
          void showErrorAlert(
            "Verification Required",
            "Please complete the security verification check before submitting."
          );
          return;
        }
      }

      if (submitBtn) {
        submitBtn.innerHTML = "<span>Sending Request...</span>";
        submitBtn.disabled = true;
      }

      if (!formData.has("form_type")) {
        if (form.id === "sidebarBusinessQuoteForm") {
          formData.append("form_type", "Commercial Left Sidebar");
        } else if (form.id === "sidebarQuoteForm") {
          formData.append("form_type", "Residential Sticky Sidebar");
        } else if (isContactCardForm) {
          formData.append("form_type", "Contact Page Form");
        } else {
          formData.append("form_type", "Website Quote Form");
        }
      }
      formData.append("form_load_time", String(formLoadTime));
      formData.append("pageUrl", window.location.href);

      fetch("/api/submit-inquiry/", { method: "POST", body: formData })
        .then((r) => r.json())
        .then((data: { success?: boolean; message?: string }) => {
          if (data?.success) {
            if (submitBtn) submitBtn.style.display = "none";
            if (successMsg) successMsg.style.display = "flex";
            void showSuccessAlert(
              "Inquiry Received!",
              "Thank you! Our Calgary dispatch team will contact you shortly."
            );
          } else {
            if (isContactCardForm && contactTurnstileWidgetId && window.turnstile) {
              window.turnstile.reset(contactTurnstileWidgetId);
            }
            void showErrorAlert(
              "Submission Failed",
              data?.message || "Unable to send inquiry. Please call 587-839-9052."
            );
            if (submitBtn) {
              submitBtn.innerHTML = originalBtnHtml;
              submitBtn.disabled = false;
            }
          }
        })
        .catch(() => {
          if (isContactCardForm && contactTurnstileWidgetId && window.turnstile) {
            window.turnstile.reset(contactTurnstileWidgetId);
          }
          void showErrorAlert(
            "Connection Error",
            "Please call us directly at 587-839-9052."
          );
          if (submitBtn) {
            submitBtn.innerHTML = originalBtnHtml;
            submitBtn.disabled = false;
          }
        });
    };

    // 3. Blog Reading Progress Bar & Auto Table of Contents
    const progressBar = root.querySelector<HTMLElement>("#readingProgressBar");
    const postContent = root.querySelector<HTMLElement>(".post-content");
    const tocList = root.querySelector<HTMLElement>("#tocList");
    const tocWidget = root.querySelector<HTMLElement>("#tocWidget");

    if (postContent && tocList) {
      tocList.innerHTML = "";
      const headings = postContent.querySelectorAll("h2");
      if (headings.length < 2) {
        if (tocWidget) tocWidget.style.display = "none";
      } else {
        headings.forEach((h, idx) => {
          const id = `heading-sec-${idx}`;
          h.id = id;
          const li = document.createElement("li");
          const a = document.createElement("a");
          a.href = `#${id}`;
          a.textContent = h.textContent?.trim() || "";
          a.className = "toc-link";
          a.addEventListener("click", (ev) => {
            ev.preventDefault();
            tocList.querySelectorAll(".toc-link").forEach((l) => l.classList.remove("is-active"));
            a.classList.add("is-active");
            h.scrollIntoView({ behavior: "smooth" });
          });
          li.appendChild(a);
          tocList.appendChild(li);
        });
      }
    }

    if (progressBar || (postContent && tocList)) {
      const onScroll = () => {
        if (progressBar) {
          const winScroll = document.documentElement.scrollTop;
          const height =
            document.documentElement.scrollHeight - document.documentElement.clientHeight;
          const scrolled = height > 0 ? (winScroll / height) * 100 : 0;
          progressBar.style.width = `${scrolled}%`;
        }
        if (postContent && tocList) {
          let currentId = "";
          postContent.querySelectorAll("h2").forEach((h) => {
            if (h.getBoundingClientRect().top <= 140) currentId = h.id;
          });
          if (currentId) {
            tocList.querySelectorAll(".toc-link").forEach((link) => {
              link.classList.toggle("is-active", link.getAttribute("href") === `#${currentId}`);
            });
          }
        }
      };
      window.addEventListener("scroll", onScroll, { passive: true });
      cleanups.push(() => window.removeEventListener("scroll", onScroll));
    }

    // 4. FAQ Accordions (skip items that already have an inline onclick="toggleFaq(this)")
    root.querySelectorAll(".faq-item").forEach((item) => {
      const btn =
        item.querySelector<HTMLElement>(".faq-question-btn") ||
        item.querySelector<HTMLElement>(".faq-question") ||
        item.querySelector<HTMLElement>(".faq-header");
      if (!btn || btn.getAttribute("onclick")) return;

      btn.style.cursor = "pointer";
      const onFaqClick = () => {
        const isOpen = item.classList.contains("active");
        const parent =
          item.closest(".faqs-accordion-wrapper") ||
          item.closest(".adm-faq-container") ||
          item.closest(".loc-faq-container") ||
          item.closest(".faq-wrapper") ||
          item.parentElement;
        if (parent) {
          parent.querySelectorAll(".faq-item.active").forEach((activeItem) => {
            if (activeItem !== item) activeItem.classList.remove("active");
          });
        }
        item.classList.toggle("active", !isOpen);
      };
      btn.addEventListener("click", onFaqClick);
      cleanups.push(() => btn.removeEventListener("click", onFaqClick));
    });

    // 5. Hero Quick Quote Form
    const heroQuoteForm = root.querySelector<HTMLFormElement>("#heroQuoteForm");
    if (heroQuoteForm) {
      const onHeroSubmit = (e: Event) => {
        e.preventDefault();
        const submitBtn = heroQuoteForm.querySelector<HTMLButtonElement>('button[type="submit"]');
        const originalBtnHtml = submitBtn ? submitBtn.innerHTML : "Calculate Moving Cost";
        if (submitBtn) {
          submitBtn.innerHTML = "<span>Sending Request...</span>";
          submitBtn.disabled = true;
        }
        const formData = new FormData(heroQuoteForm);
        formData.set("form_type", "Homepage Instant Quote");
        const ids: Array<[string, string]> = [
          ["heroMoveType", "service"],
          ["heroFrom", "movingFrom"],
          ["heroTo", "movingTo"],
          ["heroDate", "moveDate"],
          ["heroPhone", "phone"],
          ["heroName", "fullName"],
          ["heroEmail", "email"],
        ];
        for (const [elId, key] of ids) {
          const el = document.getElementById(elId) as HTMLInputElement | HTMLSelectElement | null;
          if (el && el.value) formData.set(key, el.value);
        }
        formData.set("form_load_time", String(formLoadTime));
        formData.set("pageUrl", window.location.href);

        fetch("/api/submit-inquiry/", { method: "POST", body: formData })
          .then((r) => r.json())
          .then((data: { success?: boolean; message?: string }) => {
            if (data?.success) {
              heroQuoteForm.innerHTML = `
                <div style="text-align: center; padding: 24px 10px;">
                  <div style="width: 50px; height: 50px; background: #dcfce7; color: #166534; border-radius: 50%; display: flex; align-items: center; justify-content: center; margin: 0 auto 12px; font-size: 24px; font-weight: 700;">✓</div>
                  <h4 style="font-family: var(--font-heading); font-size: 22px; color: #171717; margin-bottom: 6px;">Free Quote Request Sent!</h4>
                  <p style="font-size: 13.5px; color: #555; margin-bottom: 14px;">Our Calgary dispatcher will call you shortly with your all-inclusive estimate.</p>
                  <a href="tel:5878399052" style="display: inline-block; background: #D4A017; color: #171717; font-weight: 700; padding: 9px 20px; border-radius: 6px; font-size: 13px; text-decoration: none;">Call Now: 587-839-9052</a>
                </div>
              `;
              void showSuccessAlert(
                "Free Quote Request Sent!",
                "Our Calgary dispatcher will call you shortly with your all-inclusive estimate."
              );
            } else {
              void showErrorAlert(
                "Check Your Details",
                data?.message || "Please check your phone number and try again."
              );
              if (submitBtn) {
                submitBtn.innerHTML = originalBtnHtml;
                submitBtn.disabled = false;
              }
            }
          })
          .catch(() => {
            void showErrorAlert(
              "Connection Error",
              "Please call us directly at 587-839-9052."
            );
            if (submitBtn) {
              submitBtn.innerHTML = originalBtnHtml;
              submitBtn.disabled = false;
            }
          });
      };
      heroQuoteForm.addEventListener("submit", onHeroSubmit);
      cleanups.push(() => heroQuoteForm.removeEventListener("submit", onHeroSubmit));
    }

    // 6. Inline & Location Quote Forms
    root.querySelectorAll<HTMLFormElement>(".inline-quote-form, .loc-quote-form").forEach((form) => {
      const onInlineSubmit = (e: Event) => {
        e.preventDefault();
        const submitBtn = form.querySelector<HTMLButtonElement>('button[type="submit"]');
        const originalText = submitBtn ? submitBtn.innerHTML : "Request a Free Quote";
        if (submitBtn) {
          submitBtn.innerHTML = "Submitting Request...";
          submitBtn.disabled = true;
        }
        const formData = new FormData(form);
        if (!formData.get("form_type")) {
          const h1Text = document.querySelector("h1")?.textContent?.replace(/\s+/g, " ").trim() || document.title;
          formData.append("form_type", `${h1Text} Direct Quote`);
        }
        formData.append("form_load_time", String(formLoadTime));
        formData.append("pageUrl", window.location.href);

        fetch("/api/submit-inquiry/", { method: "POST", body: formData })
          .then((r) => r.json())
          .then((data: { success?: boolean; message?: string }) => {
            if (data?.success) {
              form.innerHTML = `
                <div style="text-align: center; padding: 26px 14px; color: #ffffff;">
                  <div style="width: 52px; height: 52px; background: #f3ae0f; color: #0b192c; border-radius: 50%; display: flex; align-items: center; justify-content: center; margin: 0 auto 14px; font-size: 26px; font-weight: 900;">✓</div>
                  <h4 style="font-size: 21px; font-weight: 800; color: #ffffff; margin-bottom: 8px;">Quote Request Sent!</h4>
                  <p style="font-size: 14px; color: #cbd5e1; margin-bottom: 16px; line-height: 1.6;">Our dispatch team has received your inquiry and will call you shortly with your guaranteed price.</p>
                  <a href="tel:5878399052" style="display: inline-block; background: #f3ae0f; color: #0b192c; font-weight: 800; padding: 10px 22px; border-radius: 8px; font-size: 14px; text-decoration: none;">Call Now: 587-839-9052</a>
                </div>
              `;
              void showSuccessAlert(
                "Quote Request Sent!",
                "Our dispatch team has received your inquiry and will call you shortly."
              );
            } else {
              void showErrorAlert(
                "Submission Failed",
                data?.message || "Error sending request. Please call 587-839-9052."
              );
              if (submitBtn) {
                submitBtn.innerHTML = originalText;
                submitBtn.disabled = false;
              }
            }
          })
          .catch(() => {
            void showErrorAlert(
              "Connection Error",
              "Something went wrong. Please call us directly at 587-839-9052."
            );
            if (submitBtn) {
              submitBtn.innerHTML = originalText;
              submitBtn.disabled = false;
            }
          });
      };
      form.addEventListener("submit", onInlineSubmit);
      cleanups.push(() => form.removeEventListener("submit", onInlineSubmit));
    });

    // 7. Intercept internal links inside migrated HTML for smooth Next.js navigation
    const onLinkClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      const anchor = target?.closest("a");
      if (!anchor) return;
      if (anchor.hasAttribute("data-open-quote-modal")) return;
      if (anchor.target === "_blank" || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;

      const href = anchor.getAttribute("href");
      if (!href) return;
      if (
        href.startsWith("/") &&
        !href.startsWith("//") &&
        !href.startsWith("/assets/")
      ) {
        e.preventDefault();
        router.push(href);
      }
    };
    root.addEventListener("click", onLinkClick);
    cleanups.push(() => root.removeEventListener("click", onLinkClick));

    // 8. Guarantee reveal visibility & execute page-specific external scripts + gallery IIFE inline scripts
    const forceRevealAll = () => {
      root.querySelectorAll(".adm-reveal").forEach((el) => el.classList.add("adm-active"));
      root.querySelectorAll(".loc-reveal").forEach((el) => el.classList.add("loc-active"));
    };
    forceRevealAll();

    const injectedNodes: HTMLElement[] = [];

    const runInlineWidgets = () => {
      forceRevealAll();
      for (const code of page.inlineScripts || []) {
        // Only run self-contained IIFE widget scripts (like the service gallery slider);
        // blog TOC/progress and location select*Type functions are already handled cleanly above.
        if (!code.trim().startsWith("(function")) continue;
        try {
          const s = document.createElement("script");
          s.text = code;
          document.head.appendChild(s);
          injectedNodes.push(s);
        } catch (err) {
          console.error("Inline widget script error:", err);
        }
      }
    };

    const triggerLoadedScriptBoot = (src: string) => {
      if (src.includes("long-distance-landing.js") && window.__bootLongDistance) {
        window.__bootLongDistance();
      } else if (src.includes("location-pages.js") && window.__bootLocationPages) {
        window.__bootLocationPages();
      }
    };

    const scripts = page.scripts || [];
    if (scripts.length > 0) {
      let pending = 0;
      const onReady = () => {
        pending--;
        if (pending <= 0) {
          runInlineWidgets();
        }
      };

      for (const src of scripts) {
        const existing = document.querySelector<HTMLScriptElement>(
          `script[data-adm-page-script="${src}"]`
        );
        if (existing) {
          if (existing.getAttribute("data-loaded") === "true") {
            triggerLoadedScriptBoot(src);
          } else {
            pending++;
            const onExistingLoad = () => {
              triggerLoadedScriptBoot(src);
              onReady();
            };
            existing.addEventListener("load", onExistingLoad, { once: true });
            existing.addEventListener("error", onReady, { once: true });
          }
          continue;
        }

        pending++;
        const s = document.createElement("script");
        s.src = src;
        s.async = false;
        s.setAttribute("data-adm-page-script", src);
        s.addEventListener(
          "load",
          () => {
            s.setAttribute("data-loaded", "true");
            triggerLoadedScriptBoot(src);
            onReady();
          },
          { once: true }
        );
        s.addEventListener("error", onReady, { once: true });
        document.head.appendChild(s);
      }

      if (pending === 0) {
        runInlineWidgets();
      }
    } else {
      runInlineWidgets();
    }

    return () => {
      cleanups.forEach((fn) => fn());
      injectedNodes.forEach((n) => n.remove());
    };
  }, [page.slug, page.bodyHtml, page.scripts, page.inlineScripts, router]);

  return (
    <>
      {page.stylesheets.map((href) => (
        <link key={href} rel="stylesheet" href={href} precedence="medium" />
      ))}

      {page.inlineStyles.map((css, idx) => (
        <style
          key={`${page.slug}-${idx}`}
          href={`adm-inline-${page.slug}-${idx}`}
          precedence="medium"
        >
          {css}
        </style>
      ))}

      <div ref={containerRef} key={page.slug}>
        {page.isMainWrapper ? (
          <main
            id={page.mainId || undefined}
            className={page.mainClass || undefined}
            dangerouslySetInnerHTML={{ __html: optimizedBodyHtml }}
          />
        ) : (
          <div dangerouslySetInnerHTML={{ __html: optimizedBodyHtml }} />
        )}
      </div>
    </>
  );
}
