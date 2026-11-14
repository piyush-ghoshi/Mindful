import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import CounsellorSidebar from './CounsellorSidebar';
import CounsellorTopNav from './CounsellorTopNav';
import ErrorBoundary from '../common/ErrorBoundary';

const CounsellorLayout = () => {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="min-h-screen flex bg-[#FBFBF9] dark:bg-[#111614] text-[#1C2420] dark:text-[#EDEDE8] transition-colors duration-300">
      <CounsellorSidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-[#111614]/40 backdrop-blur-xs z-30 md:hidden transition-opacity duration-300"
          onClick={() => setSidebarOpen(false)}
          aria-label="Close navigation overlay"
        />
      )}

      <div className="flex-1 flex flex-col min-h-screen md:ml-0 overflow-hidden">
        <CounsellorTopNav onMenuToggle={() => setSidebarOpen((o) => !o)} />
        <main className="flex-1 overflow-y-auto px-4 sm:px-6 md:px-8 py-6 md:py-8">
          <div className="max-w-6xl mx-auto w-full">
            <ErrorBoundary fallbackTitle="Clinical Portal Interruption" fallbackMessage="We encountered an issue displaying this counsellor view. Patient records remain securely saved.">
              <Outlet />
            </ErrorBoundary>
          </div>
        </main>
      </div>
    </div>
  );
};

export default CounsellorLayout;
