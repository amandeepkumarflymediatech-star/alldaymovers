"use client";

import React, { useState } from "react";
import { useQuoteModal } from "./QuoteModalContext";
import { showErrorAlert, showSuccessAlert } from "@/lib/swal";

export function QuoteModal() {
  const { isOpen, closeQuoteModal } = useQuoteModal();
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [moveType, setMoveType] = useState("residential");
  const [moveDate, setMoveDate] = useState("");
  const [fromCity, setFromCity] = useState("");
  const [toCity, setToCity] = useState("");
  const [fullName, setFullName] = useState("");
  const [phoneNum, setPhoneNum] = useState("");

  const todayStr = new Date().toISOString().split("T")[0];

  const handleClose = () => {
    closeQuoteModal();
    if (submitted) {
      setTimeout(() => setSubmitted(false), 300);
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMsg(null);

    try {
      const formData = new FormData();
      formData.append("form_type", "Instant Quote Modal");
      formData.append("service", moveType);
      formData.append("moveDate", moveDate);
      formData.append("movingFrom", fromCity);
      formData.append("movingTo", toCity);
      formData.append("fullName", fullName);
      formData.append("phone", phoneNum);
      formData.append("pageUrl", window.location.href);

      const res = await fetch("/api/submit-inquiry/", {
        method: "POST",
        body: formData,
      });
      const data = (await res.json()) as { success?: boolean; message?: string };
      if (!res.ok || !data.success) {
        const msg = data.message || "Submission failed. Please call 587-839-9052.";
        setErrorMsg(msg);
        void showErrorAlert("Submission Failed", msg);
      } else {
        setSubmitted(true);
        void showSuccessAlert(
          "Quote Request Received!",
          "Our Calgary dispatch team will contact you shortly with your estimate."
        );
      }
    } catch {
      const msg = "Submission failed. Please call 587-839-9052.";
      setErrorMsg(msg);
      void showErrorAlert("Connection Error", msg);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className={`quote-modal-overlay${isOpen ? " active" : ""}`}
      id="quoteModalOverlay"
      role="dialog"
      aria-modal="true"
      aria-label="Request Instant Moving Quote"
      onClick={(e) => {
        if (e.target === e.currentTarget) handleClose();
      }}
    >
      <div className="quote-modal-card">
        <button
          type="button"
          className="modal-close-btn"
          id="modalCloseBtn"
          aria-label="Close Modal"
          onClick={handleClose}
        >
          &times;
        </button>

        <div className="modal-header-content">
          <h3>Get an Instant Moving Quote</h3>
          <p>Guaranteed transparent rates • No hidden fuel or staircase surcharges</p>
        </div>

        {submitted ? (
          <div style={{ textAlign: "center", padding: "30px 10px" }}>
            <div
              style={{
                width: 60,
                height: 60,
                background: "#FBF4DE",
                color: "#D4A017",
                borderRadius: "50%",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                margin: "0 auto 16px",
                fontSize: 28,
              }}
            >
              ✓
            </div>
            <h4
              style={{
                fontFamily: "var(--font-heading)",
                fontSize: 26,
                color: "#171717",
                marginBottom: 8,
              }}
            >
              Quote Request Received!
            </h4>
            <p
              style={{
                fontSize: 14,
                color: "#555555",
                maxWidth: 400,
                margin: "0 auto 20px",
              }}
            >
              Thank you! One of our Calgary moving dispatch specialists is reviewing
              your route and will contact you within <strong>15 minutes</strong> with
              a personalized all-inclusive quote.
            </p>
            <div
              style={{
                background: "#F8F7F3",
                padding: "12px 18px",
                borderRadius: 8,
                border: "1px solid #E8E5DD",
                display: "inline-block",
                fontSize: 13,
                fontWeight: 600,
                color: "#171717",
              }}
            >
              Need immediate dispatch? Call:{" "}
              <a
                href="tel:5878399052"
                style={{ color: "#D4A017", fontWeight: 700 }}
              >
                587-839-9052
              </a>
            </div>
          </div>
        ) : (
          <form className="quote-modal-form" id="quoteModalForm" onSubmit={handleSubmit}>
            <div className="form-group-row">
              <div className="form-field">
                <label className="form-label" htmlFor="moveType">
                  Move Type
                </label>
                <select
                  id="moveType"
                  className="form-select"
                  value={moveType}
                  onChange={(e) => setMoveType(e.target.value)}
                  required
                >
                  <option value="residential">Residential Moving</option>
                  <option value="business">Commercial &amp; Office Moving</option>
                  <option value="long-distance">Long Distance / Cross Canada</option>
                  <option value="storage">Storage &amp; Packing Only</option>
                </select>
              </div>
              <div className="form-field">
                <label className="form-label" htmlFor="moveDate">
                  Preferred Move Date
                </label>
                <input
                  type="date"
                  id="moveDate"
                  className="form-input"
                  min={todayStr}
                  value={moveDate}
                  onChange={(e) => setMoveDate(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="form-group-row">
              <div className="form-field">
                <label className="form-label" htmlFor="fromCity">
                  Moving From (Postal/City)
                </label>
                <input
                  type="text"
                  id="fromCity"
                  className="form-input"
                  placeholder="e.g. Calgary SW, AB"
                  value={fromCity}
                  onChange={(e) => setFromCity(e.target.value)}
                  required
                />
              </div>
              <div className="form-field">
                <label className="form-label" htmlFor="toCity">
                  Moving To (Postal/City)
                </label>
                <input
                  type="text"
                  id="toCity"
                  className="form-input"
                  placeholder="e.g. Edmonton, Vancouver, Toronto"
                  value={toCity}
                  onChange={(e) => setToCity(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="form-group-row">
              <div className="form-field">
                <label className="form-label" htmlFor="fullName">
                  Your Full Name
                </label>
                <input
                  type="text"
                  id="fullName"
                  className="form-input"
                  placeholder="John Doe"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required
                />
              </div>
              <div className="form-field">
                <label className="form-label" htmlFor="phoneNum">
                  Phone Number
                </label>
                <input
                  type="tel"
                  id="phoneNum"
                  className="form-input"
                  placeholder="587-839-9052"
                  value={phoneNum}
                  onChange={(e) => setPhoneNum(e.target.value)}
                  required
                />
              </div>
            </div>

            {errorMsg && (
              <p style={{ color: "#b91c1c", fontSize: 13, marginBottom: 10 }}>
                {errorMsg}
              </p>
            )}

            <button
              type="submit"
              className="btn-submit-quote"
              disabled={submitting}
            >
              <span>
                {submitting
                  ? "Calculating Estimate..."
                  : "Calculate & Lock In My Rate"}
              </span>
              {!submitting && (
                <svg
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.5"
                >
                  <polyline points="9 18 15 12 9 6"></polyline>
                </svg>
              )}
            </button>

            <p className="form-guarantee-note">
              🔒 Privacy Protected • 100% Free No-Obligation Guaranteed Estimate
            </p>
          </form>
        )}
      </div>
    </div>
  );
}
