import { Cheeks, Hat, INK, Limb, Look, Move, Neck, WOOD } from '../parts'
import type { ArtProps, Fit } from '../parts'

const FIT: Fit = { top: [86, 43], eyes: [70, 88, 58], ears: [90, 90, 62], s: 0.64, tilt: 6 }

const Pencil = () => (
  <g transform="translate(48 70) rotate(-62)">
    <rect x="-30" y="-5.5" width="46" height="11" fill="#F6C445" />
    <rect x="-30" y="-1.9" width="46" height="3.8" fill="#E3A92E" />
    <path d="M 16 -5.5 L 33 0 L 16 5.5 Z" fill="#F3D9B4" />
    <path d="M 26 -2.3 L 33 0 L 26 2.3 Z" fill={INK} />
    <rect x="-36" y="-5.5" width="7" height="11" fill="#B9BFC7" />
    <rect x="-44" y="-5.5" width="10" height="11" rx="4" fill="#EE8F8F" />
  </g>
)

/** Gus: a neck with opinions. */
export function Goose({ coat, mood, petted, portrait, hat, neck }: ArtProps) {
  const ink = coat.ink ?? INK
  const honking = mood === 'wasted' && !petted && !portrait
  const cheering = mood === 'celebrate' && !portrait
  const floating = mood === 'break' && !portrait
  const patrol = mood === 'focus' && !portrait
  const shut = petted || cheering

  const foot = (x: number, delay: number) => {
    const drawn = (
      <g>
        <Limb d={`M ${x} 172 V 190`} color={coat.limb} w={5.5} />
        <path d={`M ${x + 4} 188 L ${x - 17} 195 H ${x + 6} Z`} fill={coat.limb} stroke={coat.limb} strokeWidth="4" strokeLinejoin="round" />
      </g>
    )
    if (patrol) return <Move key={x} by="bob" d={0.9} a={9} delay={delay}>{drawn}</Move>
    if ((mood === 'paused' || mood === 'wasted') && delay === 0)
      return <Move key={x} by="tap" at={[x + 4, 192]} d={mood === 'wasted' ? 0.6 : 1.3} a={14}>{drawn}</Move>
    return <g key={x}>{drawn}</g>
  }

  const beak = (
    <g strokeWidth="3.5" strokeLinejoin="round">
      {honking || cheering || petted ? (
        <g>
          <path d="M 68 53 C 57 50 46 46 38 44 C 41 56 53 64 67 62 Z" fill={coat.accent} stroke={coat.accent} />
          <path d="M 67 65 C 57 66 49 72 44 79 C 54 82 63 78 69 71 Z" fill={coat.accent} stroke={coat.accent} />
          <path d="M 66 60 L 52 63 L 66 68 Z" fill="#C9586B" stroke="#C9586B" />
        </g>
      ) : (
        <g>
          <path d="M 68 52 C 55 51 45 57 40 65 C 47 73 60 73 69 71 Z" fill={coat.accent} stroke={coat.accent} />
          <path d="M 45 65.5 Q 56 66 66 63.5" fill="none" stroke={INK} strokeWidth="2.2" strokeLinecap="round" opacity="0.45" />
        </g>
      )}
    </g>
  )

  const head = (
    <g transform="translate(-17 -13) scale(1.2)">
    <Look depth={1.6}>
      <path d="M 86 42 C 100 42 107 52 106 63 C 105 76 96 82 84 82 C 72 82 64 74 64 62 C 64 50 72 42 86 42 Z" fill={coat.main} />
      <Look depth={1}>
        {patrol && <Pencil />}
        {beak}
        <Cheeks x={[88]} y={71} color={coat.accent} o={0.4} r={6.5} />
        {floating && !petted ? (
          <g>
            <path d="M 66 51 H 90 V 57 A 9 9 0 0 1 81 65 H 76 A 10 10 0 0 1 66 55 Z" fill="#3E3A45" />
            <Limb d="M 88 53 L 104 56" color="#3E3A45" w={4} />
            <path d="M 71 55 l 6 -1" stroke="#FFFFFF" strokeWidth="2.8" strokeLinecap="round" opacity="0.7" />
          </g>
        ) : shut ? (
          <Limb d="M 73 61 q 6 -8 12 0" color={ink} w={3.4} />
        ) : (
          <Look depth={1.4}>
            <Move by="blink" at={[79, 59]} d={6.2}>
              <ellipse cx="79" cy="59" rx="4.8" ry="5.6" fill={ink} />
              <circle cx="77.5" cy="57" r="1.7" fill={coat.ink ? coat.main : '#FFFFFF'} />
            </Move>
          </Look>
        )}
        {!shut && !floating && (
          <Limb d={honking ? 'M 68 47 L 88 54' : 'M 69 49 L 87 51'} color={ink} w={3.6} />
        )}
        {hat === 'glasses' && !floating && (
          <g fill="#FFFFFF" fillOpacity="0.2" stroke="#5B4636" strokeWidth="3">
            <circle cx="79" cy="59" r="10" />
            <path d="M 89 58 L 104 61" />
          </g>
        )}
      </Look>
      {hat === 'headphones' ? (
        <g>
          <Limb d="M 95 60 L 88 42" color="#4A4148" w={5} />
          <circle cx="96" cy="62" r="9" fill="#E8765A" />
        </g>
      ) : (
        hat !== 'glasses' && <Hat id={hat} fit={FIT} />
      )}
    </Look>
    </g>
  )

  const wing = (
    <Move by="sway" at={[106, 146]} d={cheering ? 0.3 : honking ? 0.5 : 3.2} a={cheering ? 20 : honking ? 9 : 2}>
      {cheering || honking ? (
        <path d="M 102 154 C 104 126 128 96 164 84 C 162 94 164 98 172 100 C 166 106 166 112 172 116 C 164 120 160 126 162 132 C 152 150 122 170 102 154 Z" fill={coat.shade} />
      ) : (
        <path d="M 104 144 C 124 134 150 138 168 148 C 158 154 156 158 158 162 C 146 160 142 166 142 170 C 122 174 104 162 104 144 Z" fill={coat.shade} />
      )}
    </Move>
  )

  const body = (
    <path
      d="M 72 152 C 72 128 98 122 126 130 C 154 138 174 128 184 116 C 192 144 174 184 126 184 C 92 184 72 174 72 152 Z"
      fill={coat.main}
    />
  )

  const upper = (
    <Move
      by={honking ? 'lunge' : patrol ? 'slide' : 'sway'}
      at={[96, 148]}
      d={honking ? 1.6 : patrol ? 0.9 : 3.8}
      a={honking ? -17 : patrol ? 3 : cheering ? 5 : 2}
    >
      <Limb d="M 98 146 C 84 128 94 100 88 72" color={coat.main} w={31} />
      <g transform="rotate(-9 90 116)">
        <Neck id={neck} x={90} y={114} w={17} />
      </g>
      {cheering && neck === 'none' && (
        <g>
          <path d="M 77 112 L 92 140 L 102 110" fill="none" stroke="#4A8FB4" strokeWidth="5" strokeLinejoin="round" />
          <circle cx="92" cy="145" r="9" fill="#F2B93B" />
          <circle cx="92" cy="145" r="4.5" fill="#FFE59A" />
        </g>
      )}
      {head}
      {honking && (
        <g>
          {[['M 20 50 L 6 44'], ['M 20 61 L 3 62'], ['M 22 73 L 8 80']].map(([d], i) => (
            <Move key={d} by="slide" d={0.4} a={2} delay={i * -0.1}>
              <Limb d={d} color={coat.accent} w={5} />
            </Move>
          ))}
        </g>
      )}
    </Move>
  )

  if (portrait) return <g>{body}{upper}</g>

  if (floating) {
    return (
      <Move by="bob" d={3.6} a={4}>
        <g transform="translate(0 -6)">
          <ellipse cx="124" cy="166" rx="68" ry="17" fill="#D9694F" />
          {body}
          {wing}
          {upper}
          <path d="M 56 166 A 68 17 0 0 0 192 166 L 192 172 A 68 20 0 0 1 56 172 Z" fill="#E8765A" stroke="#E8765A" strokeWidth="6" strokeLinejoin="round" />
          <path d="M 76 177 l -3 12 M 124 184 v 13 M 172 177 l 3 12" stroke="#FFF6E4" strokeWidth="11" />
        </g>
        <Move by="slide" d={3} a={5}>
          <path d="M 22 194 q 11 -9 22 0 t 22 0 t 22 0 t 22 0 t 22 0 t 22 0 t 22 0 t 22 0" fill="none" stroke="#7FC0D4" strokeWidth="6" strokeLinecap="round" />
        </Move>
      </Move>
    )
  }

  return (
    <g>
      {[108, 134].map((x, i) => foot(x, i * -0.45))}
      <Move by="breathe" a={1.8} d={3}>
        {body}
        {wing}
        {upper}
      </Move>
      {mood === 'paused' && (
        <Move by="sway" at={[158, 160]} d={2.6} a={4}>
          <Limb d="M 156 166 L 172 100" color={WOOD} w={5} />
          <g transform="translate(176 84) rotate(12)">
            <path
              d="M -9 -21 H 9 L 21 -9 V 9 L 9 21 H -9 L -21 9 V -9 Z"
              fill="#D9694F"
              stroke="#FFFAEF"
              strokeWidth="3"
              strokeLinejoin="round"
            />
            <text y="4.8" textAnchor="middle" fontSize="13" fontWeight="700" fill="#FFFAEF">
              halt
            </text>
          </g>
          <circle cx="158" cy="158" r="8" fill={coat.shade} />
        </Move>
      )}
      {patrol && (
        <g opacity="0.5">
          {[60, 130, 190].map((x, i) => (
            <Move key={x} by="pass" d={1.8} a={46} delay={i * -0.6}>
              <Limb d={`M ${x - 30} 201 h 14`} color={coat.shade} w={4} />
            </Move>
          ))}
        </g>
      )}
    </g>
  )
}
