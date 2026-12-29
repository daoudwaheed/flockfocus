import { Cheeks, Hat, INK, Limb, Look, Mirror, Mouth, Move, Mug, Neck, WOOD, Zzz } from '../parts'
import type { ArtProps, Fit } from '../parts'

const FIT: Fit = { top: [110, 63], eyes: [92, 128, 94], ears: [66, 154, 94], s: 0.95 }

/** Miso: supervises. */
export function Cat({ coat, mood, petted, portrait, hat, neck }: ArtProps) {
  const ink = coat.ink ?? INK
  // Closed eyes are thin lines, which dark fur would swallow
  const lids = coat.ink ? '#F3E3C8' : ink
  const asleep = mood === 'break' && !portrait
  const drop = asleep ? 34 : 0
  const content = petted || mood === 'celebrate' || mood === 'break'
  const aside = mood === 'paused' && !petted ? -5 : 0

  const ear = (
    <Move by="flick" at={[84, 70]} d={4.7} a={-10} delay={-2}>
      <path d="M 70 88 L 67 48 Q 67 41 73 44 L 104 64 Z" fill={coat.main} />
      <path d="M 76 74 L 74.5 55 L 89 64 Z" fill={coat.accent} opacity="0.75" stroke={coat.accent} strokeWidth="2" strokeLinejoin="round" />
    </Move>
  )

  const eye = (x: number) => (
    <g key={x}>
      <ellipse cx={x} cy="94" rx="10" ry="9.5" fill="#FFF3C4" />
      <Look depth={2.4}>
        <ellipse cx={x + aside} cy="96" rx="5" ry="7" fill={ink} />
        <circle cx={x + aside - 1.6} cy="93.5" r="1.7" fill="#FFFFFF" />
      </Look>
      <path d={`M ${x - 12} 82 h 24 v 10.5 h -24 Z`} fill={coat.main} />
      <Limb d={`M ${x - 10} 92.5 h 20`} color={ink} w={3} />
    </g>
  )

  const head = (
    <Look depth={1.6}>
      <g transform={`translate(${aside * 0.8} ${drop})`}>
        <Move by="sway" at={[110, 118]} d={5} a={mood === 'celebrate' ? 3 : 1.4}>
          {ear}
          <Mirror>{ear}</Mirror>
          <path
            d="M 110 61 C 140 61 154 76 154 95 C 154 116 134 126 110 126 C 86 126 66 116 66 95 C 66 76 80 61 110 61 Z"
            fill={coat.main}
          />
          <g stroke={coat.shade} strokeWidth="5" strokeLinecap="round">
            <path d="M 110 67 v 9 M 99 69 v 6 M 121 69 v 6" />
          </g>
          <Look depth={1.6}>
            <g fill={coat.soft}>
              <ellipse cx="103" cy="108" rx="10" ry="8" />
              <ellipse cx="117" cy="108" rx="10" ry="8" />
            </g>
            <g stroke={coat.soft} strokeWidth="2.6" strokeLinecap="round">
              <path d="M 78 105 L 60 102 M 78 111 L 62 114 M 142 105 L 160 102 M 142 111 L 158 114" />
            </g>
            <Cheeks x={[82, 138]} y={106} color={coat.accent} o={0.35} />
            {content ? (
              <g>
                <Limb d={asleep ? 'M 82 93 q 10 9 20 0' : 'M 82 96 q 10 -11 20 0'} color={lids} w={3.4} />
                <Limb d={asleep ? 'M 118 93 q 10 9 20 0' : 'M 118 96 q 10 -11 20 0'} color={lids} w={3.4} />
              </g>
            ) : (
              [92, 128].map(eye)
            )}
            <path d="M 106.5 101 h 7 L 110 105 Z" fill={coat.accent} stroke={coat.accent} strokeWidth="2.6" strokeLinejoin="round" />
            <Mouth kind={mood === 'wasted' && !petted ? 'flat' : 'cat'} y={109} ink={ink} s={0.9} />
            {hat === 'glasses' && <Hat id={hat} fit={FIT} />}
          </Look>
          {mood === 'celebrate' && !portrait && hat === 'none' ? (
            <g transform="translate(118 64) rotate(14)">
              <path d="M -15 3 L 0 -32 L 15 3 Q 0 9 -15 3 Z" fill={coat.accent} />
              <path d="M -10 -8 L 7 -15 M -14 1 L 12 -7" stroke="#FFF6E4" strokeWidth="4" />
              <circle cx="0" cy="-32" r="5" fill="#F2B93B" />
            </g>
          ) : (
            hat !== 'glasses' && <Hat id={hat} fit={FIT} />
          )}
        </Move>
      </g>
    </Look>
  )

  if (asleep) {
    return (
      <g>
        <path d="M 142 8 L 206 8 L 172 196 L 34 196 Z" fill="#FFD66B" opacity="0.18" />
        <Move by="breathe" a={4} d={4.4}>
          <path d="M 52 194 C 40 152 74 130 112 130 C 156 130 180 156 170 194 Z" fill={coat.main} />
          <g stroke={coat.shade} strokeWidth="6" strokeLinecap="round">
            <path d="M 148 143 v 12 M 160 153 v 11" />
          </g>
          <Neck id={neck} y={157} w={28} />
          {head}
          <Limb d="M 166 186 Q 140 196 112 187" color={coat.shade} w={13} />
        </Move>
        <Zzz x={154} y={92} />
      </g>
    )
  }

  return (
    <g>
      {!portrait && (
        <Move by={mood === 'paused' ? 'flick' : 'sway'} at={[142, 184]} d={mood === 'paused' ? 1.8 : 3.4} a={mood === 'wasted' ? 4 : 9}>
          <Limb d={mood === 'wasted' ? 'M 78 184 Q 46 182 50 152 Q 52 138 42 132' : 'M 142 184 Q 176 184 172 154 Q 170 138 182 130'} color={coat.main} w={12} />
        </Move>
      )}
      <Move by="breathe" a={2} d={3.6}>
        <path
          d="M 110 110 C 134 110 148 148 150 174 C 151 188 144 194 132 194 H 88 C 76 194 69 188 70 174 C 72 148 86 110 110 110 Z"
          fill={coat.main}
        />
        <ellipse cx="110" cy="138" rx="15" ry="18" fill={coat.soft} />
        <Neck id={neck} y={123} w={25} />
        {head}
        {!portrait && mood !== 'focus' && (
          <g fill={coat.soft}>
            <ellipse cx="96" cy="189.5" rx="11.5" ry="6.6" />
            <ellipse cx="124" cy="189.5" rx="11.5" ry="6.6" />
          </g>
        )}
      </Move>

      {!portrait && mood === 'focus' && (
        <g>
          <rect x="70" y="140" width="80" height="46" rx="7" fill="#DDD5C8" />
          <g fill={coat.accent}>
            <ellipse cx="110" cy="166" rx="7" ry="5.6" />
            <circle cx="101.5" cy="159" r="2.9" />
            <circle cx="107" cy="154.5" r="2.9" />
            <circle cx="113" cy="154.5" r="2.9" />
            <circle cx="118.5" cy="159" r="2.9" />
          </g>
          <rect x="60" y="184" width="100" height="10" rx="5" fill="#BFB4A3" />
          {[62, 158].map((x, i) => (
            <Move key={x} by="bob" d={0.42} a={5} delay={i * -0.21}>
              <ellipse cx={x} cy="183" rx="10.5" ry="8" fill={coat.soft} />
            </Move>
          ))}
        </g>
      )}

      {!portrait && mood === 'wasted' && (
        <g>
          <Limb d="M 150 170 H 200" color={WOOD} w={8} />
          <Limb d="M 164 174 V 192" color={WOOD} w={6} />
          <Move by="nudge" at={[186, 166]} d={5}>
            <g transform="translate(180 154) scale(0.8)">
              <Mug x={0} y={0} color="#E8765A" />
            </g>
          </Move>
          <Move by="push" d={5}>
            <Limb d="M 134 150 Q 146 142 157 152" color={coat.main} w={12} />
            <circle cx="158" cy="153" r="7" fill={coat.soft} />
          </Move>
        </g>
      )}
    </g>
  )
}
