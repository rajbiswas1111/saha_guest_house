import React from 'react';

interface BrandLogoProps {
  variant?: 'light' | 'dark';
  compact?: boolean;
}

export const BrandLogo: React.FC<BrandLogoProps> = ({ variant = 'light', compact = false }) => {
  const isDark = variant === 'dark';

  return (
    <div className="flex items-center gap-2 sm:gap-2.5 select-none min-w-0">
      {/* Double-line luxury monogram matching reference */}
      <div
        className={`relative flex shrink-0 items-center justify-center rounded-lg border ${
          isDark
            ? 'border-[#C8A24B]/40 bg-[#18243E]'
            : 'border-[#C8A24B]/35 bg-[#FCF8EC]'
        } ${compact ? 'h-8 w-8' : 'h-8 w-8 sm:h-10 sm:w-10'}`}
      >
        <svg
          viewBox="0 0 40 40"
          className={compact ? 'h-5 w-5' : 'h-5 w-5 sm:h-7 sm:w-7'}
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M11 9V31M14 9V31M26 9V31M29 9V31"
            stroke={isDark ? '#E8CF8E' : '#131E3A'}
            strokeWidth="1.6"
            strokeLinecap="round"
          />
          <path
            d="M9 9H16M24 9H31M9 31H16M24 31H31"
            stroke="#C8A24B"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
          <path
            d="M11 20C15 17 25 23 29 20"
            stroke="#C8A24B"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      </div>
      <div className="leading-tight min-w-0">
        <div
          className={`font-serif font-semibold tracking-[0.04em] sm:tracking-[0.06em] uppercase truncate ${
            compact ? 'text-[13px]' : 'text-[12.5px] sm:text-[17px]'
          } ${isDark ? 'text-white' : 'text-[#131E3A]'}`}
        >
          Saha Guest House
        </div>
        <div
          className={`text-[8.5px] sm:text-[10px] font-medium tracking-[0.08em] sm:tracking-[0.14em] uppercase truncate ${
            isDark ? 'text-slate-400' : 'text-[#64748B]'
          }`}
        >
          Guest House &amp; Restaurant
        </div>
      </div>
    </div>
  );
};
