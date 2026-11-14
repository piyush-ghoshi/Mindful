import React from 'react';

interface SkeletonProps {
  className?: string;
  variant?: 'text' | 'rect' | 'circle' | 'card';
  height?: string | number;
  width?: string | number;
  rounded?: string;
}

export const Skeleton: React.FC<SkeletonProps> = ({
  className = '',
  variant = 'text',
  height,
  width,
  rounded,
}) => {
  const baseClasses = `skeleton-shimmer ${rounded || 'rounded-lg'}`;
  const variantClasses = {
    text: 'h-4 w-full rounded-md',
    rect: 'h-24 w-full rounded-xl',
    circle: 'h-10 w-10 rounded-full',
    card: 'h-40 w-full rounded-2xl',
  }[variant];

  const style: React.CSSProperties = {
    height: typeof height === 'number' ? `${height}px` : height,
    width: typeof width === 'number' ? `${width}px` : width,
  };

  return <div className={`${baseClasses} ${rounded ? '' : variantClasses} ${className}`} style={style} />;
};

/** High-fidelity skeleton for Dashboard view */
export const DashboardSkeleton = () => (
  <div className="space-y-8 animate-pulse">
    {/* Greeting & tip banner skeleton */}
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      <div className="md:col-span-2 space-y-3">
        <Skeleton variant="text" width={140} height={18} />
        <Skeleton variant="text" width="60%" height={36} />
        <Skeleton variant="text" width="80%" height={20} />
      </div>
      <div className="p-6 rounded-2xl bg-white dark:bg-[#18201D] border border-[rgba(30,41,35,0.06)] dark:border-[rgba(255,255,255,0.06)] space-y-3">
        <Skeleton variant="text" width={90} height={16} />
        <Skeleton variant="text" width="100%" height={16} />
        <Skeleton variant="text" width="70%" height={16} />
      </div>
    </div>

    {/* Quick links grid skeleton */}
    <div className="space-y-3">
      <Skeleton variant="text" width={160} height={20} />
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => (
          <div
            key={i}
            className="p-5 rounded-2xl bg-white dark:bg-[#18201D] border border-[rgba(30,41,35,0.06)] dark:border-[rgba(255,255,255,0.06)] flex flex-col items-center gap-3 text-center"
          >
            <Skeleton variant="circle" className="w-12 h-12 rounded-xl" />
            <Skeleton variant="text" width="70%" height={14} />
            <Skeleton variant="text" width="50%" height={12} />
          </div>
        ))}
      </div>
    </div>

    {/* Next appointment skeleton */}
    <Skeleton variant="rect" className="h-32 rounded-2xl" />

    {/* Stats row skeleton */}
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
      {[1, 2, 3].map((i) => (
        <div
          key={i}
          className="p-6 rounded-2xl bg-white dark:bg-[#18201D] border border-[rgba(30,41,35,0.06)] dark:border-[rgba(255,255,255,0.06)] space-y-3"
        >
          <Skeleton variant="text" width="40%" height={14} />
          <Skeleton variant="text" width="60%" height={28} />
          <Skeleton variant="text" width="50%" height={12} />
        </div>
      ))}
    </div>
  </div>
);

/** High-fidelity skeleton for Appointments list */
export const AppointmentsSkeleton = () => (
  <div className="space-y-4">
    {[1, 2, 3].map((i) => (
      <div
        key={i}
        className="p-6 rounded-2xl bg-white dark:bg-[#18201D] border border-[rgba(30,41,35,0.06)] dark:border-[rgba(255,255,255,0.06)] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
      >
        <div className="flex items-center gap-4 w-full sm:w-auto">
          <Skeleton variant="circle" className="w-12 h-12 rounded-xl" />
          <div className="space-y-2 flex-1 sm:flex-none">
            <Skeleton variant="text" width={180} height={18} />
            <Skeleton variant="text" width={220} height={14} />
          </div>
        </div>
        <Skeleton variant="text" width={120} height={36} className="rounded-xl" />
      </div>
    ))}
  </div>
);

export default Skeleton;
