import { Cheeks, Eyes, Hat, INK, Limb, Look, Mirror, Mouth, Move, Neck } from '../parts'
import type { ArtProps, EyeKind, Fit, MouthKind } from '../parts'
import { hatHeight } from '../shapes'
import type { MascotMood } from '../../../types/pomodoro'

const FACES: Record<MascotMood, [EyeKind, MouthKind]> = {
  idle: ['open', 'open'],
  focus: ['up', 'tiny'],
  break: ['happy', 'open'],
  paused: ['open', 'smile'],
  wasted: ['wide', 'smile'],
  celebrate: ['happy', 'open'],
}

const FIT: Fit = { top: [110, 53], eyes: [93, 127, 84], ears: [68, 152, 82], s: 1.05 }

const Ball = ({ x, y, color, r = 14 }: { x: number; y: number; color: string; r?: number }) => (
  <g transform={`translate(${x} ${y}) scale(${r / 14})`}>
    <circle r="14" fill={color} />
    <path d="M -13 -5 Q 0 3 13 -5 L 14 1 Q 0 10 -14 1 Z" fill="#FFF6E4" />
  </g>
)

/** Noodle: mostly tail. */
export function Dog({ coat, mood, petted, portrait, hat, neck }: ArtProps) {
  const ink = coat.ink ?? INK
  const [eyes, mouth] = petted ? (['happy', 'open'] as const) : FACES[mood]
  const thrilled = petted || mood === 'celebrate'
  const wag = thrilled ? 0.22 : mood === 'focus' ? 1.6 : mood === 'paused' ? 1.1 : mood === 'wasted' ? 0.34 : 0.55
  const top = 53 - hatHeight(hat, FIT.s)
  const ballInMouth = mood === 'wasted' && !petted && !portrait

  const ear = (
    <Move by={thrilled ? 'sway' : 'flick'} at={[78, 62]} d={thrilled ? 0.44 : 6.1} a={thrilled ? 14 : 9}>
      <path
        d="M 88 56 C 66 48 50 62 49 86 C 48 104 54 118 64 117 C 76 116 74 98 79 84 C 82 74 86 68 92 64 Z"
        fill={coat.shade}
      />
    </Move>
  )

  return (
    <g>
      {!portrait && (
        <Move by="sway" at={[140, 176]} d={wag} a={thrilled ? 26 : 17}>
          <Limb d="M 138 178 Q 166 172 168 142" color={coat.main} w={12} />
          <Limb d="M 167.6 148 L 168 142" color={coat.soft} w={12} />
        </Move>
      )}

      <Move by="breathe" a={2.4} d={mood === 'wasted' ? 0.9 : 2.6}>
        <path
          d="M 110 108 C 134 108 146 142 149 166 C 152 186 140 194 126 194 H 94 C 80 194 68 186 71 166 C 74 142 86 108 110 108 Z"
          fill={coat.main}
        />
        <ellipse cx="110" cy="152" rx="20" ry="28" fill={coat.soft} />
        {!portrait && mood !== 'celebrate' && (
          <g>
            <Limb d="M 91 152 V 184" color={coat.limb} w={14} />
            <Limb d="M 129 152 V 184" color={coat.limb} w={14} />
          </g>
        )}
        {!portrait && (
          <g fill={coat.soft}>
            <ellipse cx="90" cy="189.5" rx="12.5" ry="6.8" />
            <ellipse cx="130" cy="189.5" rx="12.5" ry="6.8" />
          </g>
        )}
        {mood === 'celebrate' && !portrait && (
          <g>
            <Move by="sway" at={[84, 140]} d={0.44} a={12}>
              <Limb d="M 86 142 Q 64 132 58 112" color={coat.limb} />
            </Move>
            <Move by="sway" at={[136, 140]} d={0.44} a={-12}>
              <Limb d="M 134 142 Q 156 132 162 112" color={coat.limb} />
            </Move>
          </g>
        )}

        {neck === 'none' ? (
          <g>
            <Limb d="M 88 121 Q 110 135 132 121" color={coat.accent} w={6} />
            <circle cx="110" cy="133" r="5" fill="#F2B93B" />
          </g>
        ) : (
          <Neck id={neck} y={121} w={25} />
        )}

        <Look depth={1.6}>
          <Move
            by={mood === 'paused' ? 'tilt' : 'sway'}
            at={[110, 118]}
            d={mood === 'paused' ? 5 : mood === 'wasted' ? 0.7 : 3.4}
            a={mood === 'paused' ? 15 : mood === 'focus' ? 0.8 : 2.2}
          >
            {mood === 'focus' && !portrait && (
              <Move by="sway" at={[110, top]} d={1.7} a={7}>
                <Ball x={110} y={top - 11} color={coat.accent} />
              </Move>
            )}
            <path
              d="M 110 52 C 138 52 150 68 150 88 C 150 110 134 122 110 122 C 86 122 70 110 70 88 C 70 68 82 52 110 52 Z"
              fill={coat.main}
            />
            {ear}
            <Mirror>{ear}</Mirror>
            <Look depth={1.6}>
              <ellipse cx="127" cy="84" rx="13" ry="14.5" fill={coat.soft} />
              <ellipse cx="110" cy="102" rx="22" ry="15.5" fill={coat.soft} />
              <Cheeks x={[84, 136]} y={101} color={coat.accent} o={0.4} />
              <Eyes kind={eyes} x={[93, 127]} y={84} r={5.6} ink={ink} />
              {mood === 'wasted' && (
                <g>
                  <Limb d="M 87 71 q 5 -5 11 -3" color={ink} w={2.8} />
                  <Limb d="M 133 71 q -5 -5 -11 -3" color={ink} w={2.8} />
                </g>
              )}
              <path
                d="M 102 93 Q 110 88 118 93 Q 118 101 110 101 Q 102 101 102 93 Z"
                fill={ink}
                stroke={ink}
                strokeWidth="2"
                strokeLinejoin="round"
              />
              {ballInMouth ? (
                <g transform="rotate(-24 110 117)">
                  <Ball x={110} y={117} color={coat.accent} r={14} />
                </g>
              ) : (
                <g>
                  <Mouth kind={mouth} y={107} s={mouth === 'open' ? 0.95 : 0.9} ink={ink} />
                  {(mood === 'focus' || mood === 'paused') && !petted && (
                    <ellipse cx="114" cy="111" rx="3.4" ry="4.2" fill="#EE7F78" />
                  )}
                </g>
              )}
              {hat === 'glasses' && <Hat id={hat} fit={FIT} />}
            </Look>
            {hat !== 'glasses' && <Hat id={hat} fit={FIT} />}
          </Move>
        </Look>
      </Move>

      {!portrait && mood === 'paused' && <Ball x={174} y={183} color={coat.accent} r={12} />}
      {!portrait && mood === 'break' && (
        <g>
          <path d="M 84 176 H 136 L 142 196 H 78 Z" fill={coat.accent} stroke={coat.accent} strokeWidth="4" strokeLinejoin="round" />
          <ellipse cx="110" cy="176" rx="27" ry="5" fill="#A9D8E6" />
          <g fill="#FFF6E4">
            <rect x="102" y="184.5" width="16" height="4.6" rx="2" />
            <circle cx="102" cy="184.6" r="3" />
            <circle cx="102" cy="189" r="3" />
            <circle cx="118" cy="184.6" r="3" />
            <circle cx="118" cy="189" r="3" />
          </g>
        </g>
      )}
      {!portrait && mood === 'wasted' && (
        <g opacity="0.55">
          {[0, 1].map((i) => (
            <Move key={i} by="slide" at={[110, 190]} d={0.5} a={3} delay={i * -0.25}>
              <Limb d={i ? 'M 178 176 q 12 8 2 18' : 'M 42 176 q -12 8 -2 18'} color={coat.shade} w={4} />
            </Move>
          ))}
        </g>
      )}
    </g>
  )
}
