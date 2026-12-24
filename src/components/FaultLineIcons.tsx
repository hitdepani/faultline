import React from 'react';
import { DomainId } from '../types/faultline';

/**
 * Bespoke geometric brand emblem for FaultLine:
 * Clean charcoal squircle with shifted tectonic strata & a sharp teal fault-pulse.
 */
export const FaultLineLogoMark: React.FC<{ className?: string }> = ({
  className = 'w-9 h-9',
}) => (
  <svg
    viewBox="0 0 36 36"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <rect width="36" height="36" rx="10" fill="#18181B" />
    <path
      d="M7 13H15.5L18 10L20.5 13H29"
      stroke="#52525B"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M7 23H13.5L16.5 26L20 23H29"
      stroke="#52525B"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M6.5 18.5H12.5L15.5 12L19.5 24.5L22.5 16.5L24.5 18.5H29.5"
      stroke="#2DD4BF"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <circle cx="19.5" cy="24.5" r="2.2" fill="#F59E0B" />
  </svg>
);

/**
 * Bespoke editorial SVG symbols for each of the 4 STEM domains.
 */
export const DomainSymbol: React.FC<{ domainId: DomainId; className?: string }> = ({
  domainId,
  className = 'w-10 h-10',
}) => {
  switch (domainId) {
    case 'calculus':
      return (
        <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
          <rect width="40" height="40" rx="11" fill="#F0FDFA" stroke="#99F6E4" />
          <path d="M9 29H31M20 10V29" stroke="#CBD5E1" strokeWidth="1.2" strokeDasharray="2 2" />
          <path
            d="M10 14L20 26L30 14"
            stroke="#0F766E"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="20" cy="26" r="3" fill="#FFFFFF" stroke="#D97706" strokeWidth="2" />
        </svg>
      );

    case 'cs':
      return (
        <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
          <rect width="40" height="40" rx="11" fill="#F5F5F4" stroke="#E7E5E4" />
          <path
            d="M20 13V19M20 19L13 26M20 19L27 26"
            stroke="#57534E"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
          <rect x="15" y="8.5" width="10" height="5.5" rx="2.5" fill="#18181B" />
          <circle cx="13" cy="27" r="3.5" fill="#0F766E" />
          <circle cx="27" cy="27" r="3.5" fill="#FFFFFF" stroke="#18181B" strokeWidth="1.8" />
        </svg>
      );

    case 'physics':
      return (
        <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
          <rect width="40" height="40" rx="11" fill="#FFFBEB" stroke="#FDE68A" />
          <path d="M8 28H32" stroke="#A8A29E" strokeWidth="1.8" strokeLinecap="round" />
          <rect x="10" y="19" width="11" height="8" rx="2.5" fill="#18181B" />
          <path
            d="M23 23H31M31 23L27.5 19.5M31 23L27.5 26.5"
            stroke="#D97706"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="15.5" cy="13.5" r="2.2" fill="#0F766E" />
        </svg>
      );

    case 'probability':
      return (
        <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
          <rect width="40" height="40" rx="11" fill="#FFF1F2" stroke="#FECDD3" />
          <path d="M8 29H32" stroke="#D6D3D1" strokeWidth="1.4" strokeLinecap="round" />
          <path
            d="M9 29C13 29 14.5 14 18.5 14C22.5 14 23.5 29 28 29"
            stroke="#E11D48"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M15 29C19 29 21 18 24.5 18C28 18 29 29 32 29"
            stroke="#0F766E"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      );
  }
};

/**
 * Editorial SVG emblems for the 3-step "How FaultLine Works" cards.
 */
