import { Cheeks, Drop, Eyes, Hat, INK, Limb, Look, Mirror, Mouth, Move, Neck, Steam, WOOD } from '../parts'
import type { ArtProps, EyeKind, Fit, MouthKind } from '../parts'
import { hatHeight } from '../shapes'
import type { MascotMood } from '../../../types/pomodoro'

const FACES: Record<MascotMood, [EyeKind, MouthKind]> = {
  idle: ['half', 'tiny'],
  focus: ['closed', 'tiny'],
  break: ['closed', 'smile'],
  paused: ['half', 'flat'],
  wasted: ['open', 'worry'],
  celebrate: ['happy', 'smile'],
}

const FIT: Fit = { top: [110, 62], eyes: [85, 135, 86], ears: [66, 154, 92], s: 0.95 }

const Fruit = ({ x, y, r = 14, color }: { x: number; y: number; r?: number; color: string }) => (
  <g transform={`translate(${x} ${y}) scale(${r / 14})`}>
    <ellipse rx="15" ry="13.5" fill={color} />
    <path d="M -9 -4 q 3 -5 8 -5.5" fill="none" stroke="#FFF1C4" strokeWidth="3" strokeLinecap="round" />
    <path d="M 0 -12 C 3 -22 13 -23 18 -19 C 14 -12 7 -10 0 -12 Z" fill="#5F9C58" />
  </g>
)

