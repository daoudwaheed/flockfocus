import type { CompanionSpecies } from '../types/pomodoro'

interface MascotAvatarProps {
  species: CompanionSpecies
  woolFill?: string
  woolShade?: string
  skinFill?: string
  size?: number
  className?: string
}

const MINI_CLOUD_PATH =
  'M 22 6 C 26 6 29 8 31 10 C 35 9 39 11 39 15 C 42 17 43 22 40 26 C 41 30 38 35 33 36 C 30 39 25 39 22 38 C 19 39 14 39 11 36 C 6 35 3 30 4 26 C 1 22 2 17 5 15 C 5 11 9 9 13 10 C 15 8 18 6 22 6 Z'

export function MascotAvatar({
  species,
  woolFill = '#FFFDF9',
  woolShade = '#E7DCC8',
  skinFill = '#2E2A30',
  size = 40,
  className = '',
}: MascotAvatarProps) {
  if (species === 'sheep' || species === 'lamb') {
    const scale = species === 'lamb' ? 0.92 : 1
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 44 44"
        className={className}
        aria-hidden="true"
      >
        <g transform={`translate(22 22) scale(${scale}) translate(-22 -22)`}>
          {/* Smooth sculpted cloud silhouette */}
          <path d={MINI_CLOUD_PATH} fill={woolFill} />
          <path
            d="M 10 34 C 15 39 29 39 34 34 C 29 36.5 15 36.5 10 34 Z"
            fill={woolShade}
            opacity="0.8"
          />

          {/* Leaf-drop ears */}
          <path
            d="M 13 19 C 8 18 5 21 6 24 C 7 26 11 25 13 22 Z"
            fill={skinFill}
          />
          <path
            d="M 31 19 C 36 18 39 21 38 24 C 37 26 33 25 31 22 Z"
            fill={skinFill}
          />

          {/* Smooth rounded-squircle dark charcoal head */}
          <path
            d="M 22 15 C 29 15 32 18.5 32 24 C 32 29.5 28.5 33 22 33 C 15.5 33 12 29.5 12 24 C 12 18.5 15 15 22 15 Z"
            fill={skinFill}
          />

          {/* Sculpted swoopy wool tuft */}
          <path
            d="M 15 17 C 14.5 14 18 12.5 20.5 13.5 C 22 11.5 25.5 11.8 26.5 14 C 29 13.5 30.5 15.8 29 17.5 C 27 18.2 25 17 23.5 17.4 C 21.5 18.5 19 17.5 17.5 17.5 Z"
            fill={woolFill}
          />

          {/* Minimalist capsule eyes & warm smile */}
          <ellipse cx="18" cy="23.5" rx="1.9" ry="2.4" fill="#FFFDF8" />
          <circle cx="18" cy="23.5" r="1.15" fill="#1D1B1F" />
          <circle cx="17.6" cy="22.8" r="0.45" fill="#FFFFFF" />

          <ellipse cx="26" cy="23.5" rx="1.9" ry="2.4" fill="#FFFDF8" />
          <circle cx="26" cy="23.5" r="1.15" fill="#1D1B1F" />
          <circle cx="25.6" cy="22.8" r="0.45" fill="#FFFFFF" />

          <ellipse cx="15.5" cy="26.5" rx="1.7" ry="1" fill="#F4978E" opacity="0.6" />
          <ellipse cx="28.5" cy="26.5" rx="1.7" ry="1" fill="#F4978E" opacity="0.6" />
          <path
            d="M 20 27.8 Q 22 29.6 24 27.8"
            stroke="#FFFDF8"
            strokeWidth="1.2"
            strokeLinecap="round"
            fill="none"
          />
        </g>
      </svg>
    )
  }

  if (species === 'sheepdog') {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 44 44"
        className={className}
        aria-hidden="true"
      >
        {/* Folded ears */}
        <path
          d="M 11 13 C 6 11 4 17 7 21 C 9 21.5 11.5 18 12.5 15 Z"
          fill="#242126"
        />
        <path
          d="M 33 13 C 38 11 40 17 37 21 C 35 21.5 32.5 18 31.5 15 Z"
          fill="#242126"
        />
        {/* Smooth Border Collie head */}
        <path
          d="M 22 9 C 31 9 35 14 35 22 C 35 30 30 35 22 35 C 14 35 9 30 9 22 C 9 14 13 9 22 9 Z"
          fill="#353138"
        />
        {/* Symmetrical warm-ivory blaze & muzzle */}
        <path
          d="M 22 9.5 C 20.5 14 20 18.5 18 22 C 14 23 13 29.5 17.5 32.5 C 20 34 24 34 26.5 32.5 C 31 29.5 30 23 26 22 C 24 18.5 23.5 14 22 9.5 Z"
          fill="#FFFDF8"
        />
        {/* Minimalist glossy capsule eyes */}
        <ellipse cx="16.5" cy="21" rx="1.7" ry="2.2" fill="#242126" />
        <circle cx="16" cy="20.2" r="0.6" fill="#FFFFFF" />
        <ellipse cx="27.5" cy="21" rx="1.7" ry="2.2" fill="#242126" />
        <circle cx="27" cy="20.2" r="0.6" fill="#FFFFFF" />
        {/* Nose & blush */}
        <ellipse cx="22" cy="25.5" rx="2.6" ry="1.7" fill="#242126" />
        <ellipse cx="14.5" cy="26.5" rx="1.8" ry="1" fill="#F4978E" opacity="0.6" />
        <ellipse cx="29.5" cy="26.5" rx="1.8" ry="1" fill="#F4978E" opacity="0.6" />
        {/* Minimal tongue */}
        <path d="M 20.5 29 L 23.5 29 L 23.3 31.8 C 23.3 32.8 20.7 32.8 20.7 31.8 Z" fill="#F4978E" />
      </svg>
    )
  }

  // Barn Owl ('barnowl')
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 44 44"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M 22 7 C 32.5 7 37 15 36.5 25 C 36 33.5 30 37 22 37 C 14 37 8 33.5 7.5 25 C 7 15 11.5 7 22 7 Z"
        fill="#CFA072"
      />
      <ellipse cx="22" cy="30" rx="9" ry="6.5" fill="#FFF9EE" />
      <path
        d="M 22 12 C 17.5 8 10 11 11.5 18.5 C 12.5 23.5 18.5 26 22 27 C 25.5 26 31.5 23.5 32.5 18.5 C 34 11 26.5 8 22 12 Z"
        fill="#FFFDF8"
      />
      <ellipse cx="16.5" cy="17.5" rx="1.7" ry="2.2" fill="#242126" />
      <circle cx="16" cy="16.8" r="0.6" fill="#FFFFFF" />
      <ellipse cx="27.5" cy="17.5" rx="1.7" ry="2.2" fill="#242126" />
      <circle cx="27" cy="16.8" r="0.6" fill="#FFFFFF" />
      <ellipse cx="14.5" cy="21" rx="1.6" ry="1" fill="#F4978E" opacity="0.55" />
      <ellipse cx="29.5" cy="21" rx="1.6" ry="1" fill="#F4978E" opacity="0.55" />
      <path d="M 20.5 19.5 L 23.5 19.5 Q 22.7 22.5 22 22.8 Q 21.3 22.5 20.5 19.5 Z" fill="#F59E0B" />
    </svg>
  )
}
