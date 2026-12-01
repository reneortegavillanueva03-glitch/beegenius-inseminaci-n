export default function BeeMark({ className = "" }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <ellipse cx="9" cy="6.6" rx="4.7" ry="2.9" transform="rotate(-25 9 6.6)" fill="#ffffff" opacity="0.72" />
      <ellipse cx="15.4" cy="7.2" rx="4.2" ry="2.5" transform="rotate(22 15.4 7.2)" fill="#ffffff" opacity="0.5" />
      <ellipse cx="12" cy="14" rx="6.2" ry="4.6" transform="rotate(-18 12 14)" fill="#D99A16" />
      <path d="M7.8 11.6l8.4 2.9" stroke="#263238" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M9.8 16.6l8-2.8" stroke="#263238" strokeWidth="1.7" strokeLinecap="round" opacity="0.85" />
      <circle cx="6.5" cy="10.7" r="2.4" fill="#263238" />
      <path d="M5 9L3.1 7M7 8.5l.2-2.6" stroke="#263238" strokeWidth="1.1" strokeLinecap="round" />
    </svg>
  );
}