interface BrandLogoProps {
  collapsed?: boolean;
  onDark?: boolean;
  storeName?: string;
  slogan?: string;
}

export function BrandLogo({
  collapsed = false,
  onDark = true,
  storeName = 'DRIP COFFEE',
  slogan = 'The Cup That Connects Us',
}: BrandLogoProps) {
  const titleColor = onDark
    ? 'text-[#F5F0E8]'
    : 'text-[#3B2924] dark:text-[#F5F0E8]';
  const sloganColor = onDark
    ? 'text-[#D6C6B8]/80'
    : 'text-[#68554D] dark:text-[#B9ACA1]';
  const markBg = onDark
    ? 'bg-[#A87952]/20 border-[#A87952]/40'
    : 'bg-[#3B2924] dark:bg-[#A87952]/20 border-transparent';

  return (
    <div
      className={`flex items-center gap-3 min-w-0 ${
        collapsed ? 'justify-center' : ''
      }`}
    >
      <div
        className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 transition-colors ${markBg}`}
        aria-hidden="true"
      >
        {/* Minimalist pour-over V60 dripper mark */}
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className={onDark ? 'text-[#E7C29E]' : 'text-[#F5F0E8] dark:text-[#E7C29E]'}
        >
          <path
            d="M4.5 5.5H19.5L14.2 13.8H9.8L4.5 5.5Z"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
          <path
            d="M8.5 14H15.5"
            stroke="currentColor"
            strokeWidth="1.75"
            strokeLinecap="round"
          />
          <path
            d="M12 17.2C12 17.2 14 19.35 14 20.65C14 21.75 13.1 22.5 12 22.5C10.9 22.5 10 21.75 10 20.65C10 19.35 12 17.2 12 17.2Z"
            fill="currentColor"
          />
        </svg>
      </div>

      {!collapsed && (
        <div className="min-w-0 leading-tight">
          <div
            className={`text-[15px] font-bold tracking-[0.06em] whitespace-nowrap truncate ${titleColor}`}
          >
            {storeName}
          </div>
          <div
            className={`text-[10px] font-serif italic tracking-[0.02em] whitespace-nowrap truncate mt-0.5 ${sloganColor}`}
          >
            {slogan}
          </div>
        </div>
      )}
    </div>
  );
}
