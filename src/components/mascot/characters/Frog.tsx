import { Cheeks, Drop, Eyeballs, Hat, INK, Limb, Look, Mirror, Mouth, Move, Neck, Note } from '../parts'
import type { ArtProps, Fit } from '../parts'

const FIT: Fit = { top: [110, 66], eyes: [81, 139, 70], ears: [58, 162, 106], s: 0.95 }
const LEAF = '#4E9A6B'

function Headphones({ color, y = 0 }: { color: string; y?: number }) {
  return (
    <g transform={`translate(0 ${y})`}>
      {[56, 164].map((x) => (
        <rect key={x} x={x - 9} y="88" width="18" height="32" rx="9" fill={color} />
      ))}
    </g>
  )
}

/** Pip: hears music in everything. */
export function Frog({ coat, mood, petted, portrait, hat, neck }: ArtProps) {
  const ink = coat.ink ?? INK
  const cheering = mood === 'celebrate' && !portrait
  const listening = mood === 'focus' && !portrait
  const eyesShut = petted || mood === 'break' || mood === 'focus' || mood === 'celebrate'

  const leg = cheering ? (
    <Move by="sway" at={[82, 172]} d={0.46} a={8}>
      <Limb d="M 86 170 Q 58 172 64 196" color={coat.limb} w={15} />
      <Limb d="M 52 198 H 68" color={coat.limb} w={9} />
    </Move>
  ) : (
    <g>
      <ellipse cx="74" cy="172" rx="19" ry="20" fill={coat.limb} />
      <Move by="tap" at={[84, 190]} d={mood === 'focus' ? 1 : mood === 'wasted' ? 0.6 : 0} a={mood === 'focus' || mood === 'wasted' ? 7 : 0}>
        <path d="M 54 195 q -1 -9 8 -9 h 24 q 9 0 8 9 q -5 3 -10 0 q -5 3 -10 0 q -5 3 -10 0 q -5 3 -10 0 Z" fill={coat.limb} />
      </Move>
    </g>
  )

  const eyeCap = (x: number) => (
    <Limb
      key={x}
      d={mood === 'break' && !petted ? `M ${x - 9} 69 q 9 8 18 0` : `M ${x - 9} 73 q 9 -12 18 0`}
      color={ink}
      w={3.6}
    />
  )

  return (
    <Move by="bob" d={listening ? 1 : 3} a={listening ? 3 : 0}>
      {mood === 'break' && !portrait && (
        <g>
          {[[34, 74, 0], [58, 98, -0.7], [170, 88, -0.35], [192, 70, -1], [186, 124, -0.5], [28, 128, -1.2]].map(([x, y, w]) => (
            <Move key={x} by="fall" d={1.5} a={54} delay={w}>
              <Drop x={x} y={y} s={0.75} />
            </Move>
          ))}
        </g>
      )}

      {!portrait && (
        <g>
          {leg}
          <Mirror>{leg}</Mirror>
        </g>
      )}

      <Move by="breathe" a={3} d={listening ? 1 : 2.8}>
        <path
          d="M 110 104 C 146 104 154 134 154 158 C 154 184 136 194 110 194 C 84 194 66 184 66 158 C 66 134 74 104 110 104 Z"
          fill={coat.main}
        />
        <ellipse cx="110" cy="163" rx="29" ry="28" fill={coat.soft} />
        <Neck id={neck} y={129} w={33} />

        <Look depth={1.6}>
          <Move by="sway" at={[110, 130]} d={listening ? 2 : 4} a={listening ? 4 : 1.4}>
            {listening && hat !== 'headphones' && (
              <Limb d="M 56 104 C 54 24 166 24 164 104" color="#4A4148" w={6} />
            )}
            {hat !== 'glasses' && hat !== 'headphones' && <Hat id={hat} fit={FIT} />}
            <circle cx="81" cy="72" r="20" fill={coat.main} />
            <circle cx="139" cy="72" r="20" fill={coat.main} />
            <path
              d="M 110 70 C 148 70 162 86 162 105 C 162 126 140 136 110 136 C 80 136 58 126 58 105 C 58 86 72 70 110 70 Z"
              fill={coat.main}
            />
            <Look depth={1.6}>
              {eyesShut ? (
                [81, 139].map(eyeCap)
              ) : (
                <Eyeballs at={[[81, 70], [139, 70]]} r={14} pupil={mood === 'wasted' ? 5.6 : 8} ink={ink} />
              )}
              {mood === 'wasted' && !petted && (
                <g>
                  <path d="M 67 63.5 A 15.4 15.4 0 0 1 96.3 69 Z" fill={coat.main} />
                  <path d="M 153 63.5 A 15.4 15.4 0 0 0 123.7 69 Z" fill={coat.main} />
                  <Limb d="M 66 62.5 L 97 69" color={ink} w={3.2} />
                  <Limb d="M 154 62.5 L 123 69" color={ink} w={3.2} />
                </g>
              )}
              <g fill={coat.shade}>
                <circle cx="105" cy="98" r="1.9" />
                <circle cx="115" cy="98" r="1.9" />
              </g>
              <Cheeks x={[75, 145]} y={110} color={coat.accent} r={8} o={0.55} />
              {petted || cheering ? (
                <Mouth kind="open" y={108} s={1.5} ink={ink} />
              ) : (
                <Limb
                  d={mood === 'wasted' ? 'M 92 115 Q 110 109 128 115' : mood === 'paused' ? 'M 90 110 Q 110 115 130 110' : 'M 86 107 Q 110 124 134 107'}
                  color={ink}
                  w={3.2}
                />
              )}
              {mood === 'paused' && !petted && !portrait && (
                <Move by="puff" at={[110, 120]} d={3} a={1.1}>
                  <ellipse cx="110" cy="138" rx="25" ry="18" fill={coat.soft} stroke={coat.main} strokeWidth="4" />
                  <path d="M 95 135 q 4 -8 12 -9" fill="none" stroke="#FFFFFF" strokeWidth="3.5" strokeLinecap="round" />
                </Move>
              )}
              {hat === 'glasses' && <Hat id={hat} fit={FIT} />}
            </Look>
            {listening && hat !== 'headphones' && <Headphones color={coat.accent} />}
            {hat === 'headphones' && <Hat id={hat} fit={{ ...FIT, top: [110, 62] }} />}
          </Move>
        </Look>
      </Move>

      {!portrait && <Arms {...{ coat, mood }} />}

      {listening && (
        <g>
          {[[178, 78, 0], [38, 88, -1.3], [190, 116, -2]].map(([x, y, w], i) => (
            <Move key={x} by="rise" at={[x, y]} d={2.8} a={34} delay={w}>
              <Note x={x} y={y} color={i === 1 ? coat.shade : coat.accent} s={1.1} />
            </Move>
          ))}
        </g>
      )}
      {mood === 'wasted' && !portrait && (
        <g>
          {[[180, 104, 0], [40, 96, -0.9]].map(([x, y, w]) => (
            <Move key={x} by="fall" d={1.8} a={46} delay={w}>
              <g transform={`rotate(24 ${x} ${y})`}>
                <Note x={x} y={y} color={coat.shade} s={1.1} />
              </g>
            </Move>
          ))}
        </g>
      )}
    </Move>
  )
}

