import Executive from "@/components/money/Executive";
import Leaderboard from "@/components/money/Leaderboard";
import PacLeaders from "@/components/money/PacLeaders";
import WealthChart from "@/components/money/WealthChart";

export const metadata = { title: "Follow the Money | AngryMaleVet Mission Control" };

export default function MoneyPage() {
  return (
    <div className="stack">
      <section className="card accent-card">
        <p className="eyebrow">Follow the Money</p>
        <h2>Who is trading, who is paying, and who holds the wealth</h2>
        <p className="meta small">
          Sources: stock trades via{" "}
          <a className="ext" href="https://www.bargo.ai" target="_blank" rel="noopener noreferrer">
            Bargo
          </a>{" "}
          (from House Clerk and Senate filings), campaign money from the Federal Election Commission, wealth shares from the Federal Reserve through FRED, debt from the U.S. Treasury.
        </p>
      </section>

      <section className="card">
        <h3 className="sub-h">Congress: most active stock traders</h3>
        <Leaderboard />
      </section>

      <section className="card">
        <h3 className="sub-h">Congress: top 5 by PAC money</h3>
        <PacLeaders />
      </section>

      <section className="card">
        <h3 className="sub-h">Top 1% versus everyone else</h3>
        <WealthChart />
      </section>

      <section className="card">
        <h3 className="sub-h">President and Vice President</h3>
        <Executive />
      </section>
    </div>
  );
}
