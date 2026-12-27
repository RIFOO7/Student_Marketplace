import { Link } from 'react-router-dom';
import { Button } from '../components/ui';

/**
 * Legacy route placeholder retained cleanly during Nirvor's free initial launch.
 * `/wallet` currently redirects to `/my-tasks` in App.tsx.
 */
export function WalletPage() {
  return (
    <div className="max-w-lg mx-auto px-4 py-16 text-center space-y-4">
      <h1 className="text-2xl font-bold text-[#064E3B] dark:text-[#ECFDF5]">
        Free during initial launch
      </h1>
      <p className="text-sm text-[#64748B] dark:text-[#A7B9B0]">
        Nirvor does not use tokens, wallets, or platform fees in this release. You can explore services, post requests, and apply freely.
      </p>
      <Link to="/explore">
        <Button>Explore Services</Button>
      </Link>
    </div>
  );
}
