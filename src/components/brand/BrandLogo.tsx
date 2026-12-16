import React from 'react';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  theme?: 'light' | 'dark';
  showSubtitle?: boolean;
  className?: string;
}

export const BrandEmblem: React.FC<{ className?: string }> = ({ className = 'w-9 h-9' }) => (
  <svg
    viewBox="0 0 44 44"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <rect width="44" height="44" rx="11" fill="#065F46" />
    <rect x="1.5" y="1.5" width="41" height="41" rx="9.5" stroke="#10B981" strokeOpacity="0.45" strokeWidth="1.5" />
    {/* Speed / freight road lanes */}
    <path d="M9 14H23.5" stroke="#34D399" strokeWidth="2.4" strokeLinecap="round" />
    <path d="M9 20H18" stroke="#A7F3D0" strokeWidth="2.2" strokeLinecap="round" />
    {/* Stylized freight truck silhouette */}
    <path
      d="M15 28V16.5C15 15.67 15.67 15 16.5 15H27.5C28.33 15 29 15.67 29 16.5V28H15Z"
      fill="#FFFFFF"
    />
    <path
      d="M29 19.5H33.2C33.82 19.5 34.38 19.88 34.61 20.46L36.2 24.4C36.33 24.73 36.4 25.08 36.4 25.43V28H29V19.5Z"
      fill="#D1FAE5"
    />
    {/* Emerald forward chevron inside cargo box */}
    <path
      d="M19.5 19L23.5 21.5L19.5 24"
      stroke="#065F46"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    {/* Wheels */}
    <circle cx="19.5" cy="29.5" r="3" fill="#0F172A" stroke="#FFFFFF" strokeWidth="1.6" />
    <circle cx="32" cy="29.5" r="3" fill="#0F172A" stroke="#FFFFFF" strokeWidth="1.6" />
    {/* Ground bar */}
    <path d="M10 34.5H34" stroke="#34D399" strokeWidth="2" strokeLinecap="round" strokeOpacity="0.7" />
  </svg>
);

export const BrandLogo: React.FC<BrandLogoProps> = ({
  size = 'md',
  theme = 'light',
  showSubtitle = true,
  className = '',
}) => {
  const emblemSize =
    size === 'sm' ? 'w-8 h-8' : size === 'lg' ? 'w-11 h-11' : 'w-9 h-9';
  const titleSize =
    size === 'sm' ? 'text-[15px]' : size === 'lg' ? 'text-xl' : 'text-[17px]';
  const titleColor = theme === 'dark' ? 'text-white' : 'text-slate-900';
  const accentColor = theme === 'dark' ? 'text-emerald-400' : 'text-emerald-700';
  const subColor = theme === 'dark' ? 'text-slate-400' : 'text-slate-500';

  return (
    <div className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <BrandEmblem className={`${emblemSize} shrink-0 shadow-sm rounded-[11px]`} />
      <div className="text-right leading-tight">
        <div
          className={`${titleSize} font-extrabold tracking-tight ${titleColor} flex items-center gap-1`}
          dir="ltr"
        >
          <span>Transport</span>
          <span className={accentColor}>Dz</span>
        </div>
        {showSubtitle && (
          <div className={`text-[10.5px] font-medium ${subColor} mt-0.5`}>
            شبكة نقل البضائع في الجزائر
          </div>
        )}
      </div>
    </div>
  );
};

interface VehicleBrandStampProps {
  compact?: boolean;
  className?: string;
}

/**
 * Clean brand corner stamp placed on all default truck & vehicle visuals so the
 * official Transport Dz emblem and name appear consistently across every card and preview.
 */
export const VehicleBrandStamp: React.FC<VehicleBrandStampProps> = ({
  compact = false,
  className = '',
}) => (
  <div
    className={`inline-flex items-center gap-1.5 rounded-lg bg-slate-950/75 backdrop-blur-md border border-white/15 shadow-sm pointer-events-none select-none ${
      compact ? 'px-2 py-1' : 'px-2.5 py-1.5'
    } ${className}`}
    dir="ltr"
  >
    <BrandEmblem className={compact ? 'w-4 h-4 rounded-[4px]' : 'w-5 h-5 rounded-[5px]'} />
    <span className={`${compact ? 'text-[10.5px]' : 'text-[11.5px]'} font-extrabold tracking-tight text-white`}>
      Transport <span className="text-emerald-400">Dz</span>
    </span>
  </div>
);
