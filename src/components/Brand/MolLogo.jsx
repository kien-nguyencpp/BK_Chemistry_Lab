import { useId } from 'react';

/** Logo Mol: bình tam giác có dung dịch, một phân tử bay lên từ miệng bình. Dùng chung hình với public/favicon.svg */
export default function MolLogo({ size = 40, className = '' }) {
  const id = useId();
  return (
    <svg className={className} width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}bg`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#8839ef" />
          <stop offset="1" stopColor="#ea76cb" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="15" fill={`url(#${id}bg)`} />
      <path d="M20.6 38.6q5.6-2.8 11.4 0t11.4 0L47.6 46a4 4 0 0 1-3.5 6H19.9a4 4 0 0 1-3.5-6z" fill="#fff" fillOpacity=".9" />
      <path
        d="M24.5 13h11M26.5 13v12.6L16.4 46a4 4 0 0 0 3.5 6h24.2a4 4 0 0 0 3.5-6L37.5 25.6V13"
        fill="none"
        stroke="#fff"
        strokeWidth="3.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path d="M41.6 17.4l5.6-4.6M47.2 12.8l4.4 3.8" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeOpacity=".85" />
      <circle cx="41.6" cy="17.4" r="2.9" fill="#fff" />
      <circle cx="47.2" cy="12.8" r="2.2" fill="#fff" />
      <circle cx="51.6" cy="16.6" r="1.9" fill="#fff" />
      <circle cx="27.5" cy="46" r="2" fill="#a24cf0" />
      <circle cx="34.5" cy="43.2" r="1.4" fill="#c262dc" />
    </svg>
  );
}
