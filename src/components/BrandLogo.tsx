interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const DOCRXFIND_LOGO_SRC = '/assets/aistudio/image_5c3e0b21_1a76fbcd.jpg';

export function BrandLogo({ size = 'md', className = '' }: BrandLogoProps) {
  const dims =
    size === 'lg'
      ? 'w-28 h-28 sm:w-32 sm:h-32'
      : size === 'sm'
      ? 'w-11 h-11'
      : 'w-14 h-14';

  return (
    <div
      className={`relative ${dims} rounded-full shrink-0 overflow-hidden bg-white shadow-[0_10px_26px_-6px_rgba(0,77,64,0.45)] ring-2 ring-white/80 flex items-center justify-center ${className}`}
    >
      <img
        src={DOCRXFIND_LOGO_SRC}
        alt="DocRxFind Logo"
        className="w-full h-full object-cover"
      />
    </div>
  );
}
