
import { useEffect, useState } from 'react';
import { Download, WifiOff } from 'lucide-react';

export default function PWAControls() {
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [installPrompt, setInstallPrompt] = useState(null);
  const [isInstalled, setIsInstalled] = useState(false);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    const handleInstallAvailable = (event) => {
      event.preventDefault();
      setInstallPrompt(event);
    };

    const handleInstalled = () => {
      setIsInstalled(true);
      setInstallPrompt(null);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    window.addEventListener(
      'beforeinstallprompt',
      handleInstallAvailable,
    );
    window.addEventListener('appinstalled', handleInstalled);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener(
        'beforeinstallprompt',
        handleInstallAvailable,
      );
      window.removeEventListener('appinstalled', handleInstalled);
    };
  }, []);

  const handleInstall = async () => {
    if (!installPrompt) return;

    await installPrompt.prompt();
    await installPrompt.userChoice;

    setInstallPrompt(null);
  };

  return (
    <>
      {!isOnline && (
        <div
          role="status"
          className="sticky top-0 z-[100] flex items-center justify-center gap-2 bg-amber-500 px-4 py-2 text-center text-sm font-medium text-white"
        >
          <WifiOff size={18} />
          You are offline. Showing available cached data.
        </div>
      )}

      {isOnline && installPrompt && !isInstalled && (
        <div className="fixed bottom-4 right-4 z-[100]">
          <button
            type="button"
            onClick={handleInstall}
            className="flex items-center gap-2 rounded-lg bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground shadow-lg"
          >
            <Download size={18} />
            Install JobTrack
          </button>
        </div>
      )}
    </>
  );
}
