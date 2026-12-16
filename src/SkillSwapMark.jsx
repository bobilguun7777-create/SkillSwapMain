export default function SkillSwapMark({ className = "" }) {
  return (
    <svg
      className={className}
      viewBox="0 0 48 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M15 4 5 18h10L11 33l15-19h-9l5-10h-7Z" fill="currentColor" />
      <path d="M31 4 21 18h10L27 33l15-19h-9l5-10h-7Z" fill="currentColor" />
      <path d="M24 36c-3-3-7-4-12-3v9c5-1 9 0 12 3 3-3 7-4 12-3v-9c-5-1-9 0-12 3Z" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M24 36v9" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}
