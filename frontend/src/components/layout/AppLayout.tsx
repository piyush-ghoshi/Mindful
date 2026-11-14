import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import TopNav from './TopNav';
import SOSButton from '../SOSButton';
import ErrorBoundary from '../common/ErrorBoundary';

const AppLayout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="min-h-screen flex flex-col bg-[#FBFBF9] dark:bg-[#111614] text-[#1C2420] dark:text-[#EDEDE8] transition-colors duration-300">
      <TopNav onMenuToggle={() => setSidebarOpen((o) => !o)} />

      <div className="flex flex-1 overflow-hidden relative">
        <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />

        {sidebarOpen && (
          <div
            className="fixed inset-0 bg-[#111614]/40 backdrop-blur-xs z-30 md:hidden transition-opacity duration-300"
            onClick={() => setSidebarOpen(false)}
            aria-label="Close menu overlay"
          />
        )}

        <main className="flex-1 overflow-y-auto px-4 sm:px-6 md:px-8 py-6 md:py-8">
          <div className="max-w-5xl mx-auto w-full">
            <ErrorBoundary fallbackTitle="Session Interrupted" fallbackMessage="We encountered an issue displaying this page. Your wellness records are intact.">
              <Outlet />
            </ErrorBoundary>
          </div>
        </main>
      </div>

      <SOSButton />
    </div>
  );
};

export default AppLayout;