/** Yuzu: calm, with fruit. */
export function Capybara({ coat, mood, petted, portrait, hat, neck }: ArtProps) {
  const ink = coat.ink ?? INK
  const [eyes, mouth] = petted ? (['happy', 'smile'] as const) : FACES[mood]
  const bathing = mood === 'break' && !portrait
  const top = 62 - hatHeight(hat, FIT.s)
  const stack = mood === 'celebrate' && !portrait

  const ear = (
    <Move by="flick" at={[84, 72]} d={6.4} a={-14} delay={-3}>
      <ellipse cx="79" cy="65" rx="8" ry="9" transform="rotate(-24 79 65)" fill={coat.shade} />
    </Move>
  )

  const head = (
    <Look depth={1.4}>
      <Move by="sway" at={[110, 132]} d={5.4} a={mood === 'celebrate' ? 3 : 1.2}>
        {ear}
        <Mirror>{ear}</Mirror>
        <path
          d="M 110 60 C 136 60 146 68 149 86 C 156 118 146 136 110 136 C 74 136 64 118 71 86 C 74 68 84 60 110 60 Z"
          fill={coat.main}
        />
        <Look depth={1.6}>
          <Eyes kind={eyes} x={[83, 137]} y={85} r={5} ink={ink} />
          <path d="M 110 85 C 128 85 138 95 139 109 C 140 124 129 131 110 131 C 91 131 80 124 81 109 C 82 95 92 85 110 85 Z" fill={coat.soft} />
          <Cheeks x={[78, 142]} y={101} color="#E8765A" o={0.34} r={6.5} />
          <ellipse cx="98" cy="97" rx="3.2" ry="4.4" transform="rotate(24 98 97)" fill={ink} />
          <ellipse cx="122" cy="97" rx="3.2" ry="4.4" transform="rotate(-24 122 97)" fill={ink} />
          <Limb d="M 110 106 V 113" color={ink} w={2.6} />
          <Mouth kind={mouth} y={114} s={1.05} ink={ink} />
          {mood === 'wasted' && !petted && (
            <g>
              <Limb d="M 77 76 L 87 72" color={ink} w={2.9} />
              <Limb d="M 143 76 L 133 72" color={ink} w={2.9} />
            </g>
          )}
          {hat === 'glasses' && <Hat id={hat} fit={FIT} />}
        </Look>
        {hat !== 'glasses' && <Hat id={hat} fit={FIT} />}

        {stack ? (
          <Move by="sway" at={[110, top]} d={1.2} a={4}>
            <Fruit x={110} y={top - 10} color={coat.accent} />
            <Move by="sway" at={[110, top - 20]} d={1.2} a={5} delay={-0.1}>
              <Fruit x={111} y={top - 33} r={12} color={coat.accent} />
              <Move by="sway" at={[110, top - 44]} d={1.2} a={6} delay={-0.2}>
                <Fruit x={110} y={top - 53} r={10} color={coat.accent} />
              </Move>
            </Move>
          </Move>
        ) : bathing ? (
          <g>
            <path d={`M 84 ${top + 2} q 26 -15 52 0 l 3 9 q -29 -12 -58 0 Z`} fill="#FFFAEF" stroke="#FFFAEF" strokeWidth="4" strokeLinejoin="round" />
            <Fruit x={110} y={top - 15} r={12} color={coat.accent} />
          </g>
        ) : mood === 'focus' && !portrait ? (
          <Move by="bob" d={4.4} a={9}>
            <ellipse cx="110" cy={top - 4} rx="15" ry="3.6" fill="none" stroke={coat.accent} strokeWidth="2.4" opacity="0.5" />
            <Fruit x={110} y={top - 26} color={coat.accent} />
          </Move>
        ) : (
          (mood !== 'wasted' || portrait) && <Fruit x={110} y={top - 9} color={coat.accent} r={portrait ? 12 : 14} />
        )}

        {mood === 'paused' && !portrait && (
          <Move by="hop" at={[138, top + 6]} d={2.6} a={4}>
            <path d={`M 126 ${top - 4} q 0 -13 13 -13 q 12 0 12 12 q 0 11 -13 11 q -12 0 -12 -10 Z`} fill="#F7CF5B" />
            <circle cx="144" cy={top - 8} r="1.9" fill={INK} />
            <path d={`M 150.5 ${top - 7} l 6 2.5 l -6 2.5 Z`} fill="#E8765A" />
            <path d={`M 131 ${top - 3} q 6 5 10 -1`} fill="none" stroke="#DBA92E" strokeWidth="2.8" strokeLinecap="round" />
          </Move>
        )}
      </Move>
    </Look>
  )

  if (bathing) {
    return (
      <g>
        <Steam x={60} y={136} tall={26} />
        <Steam x={160} y={136} tall={26} />
        <ellipse cx="110" cy="152" rx="69" ry="13" fill="#A06B3F" />
        <ellipse cx="110" cy="152" rx="62" ry="10" fill="#9ED3DE" />
        <Move by="bob" d={4.4} a={2.5}>
          <path d="M 66 152 C 66 128 84 116 110 116 C 136 116 154 128 154 152 Q 110 164 66 152 Z" fill={coat.main} />
          {head}
        </Move>
        <path d="M 48 152 Q 110 174 172 152 L 166 188 Q 164 196 156 196 H 64 Q 56 196 54 188 Z" fill={WOOD} />
        <path d="M 48 152 Q 110 174 172 152" fill="none" stroke="#D9A671" strokeWidth="5" strokeLinecap="round" />
        <path d="M 82 164 V 196 M 110 166 V 196 M 138 164 V 196" stroke="#A06B3F" strokeWidth="2.6" opacity="0.6" />
        <path d="M 52 180 Q 110 196 168 180" fill="none" stroke="#8F877C" strokeWidth="4.5" />
        <Move by="bob" d={3.2} a={3}>
          <Fruit x={152} y={149} r={9} color={coat.accent} />
        </Move>
      </g>
    )
  }

  return (
    <g>
      <Move by="breathe" a={2.2} d={mood === 'focus' ? 5 : 3.8}>
        <path
          d="M 110 112 C 150 112 164 140 164 166 C 164 188 152 194 136 194 H 84 C 68 194 56 188 56 166 C 56 140 70 112 110 112 Z"
          fill={coat.main}
        />
        {!portrait && <ellipse cx="110" cy="172" rx="29" ry="21" fill={coat.soft} opacity="0.7" />}
        <Neck id={neck} y={133} w={34} />
        {head}
        {!portrait &&
          (mood === 'focus' ? (
            <g>
              <Limb d="M 72 188 Q 92 180 116 190" color={coat.shade} w={13} />
              <Limb d="M 148 188 Q 128 180 104 190" color={coat.shade} w={13} />
              <Limb d="M 66 146 Q 54 166 74 178" color={coat.shade} w={12} />
              <Limb d="M 154 146 Q 166 166 146 178" color={coat.shade} w={12} />
            </g>
          ) : (
            <g>
              {[88, 132].map((x, i) =>
                mood === 'celebrate' ? (
                  <Move key={x} by="bob" d={0.6} a={5} delay={i * -0.3}>
                    <ellipse cx={x} cy="189" rx="13" ry="7" fill={coat.shade} />
                  </Move>
                ) : (
                  <ellipse key={x} cx={x} cy="189" rx="13" ry="7" fill={coat.shade} />
                )
              )}
              <Limb d="M 82 152 V 166" color={coat.shade} w={12} />
              <Limb d="M 138 152 V 166" color={coat.shade} w={12} />
            </g>
          ))}
      </Move>

      {mood === 'wasted' && !portrait && (
        <g>
          <Move by="fall" d={2.2} a={18}>
            <Drop x={158} y={76} s={1.2} />
          </Move>
          <Move by="slide" d={2.6} a={5}>
            <Move by="sway" at={[188, 183]} d={2.6} a={24}>
              <Fruit x={188} y={183} color={coat.accent} />
            </Move>
          </Move>
        </g>
      )}
    </g>
  )
}
