import { Cheeks, EYE_WHITE, Hat, INK, Limb, Look, Mouth, Move, Neck } from '../parts'
import type { ArtProps, Fit } from '../parts'

/** Hats go on the shell. There is no room between the eyes. */
const FIT: Fit = { top: [92, 97], eyes: [154, 184, 88], ears: [146, 190, 138], s: 0.95 }

const Check = ({ x, y, s = 6 }: { x: number; y: number; s?: number }) => (
  <g transform={`translate(${x} ${y})`}>
    <rect width={s * 6} height={s * 4} rx="2" fill="#FFFAEF" />
    {Array.from({ length: 12 }, (_, i) => {
      const row = Math.floor(i / 3)
      return <rect key={i} x={((i % 3) * 2 + (row % 2)) * s} y={row * s} width={s} height={s} fill={INK} />
    })}
  </g>
)

/** Turbo: going places, eventually. */
export function Snail({ coat, mood, petted, portrait, hat, neck }: ArtProps) {
  const ink = coat.ink ?? INK
  const racing = mood === 'focus' && !portrait
  const home = mood === 'break' && !portrait
  const revving = mood === 'wasted' && !petted && !portrait
  const winning = mood === 'celebrate' && !portrait
  const eyesShut = petted || mood === 'celebrate' || mood === 'break'
  const hatOnShell = hat !== 'none' && hat !== 'glasses' && hat !== 'headphones'
  const lift = revving ? -9 : home ? 10 : 0

  const stalk = (x: number, topX: number, delay: number) => (
    <Move key={x} by="sway" at={[x, 124]} d={racing ? 1.3 : 3} a={racing ? 5 : 3} delay={delay}>
      <Limb d={`M ${x} 128 L ${topX} ${90 + lift}`} color={coat.main} w={8} />
      <circle cx={topX} cy={88 + lift} r="13" fill={eyesShut ? coat.main : EYE_WHITE} stroke={coat.main} strokeWidth="4" />
      {eyesShut ? (
        <Limb
          d={mood === 'break' && !petted ? `M ${topX - 7} ${87 + lift} q 7 7 14 0` : `M ${topX - 7} ${91 + lift} q 7 -9 14 0`}
          color={ink}
          w={3.2}
        />
      ) : (
        <Look depth={3.6}>
          <circle cx={topX + (racing ? 3 : 0)} cy={88 + lift} r={revving ? 4.6 : 7} fill={ink} />
          <circle cx={topX - 2 + (racing ? 3 : 0)} cy={85.5 + lift} r="2.2" fill="#FFFFFF" />
        </Look>
      )}
    </Move>
  )

  const shell = (
    <Move by="sway" at={[96, 184]} d={racing ? 1.3 : 3.6} a={racing ? 3 : 1.2}>
      <circle cx="92" cy="138" r="46" fill={coat.accent} />
      {home ? (
        <g>
          {!hatOnShell && (
            <g>
              <path d="M 104 94 v -16 h 15 v 24 Z" fill="#8A5F4E" />
              {[0, 1].map((i) => (
                <Move key={i} by="rise" at={[112, 70]} d={3.4} a={26} delay={i * -1.7}>
                  <circle cx={112 + i * 4} cy="68" r="6.5" fill="#CFC6BA" opacity="0.8" />
                </Move>
              ))}
            </g>
          )}
          <path d="M 62 180 V 150 a 13 13 0 0 1 26 0 V 183 Z" fill="#8A5F4E" />
          <circle cx="82" cy="166" r="2.4" fill="#F2B93B" />
          <circle cx="111" cy="142" r="15" fill="#FFF6E4" />
          <circle cx="111" cy="142" r="11" fill="#FFD66B" />
          <path d="M 111 131 v 22 M 100 142 h 22" stroke="#FFF6E4" strokeWidth="3.5" />
          <path d="M 64 118 Q 76 102 94 101" fill="none" stroke="#FFFFFF" strokeWidth="6" strokeLinecap="round" opacity="0.35" />
        </g>
      ) : (
        <g>
          <path
            d="M 126 140 C 126 116 110 104 91 105 C 71 106 60 122 61 140 C 62 158 76 168 91 167 C 106 166 114 154 113 142 C 112 130 103 123 92 124 C 82 125 77 133 78 141 C 79 148 85 151 91 150"
            fill="none"
            stroke="#FFF6E4"
            strokeWidth="7"
            strokeLinecap="round"
            opacity="0.85"
          />
        </g>
      )}
      {hatOnShell && <Hat id={hat} fit={FIT} />}
      {revving && !hatOnShell && (
        <g>
          <path d="M 58 107 Q 66 90 84 93 Q 98 86 110 97 Q 96 101 88 101 Q 74 101 58 107 Z" fill="#6E9F5B" />
          <Limb d="M 80 92 V 80" color="#6E9F5B" w={3.5} />
          <circle cx="80" cy="77" r="6" fill="#FFFAEF" />
          <circle cx="80" cy="77" r="2.4" fill="#F2B93B" />
        </g>
      )}
    </Move>
  )

  return (
    <g>
      {racing && (
        <g opacity="0.6">
          {[[18, 118, 0], [8, 142, -0.4], [20, 164, -0.8]].map(([x, y, w]) => (
            <Move key={y} by="pass" d={1.2} a={-14} delay={w}>
              <Limb d={`M ${x} ${y} h 18`} color={coat.shade} w={4.5} />
            </Move>
          ))}
          {[70, 140, 200].map((x, i) => (
            <Move key={x} by="pass" d={2.4} a={-44} delay={i * -0.8}>
              <Limb d={`M ${x} 203 h 16`} color={coat.shade} w={4} />
            </Move>
          ))}
        </g>
      )}
      {revving && (
        <g>
          {[0, 1, 2].map((i) => (
            <Move key={i} by="rise" at={[26 - i * 7, 176 - i * 10]} d={0.9} a={14} delay={i * -0.3}>
              <circle cx={30 - i * 8} cy={178 - i * 11} r={7 + i * 1.5} fill="#CFC6BA" />
            </Move>
          ))}
        </g>
      )}

      <g transform={winning ? 'rotate(-13 70 194) translate(0 -9)' : undefined}>
        <Move by={revving ? 'shake' : racing ? 'inch' : 'breathe'} at={[110, 194]} d={revving ? 0.14 : racing ? 1.3 : 3} a={revving ? 1.6 : 2}>
          {[[158, 153, -0.4], [177, 186, 0]].map(([x, topX, w]) => stalk(x, topX, w))}
          <path
            d="M 30 194 C 30 180 48 174 70 174 H 128 C 146 174 145 158 145 144 C 145 124 156 116 169 116 C 184 116 193 128 192 146 C 191 176 176 194 150 194 Z"
            fill={coat.main}
          />
          <path d="M 30 194 C 30 188 38 185 48 184 H 146 C 166 184 178 178 186 168 C 180 185 168 194 150 194 Z" fill={coat.shade} opacity="0.65" />
          {shell}
          <Look depth={2.6}>
            <Cheeks x={[155, 185]} y={147} color={coat.accent} o={0.4} r={5.5} />
            <Mouth kind={petted || winning ? 'open' : revving ? 'worry' : 'smile'} x={170} y={143} s={0.85} ink={ink} />
          </Look>
          <Neck id={neck} x={168} y={162} w={19} />
          {hat === 'glasses' ? (
            <g fill="#FFFFFF" fillOpacity="0.15" stroke="#5B4636" strokeWidth="3">
              <circle cx="153" cy={88 + lift} r="15" />
              <circle cx="186" cy={88 + lift} r="15" />
            </g>
          ) : hat === 'headphones' ? (
            <g>
              <Limb d="M 146 138 C 146 104 191 104 191 138" color="#4A4148" w={5} />
              <rect x="139" y="130" width="12" height="20" rx="6" fill="#E8765A" />
              <rect x="186" y="130" width="12" height="20" rx="6" fill="#E8765A" />
            </g>
          ) : (
            (racing || winning) && (
              <g>
                <path d="M 146 134 Q 168 122 191 133 L 190 126 Q 168 113 149 126 Z" fill={coat.accent} />
                <Move by="sway" at={[148, 130]} d={0.5} a={12}>
                  <path d="M 149 126 L 130 118 L 133 128 L 126 134 L 147 134 Z" fill={coat.accent} />
                </Move>
              </g>
            )
          )}
        </Move>
        {winning && (
          <g>
            {[62, 146].map((x) => (
              <Move key={x} by="spin" at={[x, 196]} d={0.5} a={360}>
                <circle cx={x} cy="196" r="13" fill={INK} />
                <circle cx={x} cy="196" r="5.5" fill="#F2B93B" />
                <path d={`M ${x} 187 V 205`} stroke="#FFF6E4" strokeWidth="2.4" />
              </Move>
            ))}
          </g>
        )}
      </g>

      {mood === 'paused' && !portrait && (
        <Move by="sway" at={[206, 194]} d={2.4} a={5}>
          <Limb d="M 206 194 V 128" color="#C08A58" w={4.5} />
          <path d="M 206 130 Q 194 122 184 130 T 166 130 V 152 Q 176 144 186 152 T 206 152 Z" transform="translate(412 0) scale(-1 1)" fill="#F6C445" />
        </Move>
      )}
      {winning && (
        <Move by="sway" at={[30, 150]} d={0.7} a={9}>
          <Limb d="M 34 156 L 22 86" color="#C08A58" w={4.5} />
          <g transform="rotate(-10 22 86)">
            <Check x={-15} y={84} s={6.2} />
          </g>
        </Move>
      )}
    </g>
  )
}
