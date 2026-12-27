export default function ComingSoon({
  title,
  blurb,
  items,
}: {
  title: string;
  blurb: string;
  items: string[];
}) {
  return (
    <section className="card accent-card accent-blue">
      <p className="eyebrow">Being built</p>
      <h2>{title}</h2>
      <p className="meta">{blurb}</p>
      <ul className="plain-list">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </section>
  );
}