export const WorkflowSymbol: React.FC<{ step: '01' | '02' | '03'; className?: string }> = ({
  step,
  className = 'w-10 h-10',
}) => {
  if (step === '01') {
    return (
      <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
        <rect width="40" height="40" rx="11" fill="#F0FDFA" stroke="#99F6E4" />
        <path
          d="M11 15L14 18L19.5 12"
          stroke="#059669"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path d="M23 15H30" stroke="#94A3B8" strokeWidth="2" strokeLinecap="round" />
        <path
          d="M12 24.5L17.5 30M17.5 24.5L12 30"
          stroke="#D97706"
          strokeWidth="2.1"
          strokeLinecap="round"
        />
        <path d="M23 27.2H30" stroke="#18181B" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }

  if (step === '02') {
    return (
      <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
        <rect width="40" height="40" rx="11" fill="#FFF1F2" stroke="#FECDD3" />
        <path
          d="M27 27L20 14L13 27"
          stroke="#E11D48"
          strokeWidth="1.9"
          strokeDasharray="3 2"
          strokeLinecap="round"
        />
        <circle cx="20" cy="13" r="4" fill="#E11D48" />
        <circle cx="13" cy="27" r="3.5" fill="#FFFBEB" stroke="#D97706" strokeWidth="1.8" />
        <circle cx="27" cy="27" r="3.5" fill="#FFFBEB" stroke="#D97706" strokeWidth="1.8" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 40 40" fill="none" className={className} aria-hidden="true">
      <rect width="40" height="40" rx="11" fill="#ECFDF5" stroke="#A7F3D0" />
      <path
        d="M9 26C13 26 15 14 20 14C25 14 27 26 31 26"
        stroke="#0F766E"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <circle cx="20" cy="14" r="3" fill="#059669" />
      <path d="M12 14H28" stroke="#059669" strokeWidth="1.4" strokeDasharray="2.5 2.5" />
    </svg>
  );
};

/**
 * Interactive mini visual graph inside the Hero Passing-Grade Paradox card.
 */
export const HeroCornerDiagram: React.FC<{ mode: 'traditional' | 'faultline' }> = ({ mode }) => (
  <div className="rounded-xl border border-stone-200/90 bg-[#FAFAF9] px-3 py-2.5">
    <svg viewBox="0 0 360 96" className="w-full h-20" role="img" aria-label="Graph of f(x) = |x - 2|">
      <line x1="16" y1="78" x2="344" y2="78" stroke="#E7E5E4" strokeWidth="1" />
      <line x1="180" y1="10" x2="180" y2="82" stroke="#D6D3D1" strokeWidth="1" strokeDasharray="3 3" />
      <path
        d="M52 18 L180 74 L308 18"
        fill="none"
        stroke={mode === 'traditional' ? '#78716C' : '#0F766E'}
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {mode === 'faultline' ? (
        <>
          <line
            x1="108"
            y1="42"
            x2="180"
            y2="74"
            stroke="#E11D48"
            strokeWidth="2.4"
            strokeDasharray="5 3"
          />
          <line
            x1="180"
            y1="74"
            x2="252"
            y2="42"
            stroke="#D97706"
            strokeWidth="2.4"
            strokeDasharray="5 3"
          />
          <rect x="30" y="42" width="84" height="20" rx="6" fill="#FFF1F2" stroke="#FECDD3" />
          <text x="72" y="55" textAnchor="middle" fill="#9F1239" fontSize="10" fontFamily="JetBrains Mono, monospace" fontWeight="600">
            slope = −1
          </text>
          <rect x="246" y="42" width="84" height="20" rx="6" fill="#FFFBEB" stroke="#FDE68A" />
          <text x="288" y="55" textAnchor="middle" fill="#92400E" fontSize="10" fontFamily="JetBrains Mono, monospace" fontWeight="600">
            slope = +1
          </text>
          <circle cx="180" cy="74" r="5" fill="#18181B" stroke="#FFFFFF" strokeWidth="2" />
          <text x="180" y="92" textAnchor="middle" fill="#57534E" fontSize="9.5" fontFamily="JetBrains Mono, monospace">
            x = 2 (continuous corner, no hole!)
          </text>
        </>
      ) : (
        <>
          <circle cx="180" cy="74" r="4.5" fill="#78716C" />
          <rect x="116" y="16" width="128" height="22" rx="11" fill="#ECFDF5" stroke="#A7F3D0" />
          <text x="180" y="30" textAnchor="middle" fill="#065F46" fontSize="10" fontFamily="Inter, sans-serif" fontWeight="600">
            ✓ Final Choice Matched
          </text>
          <text x="180" y="92" textAnchor="middle" fill="#78716C" fontSize="9.5" fontFamily="JetBrains Mono, monospace">
            x = 2 · Reasoning never inspected
          </text>
        </>
      )}
    </svg>
  </div>
);
