import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/usePWAInstall';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-20 lg:bottom-4 left-4 z-30 flex items-center gap-2 rounded-xl bg-[#0F2544] dark:bg-[#131C2E] border border-[#C9963B]/40 px-3 py-2 text-xs font-medium text-white shadow-lg"
    >
      <WifiOff className="w-3.5 h-3.5 text-[#D4A853] shrink-0" />
      <span>Modo offline — dados guardados no dispositivo</span>
    </div>
  );
};
