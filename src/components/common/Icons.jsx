import React from 'react';

export function StructuraLogo({ size = 34 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      style={{ flexShrink: 0 }}
      aria-label="STRUCTURA Logo"
    >
      <rect width="40" height="40" rx="10" fill="#15966B" fillOpacity="0.16" />
      <rect x="0.75" y="0.75" width="38.5" height="38.5" rx="9.25" stroke="#15966B" strokeWidth="1.5" />
      <path d="M9 28V16.5L20 9.5L31 16.5V28H24.5V20.5H15.5V28H9Z" fill="#15966B" />
      <path d="M9 16.5L20 9.5L31 16.5" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M13 31H27" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
