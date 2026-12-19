interface BgbEmblemProps {
  className?: string;
}

export function BgbEmblem({ className = 'w-8 h-8' }: BgbEmblemProps) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M20 3L5 8.5V19.5C5 28.4 11.4 35.1 20 37.5C28.6 35.1 35 28.4 35 19.5V8.5L20 3Z"
        fill="#064E3B"
        stroke="#F59E0B"
        strokeWidth="2"
      />
      <path
        d="M20 7.5L9.5 11.4V19.4C9.5 25.8 14 30.8 20 32.8C26 30.8 30.5 25.8 30.5 19.4V11.4L20 7.5Z"
        stroke="#F59E0B"
        strokeOpacity="0.45"
        strokeWidth="1"
      />
      <path
        d="M14.5 25.5L25.5 14.5M25.5 25.5L14.5 14.5"
        stroke="#F59E0B"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <circle cx="20" cy="20" r="3.5" fill="#DC2626" stroke="#F59E0B" strokeWidth="1.2" />
    </svg>
  );
}
