import React from "react";

export default function PortfolioLink({ compact = false, label = "Portfolio" }) {
  return (
    <a className={compact ? "portfolio floating-ad" : "portfolio"} href="https://arpandutta.me" target="_blank"
      rel="noopener noreferrer" aria-label={`AD · Arpan Dutta ${label} ↗`}>
      <span className="monogram">AD</span>
      {!compact && "Arpan Dutta"}
      <span className="portfolio-label">{compact && "Arpan Dutta · "}{label} ↗</span>
    </a>
  );
}
