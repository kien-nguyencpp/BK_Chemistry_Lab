/** Nút "giữ để mở" dùng cho van buret, quả bóp pipet… */
export function HoldButton({ className = '', active, onDown, onUp, disabled, children }) {
  return (
    <button
      type="button"
      disabled={disabled}
      className={`${className} ${active ? 'active' : ''}`}
      onPointerDown={(e) => {
        e.currentTarget.setPointerCapture?.(e.pointerId);
        onDown();
      }}
      onPointerUp={onUp}
      onPointerCancel={onUp}
      onLostPointerCapture={onUp}
      onContextMenu={(e) => e.preventDefault()}
    >
      {children}
    </button>
  );
}
