// President and Vice President. Pass 1 links straight to the official filings instead of
// repeating numbers from memory. Hand-checked figures can be added here later.
export default function Executive() {
  return (
    <div className="board-grid">
      <div className="card inner">
        <p className="eyebrow">President</p>
        <h4 className="sub-h">Donald J. Trump</h4>
        <p className="meta small">Republican. 47th President.</p>
      </div>
      <div className="card inner">
        <p className="eyebrow">Vice President</p>
        <h4 className="sub-h">JD Vance</h4>
        <p className="meta small">Republican. 50th Vice President.</p>
      </div>
      <div className="exec-note">
        <p className="small">
          The President and Vice President file an annual public financial disclosure (OGE Form 278e). On June 30, 2026, the Office of Government Ethics said it had received the 2026 annual reports and
          that they were under review, and that it would post them when available.
        </p>
        <p className="small">
          <a href="https://extapps2.oge.gov/Web/OGE.nsf/accessdocs_disclosure-quickstart" target="_blank" rel="noopener noreferrer">
            How to get the reports (OGE)
          </a>
          {" · "}
          <a href="https://www.whitehouse.gov/financial-disclosures" target="_blank" rel="noopener noreferrer">
            White House disclosures page
          </a>
          {" · "}
          <a href="https://www.whitehouse.gov/administration/" target="_blank" rel="noopener noreferrer">
            The Administration
          </a>
        </p>
        <p className="meta small">Figures from these filings are not summarized here yet. They will be added by hand, with a link to the exact filing, so every number can be checked.</p>
      </div>
    </div>
  );
}