function Arms({ coat, mood }: Pick<ArtProps, 'coat' | 'mood'>) {
  const rest = <Limb d="M 72 142 Q 60 160 80 176" color={coat.shade} w={11} />
  if (mood === 'celebrate') {
    const up = (
      <Move by="sway" at={[74, 142]} d={0.46} a={12}>
        <Limb d="M 74 144 Q 48 136 42 112" color={coat.shade} w={11} />
      </Move>
    )
    return (
      <g>
        {up}
        <Mirror>{up}</Mirror>
      </g>
    )
  }
  if (mood === 'wasted') {
    const hip = <Limb d="M 70 142 Q 42 152 72 168" color={coat.shade} w={11} />
    return (
      <g>
        {hip}
        <Mirror>{hip}</Mirror>
      </g>
    )
  }
  if (mood === 'break') {
    return (
      <g>
        {rest}
        <Move by="sway" at={[158, 152]} d={3.4} a={3}>
          <Limb d="M 158 158 Q 168 100 134 36" color="#3C7D55" w={5.5} />
          <path d="M 28 40 C 44 4 104 -8 146 8 C 176 18 194 34 196 50 C 176 40 160 40 148 46 C 128 34 108 34 92 44 C 72 32 48 32 28 40 Z" fill={LEAF} />
          <path d="M 134 36 Q 118 14 84 8 M 134 36 Q 156 22 168 24" fill="none" stroke="#3C7D55" strokeWidth="3" strokeLinecap="round" />
          <Limb d="M 146 144 Q 166 148 159 158" color={coat.shade} w={11} />
        </Move>
      </g>
    )
  }
  return (
    <g>
      {rest}
      {mood === 'idle' ? (
        <Move by="wave" at={[148, 144]} d={4.4} a={18}>
          <Limb d="M 148 144 Q 172 142 176 120" color={coat.shade} w={11} />
        </Move>
      ) : (
        <Mirror>{rest}</Mirror>
      )}
    </g>
  )
}
