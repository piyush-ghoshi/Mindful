import React from 'react';
import { Link } from 'react-router-dom';
import { Sparkles, type LucideIcon } from 'lucide-react';

interface EmptyStateProps {
  icon?: LucideIcon;
  title: string;
  description: string;
  actionText?: string;
  actionLabel?: string;
  actionTo?: string;
  onAction?: () => void;
  className?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon: Icon = Sparkles,
  title,
  description,
  actionText,
  actionLabel,
  actionTo,
  onAction,
  className = '',
}) => {
  const btnLabel = actionLabel || actionText;
  return (
    <div
      className={`p-10 sm:p-14 rounded-2xl bg-white dark:bg-[#18201D] border border-[rgba(30,41,35,0.07)] dark:border-[rgba(255,255,255,0.07)] text-center flex flex-col items-center justify-center space-y-4 shadow-xs ${className}`}
    >
      <div className="w-14 h-14 rounded-2xl bg-[#EBF2ED] dark:bg-[#222B27] text-[#2E5A44] dark:text-[#528D6D] flex items-center justify-center transition-transform hover:scale-105 duration-300">
        <Icon size={24} />
      </div>

      <div className="space-y-1.5 max-w-sm">
        <h3 className="text-lg font-serif font-bold text-[#1C2420] dark:text-[#EDEDE8]">
          {title}
        </h3>
        <p className="text-sm text-[#586860] dark:text-[#94A39A] leading-relaxed">
          {description}
        </p>
      </div>

      {(btnLabel && (actionTo || onAction)) && (
        <div className="pt-2">
          {actionTo ? (
            <Link
              to={actionTo}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#2E5A44] hover:bg-[#244836] text-white text-sm font-medium transition-colors shadow-xs"
            >
              {btnLabel}
            </Link>
          ) : (
            <button
              type="button"
              onClick={onAction}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#2E5A44] hover:bg-[#244836] text-white text-sm font-medium transition-colors shadow-xs cursor-pointer"
            >
              {btnLabel}
            </button>
          )}
        </div>
      )}
    </div>
  );
};

export default EmptyState;
