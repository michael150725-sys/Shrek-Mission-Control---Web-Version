import { cached } from "./cache";
import { getJson } from "./http";

// Total public debt outstanding, from the Treasury's "Debt to the Penny" dataset (no key needed).
export type Debt = { date: string; amount: number; previous: number | null };

type Res = { data?: { record_date?: string; tot_pub_debt_out_amt?: string }[] };

export const getDebt = () =>
  cached<Debt>("treasury:debt", 6 * 3600, async () => {
    const res = await getJson<Res>(
      "https://api.fiscaldata.treasury.gov/services/api/fiscal_service/v2/accounting/od/debt_to_penny?fields=record_date,tot_pub_debt_out_amt&sort=-record_date&page%5Bsize%5D=2",
    );
    const rows = res.data ?? [];
    const amount = Number(rows[0]?.tot_pub_debt_out_amt);
    if (!rows[0]?.record_date || !Number.isFinite(amount)) throw new Error("debt_parse");
    const prev = Number(rows[1]?.tot_pub_debt_out_amt);
    return { date: rows[0].record_date, amount, previous: Number.isFinite(prev) ? prev : null };
  });
