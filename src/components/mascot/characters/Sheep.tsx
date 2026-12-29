import { Cheeks, Eyes, Hat, INK, Limb, Look, Mirror, Mouth, Move, Mug, Neck, Steam, WOOD } from '../parts'
import type { ArtProps, EyeKind, Fit, MouthKind } from '../parts'
import { cloud, frizz } from '../shapes'
import type { MascotMood } from '../../../types/pomodoro'

const FACES: Record<MascotMood, [EyeKind, MouthKind]> = {
  idle: ['open', 'smile'],
  focus: ['down', 'tiny'],
  break: ['happy', 'smile'],
  paused: ['open', 'flat'],
  wasted: ['wide', 'worry'],
  celebrate: ['happy', 'open'],
}

const FIT: Fit = { top: [110, 63], eyes: [97, 123, 100], ears: [68, 152, 96], s: 0.95 }

/** Mallow: a marshmallow with a hobby. */
export function Sheep({ coat, mood, petted, portrait, hat, neck }: ArtProps) {
  const ink = coat.ink ?? INK
  const [eyes, mouth] = petted ? (['happy', 'open'] as const) : FACES[mood]
  const upset = mood === 'wasted' && !portrait
  const puff = upset ? frizz : cloud

  const ear = (
    <Move by="flick" at={[84, 92]} d={5.2} a={-14} delay={-1}>
      <ellipse cx="70" cy="98" rx="16" ry="9" transform="rotate(-20 70 98)" fill={coat.soft} />
      <ellipse cx="68" cy="99" rx="9" ry="4.4" transform="rotate(-20 68 99)" fill={coat.accent} opacity="0.35" />
    </Move>
  )

  return (
    <g>
      {!portrait && (
        <g>
          <Limb d="M 93 170 V 189" color={coat.limb} />
          {mood === 'paused' ? (
            <Move by="tap" at={[127, 172]} d={1.7} a={-9}>
              <Limb d="M 127 170 V 189" color={coat.limb} />
            </Move>
          ) : (
            <Limb d="M 127 170 V 189" color={coat.limb} />
          )}
        </g>
      )}

      <Move by="breathe" a={2.4} d={mood === 'wasted' ? 1.1 : 3}>
        <path d={puff(110, 145, 43, 31, 11)} fill={coat.shade} stroke={coat.shade} strokeWidth="4" strokeLinejoin="round" />
        <path d={puff(110, 141, 43, 31, 11)} fill={coat.main} stroke={coat.main} strokeWidth="4" strokeLinejoin="round" />

        {mood === 'celebrate' && !portrait && (
          <Move by="sway" at={[132, 128]} d={0.5} a={12}>
            <path d="M 126 124 Q 150 132 170 118 l 8 13 Q 152 150 124 138 Z" fill={coat.accent} />
            <path d="M 160 124 l 7 13 M 149 128 l 5 14" stroke="#FFF6E4" strokeWidth="4" opacity="0.75" />
          </Move>
        )}

        <ellipse cx="110" cy="125" rx="31" ry="9" fill={coat.shade} opacity="0.75" />
        {mood === 'celebrate' && !portrait ? (
          <Limb d="M 84 125 Q 110 142 136 125" color={coat.accent} w={13} />
        ) : (
          <Neck id={neck} y={125} w={27} />
        )}

        <Look depth={1.6}>
          <Move by="sway" at={[110, 128]} d={mood === 'focus' ? 1.8 : 4.4} a={mood === 'break' ? 3.5 : 1.6}>
            {ear}
            <Mirror>{ear}</Mirror>
            <path d={puff(110, 84, 31, 21, 9)} fill={coat.main} stroke={coat.main} strokeWidth="4" strokeLinejoin="round" />
            <ellipse cx="110" cy="101" rx="31" ry="28" fill={coat.soft} />
            <path d={puff(110, 76, 17, 7, 6)} fill={coat.main} stroke={coat.main} strokeWidth="3" strokeLinejoin="round" />
            <Look depth={1.6}>
              <Cheeks x={[89, 131]} y={110} color={coat.accent} />
              <Eyes kind={eyes} x={[97, 123]} y={100} r={5} ink={ink} />
              <Limb d="M 106.5 108 Q 110 111.5 113.5 108" color={coat.accent} w={3} />
              <Mouth kind={mouth} y={115} s={0.8} ink={ink} />
              {hat === 'glasses' && <Hat id={hat} fit={FIT} />}
            </Look>
            {hat !== 'glasses' && <Hat id={hat} fit={FIT} />}
          </Move>
        </Look>
      </Move>

      {!portrait && <Hands coat={coat} mood={mood} />}
    </g>
  )
}

