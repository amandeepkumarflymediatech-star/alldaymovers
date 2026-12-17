"use client";

import React, { useEffect, useState } from "react";

const SNOW_STORAGE_KEY = "adm-xmas-snow-paused";

interface FlakeSpec {
  left: string;
  size: string;
  opacity: number;
  duration: string;
  delay: string;
  sway: string;
}

const SNOWFLAKES: FlakeSpec[] = [
  { left: "3%", size: "6px", opacity: 0.72, duration: "13s", delay: "-2s", sway: "22px" },
  { left: "8%", size: "4px", opacity: 0.55, duration: "17s", delay: "-9s", sway: "-18px" },
  { left: "13%", size: "7px", opacity: 0.8, duration: "12s", delay: "-4s", sway: "26px" },
  { left: "18%", size: "5px", opacity: 0.6, duration: "15s", delay: "-11s", sway: "-24px" },
  { left: "23%", size: "6px", opacity: 0.7, duration: "14s", delay: "-6s", sway: "19px" },
  { left: "28%", size: "4px", opacity: 0.52, duration: "18s", delay: "-14s", sway: "-15px" },
  { left: "33%", size: "8px", opacity: 0.78, duration: "11.5s", delay: "-3s", sway: "28px" },
  { left: "38%", size: "5px", opacity: 0.64, duration: "16s", delay: "-8s", sway: "-22px" },
  { left: "43%", size: "6px", opacity: 0.74, duration: "13.5s", delay: "-5s", sway: "20px" },
  { left: "48%", size: "4px", opacity: 0.5, duration: "19s", delay: "-12s", sway: "-25px" },
  { left: "53%", size: "7px", opacity: 0.76, duration: "12.5s", delay: "-1s", sway: "24px" },
  { left: "58%", size: "5px", opacity: 0.6, duration: "15.5s", delay: "-10s", sway: "-19px" },
  { left: "63%", size: "6px", opacity: 0.72, duration: "14.5s", delay: "-7s", sway: "21px" },
  { left: "68%", size: "4px", opacity: 0.56, duration: "17.5s", delay: "-15s", sway: "-17px" },
  { left: "73%", size: "7px", opacity: 0.82, duration: "12s", delay: "-4.5s", sway: "25px" },
  { left: "78%", size: "5px", opacity: 0.62, duration: "16.5s", delay: "-13s", sway: "-21px" },
  { left: "83%", size: "6px", opacity: 0.7, duration: "13.8s", delay: "-2.5s", sway: "18px" },
  { left: "88%", size: "4px", opacity: 0.55, duration: "18.5s", delay: "-9.5s", sway: "-23px" },
  { left: "92%", size: "7px", opacity: 0.78, duration: "12.8s", delay: "-6.5s", sway: "22px" },
  { left: "96%", size: "5px", opacity: 0.64, duration: "15.2s", delay: "-11.5s", sway: "-16px" },
  { left: "21%", size: "5px", opacity: 0.6, duration: "14.2s", delay: "-7.5s", sway: "16px" },
  { left: "46%", size: "6px", opacity: 0.68, duration: "13.2s", delay: "-10.5s", sway: "-20px" },
  { left: "66%", size: "5px", opacity: 0.58, duration: "16.2s", delay: "-3.5s", sway: "23px" },
  { left: "86%", size: "6px", opacity: 0.7, duration: "14.8s", delay: "-8.5s", sway: "-18px" },
];

export function ChristmasTreeIcon({ className }: { className?: string }) {
  return (
    <svg
      className={className || "xmas-tree-icon"}
      viewBox="0 0 48 56"
      fill="none"
      aria-hidden="true"
    >
      <polygon
        points="24,2 26.2,6.6 31.2,7.2 27.6,10.6 28.5,15.5 24,13.1 19.5,15.5 20.4,10.6 16.8,7.2 21.8,6.6"
        fill="#FACC15"
      />
      <polygon points="24,11 13,26 35,26" fill="#15803D" />
      <polygon points="24,19 9,36 39,36" fill="#166534" />
      <polygon points="24,28 6,46 42,46" fill="#14532D" />
      <rect x="20.5" y="46" width="7" height="8" rx="1.5" fill="#78350F" />
      <circle cx="21" cy="23" r="2" fill="#EF4444" />
      <circle cx="28" cy="24" r="1.8" fill="#FACC15" />
      <circle cx="17" cy="33" r="2.1" fill="#FACC15" />
      <circle cx="26" cy="31" r="2" fill="#FFFFFF" />
      <circle cx="31" cy="34" r="2" fill="#EF4444" />
      <circle cx="15" cy="42" r="2.2" fill="#EF4444" />
      <circle cx="24" cy="40" r="2.2" fill="#FACC15" />
      <circle cx="33" cy="43" r="2" fill="#FFFFFF" />
    </svg>
  );
}

