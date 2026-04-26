import React from 'react';

/**
 * fitgoldAI — Identidade visual premium
 *
 * Conceito: "F" estilizado em formato de barra futurista com nó central de IA
 * (pulso/chip), traços assimétricos sugerindo movimento e progresso. Gradiente
 * verde neon → dourado. Sem dependência de fontes externas — SVG puro.
 *
 * Variantes:
 *  - <LogoIcon size={N} /> — só o ícone (app, mobile, favicon)
 *  - <LogoFull className="..." iconSize={N} /> — ícone + wordmark
 *  - <LogoMark /> — versão monocromática para favicon raster
 */

const GRADIENT_ID = 'fitgold-grad';
const GRADIENT_GOLD_ID = 'fitgold-grad-gold';
const GLOW_ID = 'fitgold-glow';

const Defs = () => (
  <defs>
    <linearGradient id={GRADIENT_ID} x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#22D070" />
      <stop offset="55%" stopColor="#34D082" />
      <stop offset="100%" stopColor="#F7C24A" />
    </linearGradient>
    <linearGradient id={GRADIENT_GOLD_ID} x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stopColor="#F7C24A" />
      <stop offset="100%" stopColor="#E0A82E" />
    </linearGradient>
    <filter id={GLOW_ID} x="-50%" y="-50%" width="200%" height="200%">
      <feGaussianBlur stdDeviation="1.4" result="b" />
      <feMerge>
        <feMergeNode in="b" />
        <feMergeNode in="SourceGraphic" />
      </feMerge>
    </filter>
  </defs>
);

/**
 * Ícone vetorial: "F" cinético + nó central representando IA/dado.
 * Viewbox 64x64. Pode ser usado em qualquer tamanho.
 */
export function LogoIcon({ size = 40, className = '', ...rest }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      role="img"
      aria-label="fitgoldAI"
      {...rest}
    >
      <Defs />
      {/* fundo arredondado escuro pra dar contraste em qualquer cor */}
      <rect x="2" y="2" width="60" height="60" rx="14" fill="#0E141B" />
      <rect
        x="2"
        y="2"
        width="60"
        height="60"
        rx="14"
        fill="none"
        stroke={`url(#${GRADIENT_ID})`}
        strokeWidth="1"
        opacity="0.55"
      />

      {/* "F" estilizado — barra vertical + 2 traços */}
      <g filter={`url(#${GLOW_ID})`}>
        {/* haste vertical com inclinação dinâmica */}
        <path
          d="M19 14 L19 50 L25 50 L25 14 Z"
          fill={`url(#${GRADIENT_ID})`}
        />
        {/* traço superior — mais longo (peito de um halter assimétrico) */}
        <path
          d="M19 14 L46 14 L48 20 L19 20 Z"
          fill={`url(#${GRADIENT_ID})`}
        />
        {/* traço médio do F — encurtado e angulado pra dar movimento */}
        <path
          d="M19 28 L36 28 L37.5 33 L19 33 Z"
          fill={`url(#${GRADIENT_ID})`}
        />
      </g>

      {/* nó de IA / chip central — círculo dourado com pulso */}
      <circle
        cx="44"
        cy="44"
        r="6"
        fill={`url(#${GRADIENT_GOLD_ID})`}
        filter={`url(#${GLOW_ID})`}
      />
      <circle cx="44" cy="44" r="2.2" fill="#0E141B" />
      {/* trilhas circuit que ligam o nó ao F */}
      <path
        d="M37 44 L33 44 L33 38"
        stroke={`url(#${GRADIENT_GOLD_ID})`}
        strokeWidth="1.6"
        strokeLinecap="round"
        fill="none"
        opacity="0.85"
      />
      <path
        d="M44 37 L44 33 L52 33"
        stroke={`url(#${GRADIENT_GOLD_ID})`}
        strokeWidth="1.6"
        strokeLinecap="round"
        fill="none"
        opacity="0.7"
      />
    </svg>
  );
}

/**
 * Logo completa: ícone + wordmark "fitgold" verde com "AI" dourado em cápsula.
 */
export function LogoFull({ iconSize = 36, className = '', textClassName = '' }) {
  return (
    <div className={`flex items-center gap-2.5 ${className}`} data-testid="logo-full">
      <LogoIcon size={iconSize} />
      <div className={`flex items-baseline gap-1 ${textClassName}`}>
        <span
          className="font-black tracking-tight text-transparent bg-clip-text"
          style={{
            backgroundImage: 'linear-gradient(135deg, #22D070 0%, #34D082 60%, #ffffff 100%)',
            fontSize: iconSize >= 36 ? '1.35rem' : '1.05rem',
            letterSpacing: '-0.02em',
            fontFamily:
              "Poppins, Inter, ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif"
          }}
        >
          fitgold
        </span>
        <span
          className="font-black"
          style={{
            backgroundImage: 'linear-gradient(135deg, #F7C24A 0%, #E0A82E 100%)',
            backgroundClip: 'text',
            WebkitBackgroundClip: 'text',
            color: 'transparent',
            fontSize: iconSize >= 36 ? '1.05rem' : '0.85rem',
            letterSpacing: '0.04em',
            fontFamily:
              "Poppins, Inter, ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif"
          }}
        >
          AI
        </span>
      </div>
    </div>
  );
}

export default LogoFull;