function Hands({ coat, mood }: Pick<ArtProps, 'coat' | 'mood'>) {
  const left = <Limb d="M 74 138 Q 62 148 66 160" color={coat.limb} w={11} />

  switch (mood) {
    case 'focus':
      return (
        <g>
          <Limb d="M 151 146 Q 166 168 128 160" color={coat.accent} w={2.4} />
          <Move by="sway" at={[110, 156]} d={1.8} a={2.5}>
            <path d="M 95 156 H 125 V 184 Q 110 189 95 184 Z" fill={coat.accent} />
            <path d="M 95 166 H 125 M 95 176 H 125" stroke="#FFF6E4" strokeWidth="4" opacity="0.75" />
          </Move>
          <Move by="sway" at={[84, 152]} d={0.9} a={7}>
            <Limb d="M 82 143 L 128 159" color={WOOD} w={4} />
            <circle cx="80" cy="142" r="4.4" fill={coat.shade} />
            <Limb d="M 72 138 Q 68 156 87 151" color={coat.limb} w={11} />
          </Move>
          <Move by="sway" at={[136, 152]} d={0.9} a={7} delay={-0.45}>
            <Limb d="M 138 143 L 92 159" color={WOOD} w={4} />
            <circle cx="140" cy="142" r="4.4" fill={coat.shade} />
            <Limb d="M 148 138 Q 152 156 133 151" color={coat.limb} w={11} />
          </Move>
        </g>
      )
    case 'break':
      return (
        <Move by="bob" d={3} a={2}>
          <Steam x={109} y={130} />
          <Mug x={110} y={154} color={coat.accent} />
          <rect x="104" y="136" width="10" height="8" rx="3" fill="#FFFDF6" transform="rotate(-10 109 140)" />
          <Limb d="M 74 138 Q 70 160 93 156" color={coat.limb} w={11} />
          <Limb d="M 146 138 Q 152 162 129 158" color={coat.limb} w={11} />
        </Move>
      )
    case 'paused':
      return (
        <g>
          {left}
          <Limb d="M 146 138 Q 160 146 158 160 T 172 178" color={coat.accent} w={2.4} />
          <Limb d="M 146 138 Q 158 148 156 160" color={coat.limb} w={11} />
          <circle cx="178" cy="182" r="14" fill={coat.accent} />
          <path
            d="M 167 177 Q 178 170 189 177 M 166 185 Q 178 176 191 184 M 172 193 Q 178 184 188 190"
            fill="none"
            stroke="#FFF6E4"
            strokeWidth="2.6"
            strokeLinecap="round"
            opacity="0.7"
          />
        </g>
      )
    case 'wasted':
      return (
        <g>
          {left}
          <Move by="sway" at={[156, 158]} d={0.9} a={5}>
            <Limb d="M 156 164 L 168 84" color={WOOD} w={5} />
            <g transform="rotate(8 172 70)">
              <rect x="142" y="52" width="62" height="34" rx="9" fill="#FFFAEF" stroke={coat.accent} strokeWidth="3.4" />
              <text x="173" y="74.5" textAnchor="middle" fontSize="16" fontWeight="700" fill={INK}>
                hello?
              </text>
            </g>
            <Limb d="M 146 140 Q 164 148 158 152" color={coat.limb} w={11} />
          </Move>
        </g>
      )
    case 'celebrate':
      return (
        <g>
          <Move by="sway" at={[76, 138]} d={0.5} a={10}>
            <Limb d="M 76 138 Q 56 126 54 106" color={coat.limb} w={11} />
          </Move>
          <Move by="sway" at={[144, 138]} d={0.5} a={-10}>
            <Limb d="M 144 138 Q 164 126 166 106" color={coat.limb} w={11} />
          </Move>
        </g>
      )
    default:
      return (
        <g>
          {left}
          <Move by="wave" at={[146, 140]} d={5} a={16}>
            <Limb d="M 146 140 Q 166 136 168 116" color={coat.limb} w={11} />
          </Move>
        </g>
      )
  }
}
