import { Cheeks, Eyeballs, EYE_WHITE, Hat, INK, Limb, Look, Mirror, Move, Neck, PAPER, Zzz } from '../parts'
import type { ArtProps, Fit } from '../parts'

const FIT: Fit = { top: [110, 57], eyes: [89, 131, 92], ears: [62, 158, 94], s: 1.05 }
const COVER = '#C65A48'

/** Olive: two eyes and a library card. */
export function Owl({ coat, mood, petted, portrait, hat, neck }: ArtProps) {
  const ink = coat.ink ?? INK
  const cheering = mood === 'celebrate' && !portrait
  const reading = mood === 'focus' && !portrait
  const staring = mood === 'wasted' && !petted
  const asleep = mood === 'break' && !petted

  const wing = (
    <Move by="sway" at={[74, 130]} d={cheering ? 0.32 : 3.2} a={cheering ? 24 : 3}>
      {cheering ? (
        <path d="M 78 122 C 60 122 34 104 26 82 C 22 104 30 142 70 156 C 80 150 84 134 78 122 Z" fill={coat.shade} />
      ) : (
        <path d="M 72 120 C 48 132 46 166 62 186 C 80 176 86 142 78 124 Z" fill={coat.shade} />
      )}
    </Move>
  )

  const lashes = (x: number) => <Limb d={`M ${x - 11} 93 q 11 9 22 0`} color={ink} w={3.4} />

  return (
    <g>
      {!portrait && (
        <g>
          {[93, 127].map((x) => (
            <Limb key={x} d={`M ${x - 9} 193 L ${x} 186 L ${x} 194 M ${x + 9} 193 L ${x} 186`} color={coat.limb} w={5.5} />
          ))}
        </g>
      )}

      <Move by="breathe" a={staring ? 1.2 : 2.6} d={3.4}>
        <path
          d="M 110 96 C 146 96 156 122 156 146 C 156 174 138 190 110 190 C 82 190 64 174 64 146 C 64 122 74 96 110 96 Z"
          fill={coat.main}
        />
        <ellipse cx="110" cy="156" rx="30" ry="31" fill={coat.soft} />
        <g stroke={coat.main} strokeWidth="3" strokeLinecap="round" fill="none" opacity="0.7">
          <path d="M 93 148 q 5 5 10 0 M 117 148 q 5 5 10 0 M 105 159 q 5 5 10 0 M 93 170 q 5 5 10 0 M 117 170 q 5 5 10 0" />
        </g>
        <Neck id={neck} y={124} w={33} />
        {!reading && (
          <g>
            {wing}
            <Mirror>{wing}</Mirror>
          </g>
        )}

        <Look depth={1.6}>
          <Move
            by={mood === 'paused' ? 'tilt' : 'sway'}
            at={[110, 104]}
            d={mood === 'paused' ? 6 : staring ? 5 : 4.4}
            a={mood === 'paused' ? 38 : staring ? 11 : asleep ? 4 : 1.8}
          >
            <path d="M 70 82 L 64 47 Q 64 42 69 44 Q 88 50 98 64 Z" fill={coat.main} />
            <path d="M 150 82 L 156 47 Q 156 42 151 44 Q 132 50 122 64 Z" fill={coat.main} />
            <path
              d="M 110 56 C 144 56 158 72 158 93 C 158 116 138 128 110 128 C 82 128 62 116 62 93 C 62 72 76 56 110 56 Z"
              fill={coat.main}
            />
            <Look depth={1.6}>
              <circle cx="89" cy="93" r="22.5" fill={coat.soft} />
              <circle cx="131" cy="93" r="22.5" fill={coat.soft} />
              <Cheeks x={[74, 146]} y={109} color={coat.accent} o={0.35} />

              {petted || cheering ? (
                <g>
                  <Limb d="M 78 97 q 11 -14 22 0" color={ink} w={3.6} />
                  <Limb d="M 120 97 q 11 -14 22 0" color={ink} w={3.6} />
                </g>
              ) : asleep ? (
                <g>
                  {lashes(89)}
                  <path d="M 119 92 h 24 a 12 12 0 0 1 -24 0 Z" fill={coat.accent} />
                  <path d="M 123.5 92 h 15 a 7.5 7.5 0 0 1 -15 0 Z" fill={ink} />
                  <Limb d="M 117.5 92 h 27" color={ink} w={3} />
                </g>
              ) : (
                <Move by="slide" d={3.2} a={reading ? 2.4 : 0}>
                  <Eyeballs
                    at={[[89, 93], [131, 93]]}
                    r={staring ? 18 : 14}
                    pupil={staring ? 6 : 8.6}
                    iris={staring ? EYE_WHITE : coat.accent}
                    ink={ink}
                    aim={reading ? [0, 3.6] : [0, 0]}
                    still={staring}
                  />
                </Move>
              )}

              <path
                d="M 103.5 100 Q 110 95.5 116.5 100 L 111.6 111 Q 110 113.4 108.4 111 Z"
                fill={coat.accent}
                stroke={coat.accent}
                strokeWidth="2"
                strokeLinejoin="round"
              />
              {(reading || hat === 'glasses') && (
                <g fill="none" stroke={ink} strokeWidth="3.2">
                  <circle cx="89" cy="93" r="18.5" />
                  <circle cx="131" cy="93" r="18.5" />
                  <path d="M 107 90 q 3 -3 6 0" />
                </g>
              )}
            </Look>
            {asleep && !portrait && hat === 'none' ? (
              <g>
                <path d="M 78 70 C 84 44 116 34 146 46 C 160 52 168 66 166 82 C 154 70 146 66 142 70 Z" fill={coat.shade} />
                <path d="M 76 72 Q 110 52 144 72" fill="none" stroke={coat.soft} strokeWidth="9" strokeLinecap="round" />
                <circle cx="166" cy="86" r="7.5" fill={coat.soft} />
              </g>
            ) : (
              hat !== 'glasses' && <Hat id={hat} fit={FIT} />
            )}
          </Move>
        </Look>
      </Move>

      {asleep && !portrait && <Zzz x={164} y={56} />}

      {reading && (
        <Move by="bob" d={3.4} a={1.6}>
          <path d="M 110 152 Q 88 140 66 146 V 182 Q 88 176 110 188 Q 132 176 154 182 V 146 Q 132 140 110 152 Z" fill={COVER} stroke={COVER} strokeWidth="7" strokeLinejoin="round" />
          <path d="M 110 150 Q 90 139 69 145 V 178 Q 90 172 110 183 Z" fill={PAPER} />
          <path d="M 110 150 Q 130 139 151 145 V 178 Q 130 172 110 183 Z" fill="#F3E8D3" />
          <g stroke="#CDBFA8" strokeWidth="2.6" strokeLinecap="round" fill="none">
            <path d="M 77 152 q 12 -2 24 4 M 77 160 q 12 -2 24 4 M 77 168 q 8 -1 15 1" />
            <path d="M 143 152 q -12 -2 -24 4 M 143 160 q -12 -2 -24 4 M 143 168 q -8 -1 -15 1" />
          </g>
          <Move by="page" at={[110, 160]} d={5.2}>
            <path d="M 110 150 Q 130 137 149 143 V 176 Q 130 170 110 183 Z" fill={PAPER} />
          </Move>
          <path d="M 72 130 C 50 138 46 160 60 174 C 74 176 80 164 76 152 Z" fill={coat.shade} />
          <path d="M 148 130 C 170 138 174 160 160 174 C 146 176 140 164 144 152 Z" fill={coat.shade} />
        </Move>
      )}

      {mood === 'paused' && !portrait && (
        <g transform="rotate(-8 162 180)">
          <rect x="146" y="164" width="38" height="28" rx="4" fill={COVER} />
          <rect x="150" y="186" width="34" height="5" fill={PAPER} />
          <path d="M 170 164 v 15 l 4.5 -4 l 4.5 4 v -15 Z" fill="#F2B93B" />
        </g>
      )}
    </g>
  )
}
