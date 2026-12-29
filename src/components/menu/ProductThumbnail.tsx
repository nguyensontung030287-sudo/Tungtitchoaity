import { useState } from 'react';
import {
  Coffee,
  CupSoda,
  IceCreamBowl,
  Leaf,
  Sparkles,
  Utensils,
} from 'lucide-react';

interface ProductThumbnailProps {
  src?: string;
  name: string;
  categoryName: string;
  size?: 'sm' | 'md' | 'lg';
}

function getCategoryStyle(categoryName: string): {
  bg: string;
  text: string;
  Icon: typeof Coffee;
} {
  const upper = categoryName.toUpperCase();
  if (upper.includes('MATCHA')) {
    return {
      bg: 'bg-[#7B8B68]/15 dark:bg-[#7B8B68]/20',
      text: 'text-[#5A6B49] dark:text-[#9CB086]',
      Icon: Leaf,
    };
  }
  if (upper.includes('TRÀ SỮA')) {
    return {
      bg: 'bg-[#A87952]/18 dark:bg-[#A87952]/20',
      text: 'text-[#8C5E39] dark:text-[#D5A77F]',
      Icon: Coffee,
    };
  }
  if (upper.includes('TRÀ')) {
    return {
      bg: 'bg-[#C49368]/15 dark:bg-[#C49368]/18',
      text: 'text-[#8B5D35] dark:text-[#E0BA93]',
      Icon: Leaf,
    };
  }
  if (upper.includes('SODA') || upper.includes('NƯỚC ÉP') || upper.includes('NƯỚC NGỌT')) {
    return {
      bg: 'bg-[#5E7C83]/15 dark:bg-[#5E7C83]/22',
      text: 'text-[#435D63] dark:text-[#9CB8BF]',
      Icon: CupSoda,
    };
  }
  if (upper.includes('SỮA CHUA')) {
    return {
      bg: 'bg-[#EDE6DA] dark:bg-[#2D2420]',
      text: 'text-[#68554D] dark:text-[#D6C6B8]',
      Icon: IceCreamBowl,
    };
  }
  if (upper.includes('LÀM TÍ')) {
    return {
      bg: 'bg-[#A87952]/12 dark:bg-[#2D2420]',
      text: 'text-[#A87952] dark:text-[#C49368]',
      Icon: Utensils,
    };
  }
  if (upper.includes('COFFEE')) {
    return {
      bg: 'bg-[#3B2924]/10 dark:bg-[#3B2924]/70',
      text: 'text-[#3B2924] dark:text-[#E7C29E]',
      Icon: Coffee,
    };
  }
  return {
    bg: 'bg-[#EDE6DA] dark:bg-[#2D2420]',
    text: 'text-[#3B2924] dark:text-[#E7C29E]',
    Icon: Sparkles,
  };
}

const SIZE_CLASSES: Record<NonNullable<ProductThumbnailProps['size']>, string> = {
  sm: 'w-11 h-11 rounded-xl',
  md: 'w-full h-36 rounded-xl',
  lg: 'w-24 h-24 rounded-2xl',
};

export function ProductThumbnail({
  src,
  name,
  categoryName,
  size = 'md',
}: ProductThumbnailProps) {
  const [failed, setFailed] = useState(false);
  const style = getCategoryStyle(categoryName);
  const Icon = style.Icon;

  if (src && !failed) {
    return (
      <div
        className={`${SIZE_CLASSES[size]} overflow-hidden bg-[#EDE6DA] dark:bg-[#2D2420] shrink-0 border border-[#E4DBD0]/80 dark:border-[#362B26]`}
      >
        <img
          src={src}
          alt={name}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      className={`${SIZE_CLASSES[size]} ${style.bg} ${style.text} flex flex-col items-center justify-center gap-1.5 shrink-0 select-none border border-[#E4DBD0]/60 dark:border-[#362B26]`}
      aria-label={name}
    >
      <Icon className={size === 'sm' ? 'w-4 h-4' : 'w-6 h-6'} />
      {size === 'md' && (
        <span className="text-[11px] font-medium tracking-[0.04em] opacity-80 px-2 truncate max-w-full">
          {categoryName}
        </span>
      )}
    </div>
  );
}
