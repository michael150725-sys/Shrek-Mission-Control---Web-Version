import ComingSoon from "@/components/ComingSoon";

export const metadata = { title: "Follow the Money | AngryMaleVet Mission Control" };

export default function MoneyPage() {
  return (
    <ComingSoon
      title="Follow the Money"
      blurb="Track the money behind the people and bills in the news."
      items={[
        "Member of Congress profiles: stock trades, campaign money, lobbying",
        "Top 1% versus everyone else: wealth share charts and bill impact cards",
        "Big names: insider sales, federal contracts, lobbying, donations",
        "President and Vice President financial disclosures",
        "Quick pills: national debt, market arrows, wealth share, and more",
      ]}
    />
  );
}
