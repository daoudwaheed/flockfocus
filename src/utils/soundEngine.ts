import type { AmbientSoundType, CompanionId } from '../types/pomodoro'

class SoundEngine {
  private ctx: AudioContext | null = null
  private enabled = true
  private volume = 0.75

  // Ambient audio nodes
  private ambientType: AmbientSoundType = 'off'
  private ambientGain: GainNode | null = null
  private ambientSource: AudioNode | null = null
  private ambientTimer: number | null = null

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext
      if (!AudioCtx) return null
      this.ctx = new AudioCtx()
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {})
    }
    return this.ctx
  }

  /** Resumes audio that started before the user interacted with the page. */
  public unlock() {
    if (this.ctx?.state === 'suspended') this.ctx.resume().catch(() => {})
  }

  public configure(enabled: boolean, volume: number) {
    this.enabled = enabled
    this.volume = Math.max(0, Math.min(1, volume))
    if (this.ambientGain && this.ctx) {
      const target = this.enabled && this.ambientType !== 'off' ? this.volume * 0.22 : 0
      this.ambientGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.15)
    }
  }

  private playTone(
    freq: number,
    startOffset: number,
    duration: number,
    type: OscillatorType = 'triangle',
    gainPeak = 0.25,
    endFreq?: number
  ) {
    if (!this.enabled) return
    const ctx = this.ensureContext()
    if (!ctx) return

    const now = ctx.currentTime + startOffset
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()

    osc.type = type
    osc.frequency.setValueAtTime(freq, now)
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration)
    }

    const vol = gainPeak * this.volume
    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.linearRampToValueAtTime(vol, now + 0.015)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration)

    osc.connect(gain)
    gain.connect(ctx.destination)

    osc.start(now)
    osc.stop(now + duration + 0.02)
  }

  public playClick() {
    this.playTone(540, 0, 0.06, 'sine', 0.16, 680)
  }

  public playToggle(on: boolean) {
    if (on) {
      this.playTone(460, 0, 0.08, 'triangle', 0.18, 690)
    } else {
      this.playTone(560, 0, 0.08, 'triangle', 0.16, 380)
    }
  }

  public playStartFocus() {
    // Cheerful Duolingo-like upward pop chime
    this.playTone(523.25, 0, 0.14, 'triangle', 0.24) // C5
    this.playTone(659.25, 0.07, 0.16, 'triangle', 0.24) // E5
    this.playTone(783.99, 0.14, 0.28, 'sine', 0.26) // G5
  }

  public playStartBreak() {
    // Warm relaxing chime
    this.playTone(659.25, 0, 0.18, 'sine', 0.2)
    this.playTone(587.33, 0.1, 0.18, 'sine', 0.2)
    this.playTone(783.99, 0.2, 0.32, 'sine', 0.18)
  }

  public playPause() {
    this.playTone(587.33, 0, 0.11, 'sine', 0.2) // D5
    this.playTone(440, 0.08, 0.16, 'sine', 0.18) // A4
  }

  public playResume() {
    this.playTone(440, 0, 0.1, 'sine', 0.2)
    this.playTone(659.25, 0.07, 0.16, 'triangle', 0.22)
  }

  public playCompleteFocus() {
    // Triumphant 4-note Duolingo celebration fanfare!
    const notes = [
      { f: 523.25, t: 0, d: 0.16 }, // C5
      { f: 659.25, t: 0.1, d: 0.16 }, // E5
      { f: 783.99, t: 0.2, d: 0.18 }, // G5
      { f: 1046.5, t: 0.32, d: 0.48 }, // C6
    ]
    for (const n of notes) {
      this.playTone(n.f, n.t, n.d, 'triangle', 0.28)
      this.playTone(n.f * 1.5, n.t + 0.01, n.d * 0.85, 'sine', 0.09)
    }
  }

  public playCompleteBreak() {
    // Crisp friendly ring-ring
    this.playTone(880, 0, 0.2, 'sine', 0.22)
    this.playTone(1046.5, 0.14, 0.28, 'sine', 0.22)
    this.playTone(880, 0.34, 0.22, 'sine', 0.18)
  }

  public playOvertimeNudge() {
    // Cheeky comical double boop
    this.playTone(440, 0, 0.14, 'sawtooth', 0.09, 349.23)
    this.playTone(349.23, 0.16, 0.22, 'triangle', 0.18, 293.66)
  }

  public playDistracted() {
    // Playful wobble slide down
    this.playTone(520, 0, 0.16, 'triangle', 0.2, 340)
    this.playTone(340, 0.14, 0.22, 'sine', 0.18, 260)
  }

  public playPoke() {
    // Bouncy cartoon squish-boing!
    this.playTone(320, 0, 0.12, 'sine', 0.22, 660)
    this.playTone(660, 0.08, 0.1, 'triangle', 0.14, 520)
  }

  public playBaa() {
    // Cute playful rubbery sheep baa-pop!
    this.playTone(370, 0, 0.09, 'triangle', 0.2, 430)
    this.playTone(430, 0.08, 0.13, 'triangle', 0.18, 355)
  }

  public playBark() {
    // Cheerful double puppy yip!
    this.playTone(520, 0, 0.07, 'triangle', 0.2, 740)
    this.playTone(560, 0.11, 0.09, 'triangle', 0.2, 810)
  }

  /** What each companion sounds like when you pet it. */
  public playVoice(who: CompanionId) {
    switch (who) {
      case 'sheep':
        return this.playBaa()
      case 'dog':
        return this.playBark()
      case 'owl':
        this.playTone(340, 0, 0.14, 'sine', 0.24, 300)
        return this.playTone(330, 0.2, 0.3, 'sine', 0.24, 262)
      case 'cat':
        // Starts as a purr, ends as a question
        this.playTone(300, 0, 0.09, 'triangle', 0.14, 360)
        return this.playTone(430, 0.08, 0.16, 'triangle', 0.18, 720)
      case 'frog':
        this.playTone(150, 0, 0.07, 'square', 0.07, 230)
        return this.playTone(170, 0.11, 0.12, 'square', 0.08, 300)
      case 'capybara':
        return this.playTone(196, 0, 0.28, 'sine', 0.28, 220)
      case 'goose':
        this.playTone(340, 0, 0.16, 'sawtooth', 0.09, 290)
        return this.playTone(510, 0.01, 0.13, 'triangle', 0.13, 430)
      case 'snail':
        return this.playTone(190, 0, 0.34, 'triangle', 0.18, 860)
    }
  }

  public playCoin() {
    // Crisp bright golden coin chime
    this.playTone(987.77, 0, 0.07, 'sine', 0.16) // B5
    this.playTone(1318.51, 0.055, 0.18, 'sine', 0.18) // E6
  }

  public playBuy() {
    // Joyful harvest/purchase fanfare
    this.playTone(523.25, 0, 0.1, 'triangle', 0.22)
    this.playTone(659.25, 0.07, 0.1, 'triangle', 0.22)
    this.playTone(783.99, 0.14, 0.12, 'triangle', 0.24)
    this.playTone(1046.5, 0.22, 0.3, 'sine', 0.26)
  }

  public setAmbient(type: AmbientSoundType) {
    if (this.ambientType === type) return
    this.stopAmbient()
    this.ambientType = type
    if (type === 'off' || !this.enabled) return

    const ctx = this.ensureContext()
    if (!ctx) return

    const masterGain = ctx.createGain()
    masterGain.gain.setValueAtTime(0.0001, ctx.currentTime)
    masterGain.gain.linearRampToValueAtTime(this.volume * 0.2, ctx.currentTime + 0.6)
    masterGain.connect(ctx.destination)
    this.ambientGain = masterGain

    if (type === 'rain' || type === 'brown') {
      const bufferSize = ctx.sampleRate * 3
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate)
      const data = buffer.getChannelData(0)

      if (type === 'brown') {
        let lastOut = 0
        for (let i = 0; i < bufferSize; i++) {
          const white = Math.random() * 2 - 1
          data[i] = (lastOut + 0.02 * white) / 1.02
          lastOut = data[i]
          data[i] *= 3.0
        }
      } else {
        // Pink-ish rain noise
        let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0
        for (let i = 0; i < bufferSize; i++) {
          const white = Math.random() * 2 - 1
          b0 = 0.99886 * b0 + white * 0.0555179
          b1 = 0.99332 * b1 + white * 0.0750759
          b2 = 0.96900 * b2 + white * 0.1538520
          b3 = 0.86650 * b3 + white * 0.3104856
          b4 = 0.55000 * b4 + white * 0.5329522
          b5 = -0.7616 * b5 - white * 0.0168980
          data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.08
          b6 = white * 0.115926
        }
      }

      const source = ctx.createBufferSource()
      source.buffer = buffer
      source.loop = true

      const filter = ctx.createBiquadFilter()
      filter.type = 'lowpass'
      filter.frequency.value = type === 'brown' ? 340 : 1200

      source.connect(filter)
      filter.connect(masterGain)
      source.start()
      this.ambientSource = source
    } else if (type === 'lofi') {
      // Gentle dreamy warm pentatonic chimes every few seconds
      const scale = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25]
      const playSoftNote = () => {
        if (!this.ctx || !this.ambientGain || this.ambientType !== 'lofi') return
        const freq = scale[Math.floor(Math.random() * scale.length)]
        const now = this.ctx.currentTime
        const osc = this.ctx.createOscillator()
        const g = this.ctx.createGain()
        osc.type = 'sine'
        osc.frequency.setValueAtTime(freq, now)
        g.gain.setValueAtTime(0.0001, now)
        g.gain.linearRampToValueAtTime(0.18, now + 0.4)
        g.gain.exponentialRampToValueAtTime(0.0001, now + 3.2)
        osc.connect(g)
        g.connect(this.ambientGain)
        osc.start(now)
        osc.stop(now + 3.3)
      }
      playSoftNote()
      this.ambientTimer = window.setInterval(playSoftNote, 2800)
    }
  }

  public stopAmbient() {
    if (this.ambientTimer !== null) {
      clearInterval(this.ambientTimer)
      this.ambientTimer = null
    }
    if (this.ambientSource) {
      try {
        if ('stop' in this.ambientSource && typeof this.ambientSource.stop === 'function') {
          this.ambientSource.stop()
        }
        this.ambientSource.disconnect()
      } catch {
        // already stopped
      }
      this.ambientSource = null
    }
    if (this.ambientGain) {
      try {
        this.ambientGain.disconnect()
      } catch {
        // ignore
      }
      this.ambientGain = null
    }
    this.ambientType = 'off'
  }
}

export const soundEngine = new SoundEngine()
