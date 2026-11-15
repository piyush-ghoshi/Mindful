import React from 'react';

interface MindfulLogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  showText?: boolean;
  subtitle?: string;
}

export const MindfulLogo: React.FC<MindfulLogoProps> = ({
  size = 'md',
  className = '',
  showText = false,
  subtitle,
}) => {
  const sizeMap = {
    sm: 'w-7 h-7',
    md: 'w-8 h-8',
    lg: 'w-9 h-9',
    xl: 'w-11 h-11',
  };

  const imgSize = sizeMap[size] || sizeMap.md;

  return (
    <div className={`flex items-center gap-2.5 ${className}`}>
      <div
        className={`relative ${imgSize} rounded-xl overflow-hidden shadow-xs border border-[rgba(0,0,0,0.06)] dark:border-[rgba(255,255,255,0.08)] bg-[#141C19] flex-shrink-0 flex items-center justify-center transition-transform duration-300 group-hover:scale-105`}
      >
        <img
          src="/mindful_logo.png"
          alt="Mindful Sanctuary Logo"
          className="w-full h-full object-cover"
          loading="eager"
        />
      </div>
      {showText && (
        <div className="flex flex-col">
          <span className="font-serif text-lg font-bold tracking-tight text-[#1C2420] dark:text-[#EDEDE8] leading-tight">
            Mindful
          </span>
          {subtitle && (
            <span className="text-[10px] text-[#8E9E96] dark:text-[#586860] uppercase tracking-wider font-semibold">
              {subtitle}
            </span>
          )}
        </div>
      )}
    </div>
  );
};

export default MindfulLogo;
