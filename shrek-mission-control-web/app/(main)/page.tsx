import Breaking from '@/components/Breaking';
import NewsDashboard from '@/components/NewsDashboard';

export default function HomePage() {
  return (
    <div className="stack">
      <Breaking />
      <NewsDashboard />
    </div>
  );
}
