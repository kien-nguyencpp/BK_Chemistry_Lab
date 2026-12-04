/** Biểu tượng riêng của từng bài (xem data/looks.jsx) */
export default function LookIcon({ look, size = 24 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
      {look.icon}
    </svg>
  );
}
