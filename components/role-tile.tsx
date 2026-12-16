'use client';

interface RoleTileProps {
  image: string;
  title: string;
  description: string;
  selected?: boolean;
  badge?: string;
  onClick?: () => void;
  children?: React.ReactNode; // extra controls under the text, such as a quantity stepper
}

// A compact role card for choosing roles. It's a button when onClick is set,
// so it can't contain other buttons in that case.
const RoleTile: React.FC<RoleTileProps> = ({
  image,
  title,
  description,
  selected = false,
  badge,
  onClick,
  children
}) => {
  const className = `relative w-full flex flex-col items-center text-center px-3 pt-5 pb-4 bg-white rounded-xl border-2 transition-all duration-200 ${
    selected ? 'border-black' : 'border-gray-200'
  } ${onClick ? `cursor-pointer active:scale-[0.98] ${selected ? '' : 'hover:border-gray-400'}` : ''}`;

  const content = (
    <>
      {badge && (
        <span className="absolute top-3 left-3 text-[10px] font-bold tracking-widest uppercase text-gray-400">
          {badge}
        </span>
      )}

      {selected && (
        <span className="absolute top-3 right-3 w-6 h-6 rounded-full bg-black text-white flex items-center justify-center">
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth={3} viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
        </span>
      )}

      <img src={image} alt={title} className="w-24 h-24 object-contain" />
      <h3 className="mt-3 text-sm font-bold tracking-widest uppercase text-black">{title}</h3>
      <p className="mt-1 text-xs text-gray-500 italic leading-snug">{description}</p>
      {children}
    </>
  );

  return onClick ? (
    <button type="button" aria-pressed={selected} onClick={onClick} className={className}>
      {content}
    </button>
  ) : (
    <div className={className}>{content}</div>
  );
};

export default RoleTile;
