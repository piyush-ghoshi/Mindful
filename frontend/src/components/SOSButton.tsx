import { useNavigate } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';

const SOSButton = () => {
  const navigate = useNavigate();

  return (
    <div className="fixed bottom-6 right-6 z-40 group">
      <button
        onClick={() => navigate('/crisis-support')}
        className="relative flex items-center gap-2 px-4 py-3 rounded-full bg-[#B35638] hover:bg-[#9B452A] text-white shadow-md hover:shadow-lg transition-all duration-300 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B35638]"
        aria-label="Immediate Crisis Support & 24/7 Helplines"
        title="Immediate Crisis Support & 24/7 Helplines"
      >
        <ShieldAlert size={18} className="animate-pulse" />
        <span className="text-xs font-bold tracking-wider uppercase pr-1">SOS Support</span>
      </button>
    </div>
  );
};

export default SOSButton;
