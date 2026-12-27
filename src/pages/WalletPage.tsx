import { Link } from 'react-router-dom';
import { Button } from '../components/ui';

/**
 * Legacy route placeholder retained cleanly during Nirvor's free initial launch.
 * `/wallet` currently redirects to `/my-tasks` in App.tsx.
 */
export function WalletPage() {
  return (
    <div className="max-w-lg mx-auto px-4 py-16 text-center space-y-4">
      <h1 className="text-2xl font-bold text-[#123C32] dark:text-[#EBF5F0]">
        Free during initial launch
      </h1>
      <p className="text-sm text-[#52675F] dark:text-[#9BB5AA]">
        Nirvor does not use tokens, wallets, or platform fees in this release. You can explore services, post requests, and apply freely.
      </p>
      <Link to="/explore">
        <Button>Explore Services</Button>
      </Link>
    </div>
  );
}