export function ChristmasHolidayRibbon() {
  const [snowPaused, setSnowPaused] = useState(false);

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(SNOW_STORAGE_KEY);
      if (saved === "1") {
        setSnowPaused(true);
        document.documentElement.setAttribute("data-xmas-snow", "paused");
      } else {
        document.documentElement.setAttribute("data-xmas-snow", "active");
      }
    } catch {
      document.documentElement.setAttribute("data-xmas-snow", "active");
    }

    return () => {
      document.documentElement.removeAttribute("data-xmas-snow");
    };
  }, []);

  const toggleSnow = () => {
    const next = !snowPaused;
    setSnowPaused(next);
    document.documentElement.setAttribute(
      "data-xmas-snow",
      next ? "paused" : "active"
    );
    try {
      window.localStorage.setItem(SNOW_STORAGE_KEY, next ? "1" : "0");
    } catch {
      // ignore storage errors
    }
  };

  return (
    <div
      className="xmas-holiday-ribbon"
      role="region"
      aria-label="Holiday Season Notice"
      style={{
        background: "linear-gradient(90deg, #7f1d1d 0%, #b91c1c 40%, #991b1b 100%)",
        color: "#ffffff",
      }}
    >
      <div className="site-container">
        <div className="xmas-holiday-ribbon-inner">
          <div className="xmas-ribbon-copy" style={{ color: "#ffffff" }}>
            <ChristmasTreeIcon className="xmas-ribbon-tree-icon" />
            <span
              className="xmas-ribbon-badge"
              style={{
                backgroundColor: "#7f1d1d",
                color: "#fef08a",
                border: "1px solid rgba(253, 224, 71, 0.65)",
              }}
            >
              Season&apos;s Greetings
            </span>
            <span style={{ color: "#ffffff" }}>
              Merry Christmas from AllDay Movers — 24/7 Holiday &amp; Winter Moving
              Across Calgary &amp; Canada
            </span>
          </div>
          <div className="xmas-ribbon-actions">
            <button
              type="button"
              className="xmas-snow-toggle-btn"
              onClick={toggleSnow}
              style={{
                backgroundColor: "#0f291e",
                color: "#ffffff",
                border: "1px solid rgba(255, 255, 255, 0.45)",
              }}
            >
              <span aria-hidden="true" style={{ color: "#ffffff" }}>
                {snowPaused ? "❄" : "⏸"}
              </span>
              <span style={{ color: "#ffffff" }}>
                {snowPaused ? "Play Snow" : "Pause Snow"}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function ChristmasSantaHat() {
  return (
    <svg
      className="xmas-santa-hat"
      viewBox="0 0 64 42"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M10 30C12 13 24 3 41 4C49 4.5 55 10 55 19C49 16 42 16 38 19C36 22 36 26 38 30H10Z"
        fill="#B91C1C"
        stroke="#7F1D1D"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <rect
        x="6"
        y="29"
        width="38"
        height="10"
        rx="5"
        fill="#F8FAFC"
        stroke="#CBD5E1"
        strokeWidth="1.6"
      />
      <circle
        cx="55"
        cy="20"
        r="5.5"
        fill="#F8FAFC"
        stroke="#CBD5E1"
        strokeWidth="1.6"
      />
    </svg>
  );
}

export function ChristmasSnowfall() {
  return (
    <div className="xmas-snow-layer" aria-hidden="true">
      {SNOWFLAKES.map((flake, idx) => (
        <span
          key={idx}
          className="xmas-snowflake"
          style={
            {
              "--x": flake.left,
              "--s": flake.size,
              "--o": flake.opacity,
              "--d": flake.duration,
              "--delay": flake.delay,
              "--sway": flake.sway,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}
