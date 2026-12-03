"use client";

import Link from "next/link";
import { useState, useEffect } from "react";
import { useSiteText } from "@/components/V2/useSiteText";

// Cookie notice in the V2 look: a slim bar at the bottom of the screen
// instead of a full-screen box, so the page stays readable and scrollable
// while the visitor decides. Same cookie and the same Google consent update
// as before. Texts: admin > New design texts > Cookie notice.
const Cookies = () => {
  const [visible, setVisible] = useState(false);
  const { t } = useSiteText("cookies");

  useEffect(() => {
    const consent = document.cookie
      .split("; ")
      .find((row) => row.startsWith("mySiteCookieConsent="));
    if (!consent) setVisible(true);
  }, []);

  const setCookie = (value) => {
    const expires = new Date();
    expires.setDate(expires.getDate() + 150);
    document.cookie = `mySiteCookieConsent=${value}; expires=${expires.toUTCString()}; path=/`;
  };

  const handleAccept = () => {
    setCookie("true");
    setVisible(false);
    if (typeof window !== "undefined" && typeof window.gtag === "function") {
      window.gtag("consent", "update", {
        ad_storage: "granted",
        analytics_storage: "granted",
      });
    }
  };

  const handleDecline = () => {
    setCookie("false");
    setVisible(false);
  };

  if (!visible) return null;

  const linkText = t("linkText", "Privacy Policy");

  return (
    <div
      role="dialog"
      aria-label="Cookie consent"
      className="v2-fadeup fixed inset-x-4 bottom-4 z-[9999] mx-auto max-w-[860px] rounded-[18px] border border-white/10 bg-[#0E1015]/95 p-5 shadow-[0_20px_60px_rgba(0,0,0,0.55)] backdrop-blur-md sm:bottom-5 sm:flex sm:items-center sm:gap-6 sm:px-6 sm:py-4"
    >
      <div className="min-w-0 flex-1">
        <p className="font-display text-[14px] font-semibold tracking-[0.04em] text-white">
          {t("title", "Cookies on FILM6")}
        </p>
        <p className="mt-1 font-body text-[13px] leading-[1.55] text-white/65">
          {t(
            "text",
            "We use cookies to improve your experience, analyse site traffic and personalise content.",
          )}{" "}
          {linkText && (
            <Link
              href={t("linkUrl", "/privacy")}
              className="text-[#69BDE9] underline-offset-4 hover:underline"
            >
              {linkText}
            </Link>
          )}
        </p>
      </div>
      <div className="mt-4 flex shrink-0 items-center gap-3 sm:mt-0">
        <button
          type="button"
          onClick={handleAccept}
          className="rounded-full bg-[#69BDE9] px-6 py-2.5 font-body text-[13px] font-semibold text-[#07080C] shadow-[0_8px_30px_rgba(105,189,233,0.28)] transition-colors hover:bg-white"
        >
          {t("acceptText", "Accept")}
        </button>
        <button
          type="button"
          onClick={handleDecline}
          className="rounded-full border border-white/20 px-6 py-2.5 font-body text-[13px] font-semibold text-white transition-colors hover:border-white/60 hover:bg-white/5"
        >
          {t("declineText", "Decline")}
        </button>
      </div>
    </div>
  );
};

export default Cookies;
