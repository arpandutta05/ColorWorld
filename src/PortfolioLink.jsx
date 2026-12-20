import React from "react";

export default function PortfolioLink() {
  return (
    <a className="portfolio" href="https://arpandutta.me" target="_blank"
      rel="noopener noreferrer" aria-label="AD · Arpan Dutta portfolio (opens in a new tab)">
      <span className="monogram">AD</span>
      Arpan Dutta
      <span className="portfolio-label">Portfolio ↗</span>
    </a>
  );
}
