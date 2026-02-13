// ═══════════════════════════════════════════════════════════════════
//  Procedural Audio Engine — Web Audio API
// ═══════════════════════════════════════════════════════════════════

import type { PegShape } from './types'

// ── Pentatonic scale for ascending peg hits ──────────────────────

const PEG_NOTES = [
  261.63, 293.66, 329.63, 392.0, 440.0,     // C4 D4 E4 G4 A4
  523.25, 587.33, 659.25, 783.99, 880.0,     // C5 D5 E5 G5 A5
  1046.5, 1174.66, 1318.51, 1567.98, 1760.0, // C6 D6 E6 G6 A6
]

// ── Music Definitions ────────────────────────────────────────────

type DrumHit = 'k' | 's' | 'h' | 'o' | '.'

interface MusicVoice {
  type: OscillatorType
  octave: number
  volume: number
  attack: number
  sustain: number
  release: number
  detuneRange?: number
}

interface MelodyStep {
  freq: number
}

interface MusicTrack {
  name: string
  bpm: number
  beatsPerChord: number
  chords: number[][]
  voices: MusicVoice[]
  arpeggio?: boolean
  arpeggioDelay?: number
  drums?: DrumHit[]
  drumVolume?: number
  melody?: MelodyStep[]
  melodyVoice?: {
    type: OscillatorType
    volume: number
    attack: number
    sustain: number
    release: number
  }
}

const TRACKS: MusicTrack[] = [
  // Track 1: "Crystal Falls" — ambient ethereal pads
  {
    name: 'Crystal Falls',
    bpm: 65,
    beatsPerChord: 4,
    chords: [
      [130.81, 196.0, 261.63],
      [146.83, 220.0, 293.66],
      [110.0, 164.81, 220.0],
      [130.81, 196.0, 246.94],
    ],
    voices: [
      { type: 'sine', octave: 1, volume: 0.4, attack: 1.5, sustain: 1.5, release: 1.5 },
      { type: 'sine', octave: 2, volume: 0.1, attack: 2.0, sustain: 1.0, release: 1.5, detuneRange: 8 },
      { type: 'triangle', octave: 0.5, volume: 0.18, attack: 1.0, sustain: 2.0, release: 1.5 },
    ],
  },
  // Track 2: "Neon Bounce" — driving electronic with beat
  {
    name: 'Neon Bounce',
    bpm: 118,
    beatsPerChord: 4,
    chords: [
      [130.81, 164.81, 196.0],
      [130.81, 164.81, 196.0],
      [174.61, 220.0, 261.63],
      [174.61, 220.0, 261.63],
      [146.83, 174.61, 220.0],
      [146.83, 174.61, 220.0],
      [196.0, 246.94, 293.66],
      [196.0, 246.94, 293.66],
    ],
    voices: [
      { type: 'sine', octave: 0.25, volume: 0.22, attack: 0.01, sustain: 0.3, release: 0.15 },
      { type: 'square', octave: 1, volume: 0.06, attack: 0.01, sustain: 0.08, release: 0.06 },
    ],
    arpeggio: true,
    arpeggioDelay: 55,
    drums: ['k', '.', 'h', '.', 's', '.', 'h', 'h', 'k', 'k', 'h', '.', 's', '.', 'o', '.', 'k', '.', 'h', '.', 's', '.', 'h', 'h', 'k', '.', 'h', 'k', 's', '.', 'o', 'h'] as DrumHit[],
    drumVolume: 0.35,
    melody: [
      { freq: 523.25 }, { freq: 0 }, { freq: 587.33 }, { freq: 0 },
      { freq: 659.25 }, { freq: 0 }, { freq: 587.33 }, { freq: 523.25 },
      { freq: 0 }, { freq: 0 }, { freq: 392.0 }, { freq: 0 },
      { freq: 440.0 }, { freq: 0 }, { freq: 523.25 }, { freq: 0 },
      { freq: 659.25 }, { freq: 0 }, { freq: 698.46 }, { freq: 0 },
      { freq: 783.99 }, { freq: 0 }, { freq: 659.25 }, { freq: 0 },
      { freq: 523.25 }, { freq: 0 }, { freq: 440.0 }, { freq: 0 },
      { freq: 392.0 }, { freq: 0 }, { freq: 349.23 }, { freq: 0 },
    ],
    melodyVoice: {
      type: 'triangle', volume: 0.16, attack: 0.01, sustain: 0.06, release: 0.08,
    },
  },
  // Track 3: "Twilight Drift" — lo-fi chill
  {
    name: 'Twilight Drift',
    bpm: 82,
    beatsPerChord: 4,
    chords: [
      [220.0, 261.63, 329.63],
      [220.0, 261.63, 329.63],
      [196.0, 246.94, 311.13],
      [196.0, 246.94, 311.13],
      [174.61, 220.0, 277.18],
      [174.61, 220.0, 277.18],
      [164.81, 207.65, 261.63],
      [196.0, 246.94, 293.66],
    ],
    voices: [
      { type: 'sine', octave: 1, volume: 0.18, attack: 0.8, sustain: 1.5, release: 1.0, detuneRange: 6 },
      { type: 'triangle', octave: 0.25, volume: 0.18, attack: 0.05, sustain: 0.5, release: 0.3 },
    ],
    drums: ['k', '.', '.', 'h', 's', '.', 'h', '.', '.', '.', 'k', '.', 's', 'h', '.', 'h', 'k', '.', '.', 'h', 's', '.', '.', 'h', '.', 'k', '.', 'h', 's', '.', 'o', '.'] as DrumHit[],
    drumVolume: 0.28,
    melody: [
      { freq: 440.0 }, { freq: 0 }, { freq: 0 }, { freq: 523.25 },
      { freq: 0 }, { freq: 587.33 }, { freq: 0 }, { freq: 0 },
      { freq: 523.25 }, { freq: 0 }, { freq: 440.0 }, { freq: 0 },
      { freq: 392.0 }, { freq: 0 }, { freq: 0 }, { freq: 0 },
      { freq: 349.23 }, { freq: 0 }, { freq: 0 }, { freq: 392.0 },
      { freq: 0 }, { freq: 440.0 }, { freq: 0 }, { freq: 0 },
      { freq: 523.25 }, { freq: 0 }, { freq: 587.33 }, { freq: 0 },
      { freq: 523.25 }, { freq: 0 }, { freq: 0 }, { freq: 0 },
    ],
    melodyVoice: {
      type: 'sine', volume: 0.13, attack: 0.03, sustain: 0.12, release: 0.15,
    },
  },
]

// ── Audio Engine Class ───────────────────────────────────────────

export class AudioEngine {
  ctx: AudioContext | null = null
  masterGain: GainNode | null = null
  musicGain: GainNode | null = null
  sfxGain: GainNode | null = null
  muted = false
  musicOscs: OscillatorNode[] = []
  musicPlaying = false
  currentTrack = 0
  trackName = ''
  private _musicInterval?: number
  private _arpTimeouts: number[] = []
  private _beatTimeouts: number[] = []

  init() {
    if (this.ctx) return
    this.ctx = new AudioContext()
    this.masterGain = this.ctx.createGain()
    this.masterGain.gain.value = 1
    this.masterGain.connect(this.ctx.destination)

    this.sfxGain = this.ctx.createGain()
    this.sfxGain.gain.value = 0.35
    this.sfxGain.connect(this.masterGain)

    this.musicGain = this.ctx.createGain()
    this.musicGain.gain.value = 0.1
    this.musicGain.connect(this.masterGain)
  }

  ensureResumed() {
    if (this.ctx?.state === 'suspended') this.ctx.resume()
  }

  setMuted(m: boolean) {
    this.muted = m
    if (this.masterGain) this.masterGain.gain.value = m ? 0 : 1
  }

  // ── SFX primitives ──

  private tone(freq: number, duration: number, type: OscillatorType = 'sine', volume = 1, detune = 0) {
    if (!this.ctx || !this.sfxGain) return
    const osc = this.ctx.createOscillator()
    const gain = this.ctx.createGain()
    osc.type = type
    osc.frequency.value = freq
    osc.detune.value = detune
    gain.gain.value = volume * 0.5
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration)
    osc.connect(gain)
    gain.connect(this.sfxGain)
    osc.start()
    osc.stop(this.ctx.currentTime + duration)
  }

  private sweep(startFreq: number, endFreq: number, duration: number, type: OscillatorType = 'sine', volume = 0.4) {
    if (!this.ctx || !this.sfxGain) return
    const osc = this.ctx.createOscillator()
    const gain = this.ctx.createGain()
    osc.type = type
    osc.frequency.setValueAtTime(startFreq, this.ctx.currentTime)
    osc.frequency.exponentialRampToValueAtTime(endFreq, this.ctx.currentTime + duration)
    gain.gain.value = volume * 0.5
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration)
    osc.connect(gain)
    gain.connect(this.sfxGain)
    osc.start()
    osc.stop(this.ctx.currentTime + duration + 0.01)
  }

  private noise(duration: number, volume: number, filterFreq: number, filterType: BiquadFilterType = 'bandpass') {
    if (!this.ctx || !this.sfxGain) return
    const bufSize = this.ctx.sampleRate * duration
    const buf = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate)
    const data = buf.getChannelData(0)
    for (let i = 0; i < bufSize; i++) data[i] = Math.random() * 2 - 1
    const src = this.ctx.createBufferSource()
    src.buffer = buf
    const filter = this.ctx.createBiquadFilter()
    filter.type = filterType
    filter.frequency.value = filterFreq
    const gain = this.ctx.createGain()
    gain.gain.value = volume
    gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration)
    src.connect(filter)
    filter.connect(gain)
    gain.connect(this.sfxGain)
    src.start()
    src.stop(this.ctx.currentTime + duration + 0.01)
  }

  // ── Shape-specific hit sounds ──

  pegHit(shape: PegShape, pegType: string, combo: number) {
    this.init()
    this.ensureResumed()
    const noteIdx = Math.min(combo, PEG_NOTES.length - 1)
    const freq = PEG_NOTES[noteIdx]

    switch (shape) {
      case 'bumper':
        // Punchy bass thud + bright ping
        this.sweep(200, 60, 0.15, 'sine', 0.6)
        this.tone(freq * 1.5, 0.12, 'triangle', 0.4)
        break
      case 'spinner':
        // Whooshy metallic
        this.sweep(freq * 2, freq * 0.5, 0.2, 'sawtooth', 0.15)
        this.noise(0.08, 0.15, 3000, 'highpass')
        break
      case 'triangle':
        // Metallic ping
        this.tone(freq * 1.5, 0.2, 'triangle', 0.5)
        this.tone(freq * 3, 0.1, 'sine', 0.15)
        break
      case 'rectangle':
        // Woody thock
        this.tone(freq * 0.8, 0.15, 'square', 0.2)
        this.tone(freq, 0.18, 'triangle', 0.4)
        break
      default:
        // Standard circle peg — clean bell
        this.tone(freq, 0.22, 'triangle', 0.6)
        this.tone(freq * 2, 0.12, 'sine', 0.15)
    }

    // Orange pegs get extra harmonic
    if (pegType === 'orange') {
      this.tone(freq * 1.5, 0.15, 'sine', 0.2, 200)
    }
  }

  launch() {
    this.init()
    this.ensureResumed()
    this.sweep(200, 600, 0.15, 'triangle', 0.3)
    this.sweep(300, 800, 0.12, 'sine', 0.15)
  }

  wallBounce() {
    this.init()
    this.tone(180, 0.06, 'square', 0.12)
  }

  bucketCatch() {
    this.init()
    this.ensureResumed()
    this.tone(523.25, 0.3, 'triangle', 0.5)
    setTimeout(() => this.tone(659.25, 0.35, 'triangle', 0.5), 100)
    setTimeout(() => this.tone(783.99, 0.4, 'sine', 0.35), 200)
  }

  ballLost() {
    this.init()
    this.ensureResumed()
    this.sweep(400, 120, 0.4, 'triangle', 0.3)
    setTimeout(() => this.sweep(250, 80, 0.3, 'sine', 0.18), 150)
  }

  extraBall() {
    this.init()
    this.ensureResumed()
    this.tone(880, 0.12, 'triangle', 0.45)
    setTimeout(() => this.tone(1108.73, 0.12, 'triangle', 0.45), 80)
    setTimeout(() => this.tone(1318.51, 0.18, 'triangle', 0.45), 160)
  }

  feverStart() {
    this.init()
    this.ensureResumed()
    ;[523.25, 659.25, 783.99, 1046.5, 1318.51].forEach((f, i) => {
      setTimeout(() => this.tone(f, 0.3, 'triangle', 0.45), i * 55)
    })
  }

  win() {
    this.init()
    this.ensureResumed()
    const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5, 1318.51]
    notes.forEach((f, i) => {
      setTimeout(() => {
        this.tone(f, 0.35, 'triangle', 0.5)
        this.tone(f * 0.5, 0.35, 'sine', 0.18)
      }, i * 110)
    })
  }

  gameOver() {
    this.init()
    this.ensureResumed()
    ;[392, 349.23, 293.66, 261.63].forEach((f, i) => {
      setTimeout(() => this.tone(f, 0.5, 'triangle', 0.35), i * 200)
    })
  }

  // ── Drum synthesis ──

  private drumHit(hit: DrumHit, vol: number) {
    if (!this.ctx || !this.musicGain || hit === '.') return
    const t = this.ctx.currentTime

    if (hit === 'k') {
      const osc = this.ctx.createOscillator()
      const gain = this.ctx.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(150, t)
      osc.frequency.exponentialRampToValueAtTime(40, t + 0.12)
      gain.gain.setValueAtTime(vol * 0.9, t)
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.2)
      osc.connect(gain)
      gain.connect(this.musicGain!)
      osc.start(t)
      osc.stop(t + 0.22)
      this.musicOscs.push(osc)
    }

    if (hit === 's') {
      const bufSize = this.ctx.sampleRate * 0.08
      const buf = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate)
      const data = buf.getChannelData(0)
      for (let i = 0; i < bufSize; i++) data[i] = Math.random() * 2 - 1
      const noiseSrc = this.ctx.createBufferSource()
      noiseSrc.buffer = buf
      const nGain = this.ctx.createGain()
      nGain.gain.setValueAtTime(vol * 0.55, t)
      nGain.gain.exponentialRampToValueAtTime(0.001, t + 0.08)
      const bp = this.ctx.createBiquadFilter()
      bp.type = 'bandpass'
      bp.frequency.value = 4000
      bp.Q.value = 1.2
      noiseSrc.connect(bp)
      bp.connect(nGain)
      nGain.connect(this.musicGain!)
      noiseSrc.start(t)
      noiseSrc.stop(t + 0.1)
      // body
      const osc = this.ctx.createOscillator()
      const oGain = this.ctx.createGain()
      osc.type = 'triangle'
      osc.frequency.value = 180
      oGain.gain.setValueAtTime(vol * 0.35, t)
      oGain.gain.exponentialRampToValueAtTime(0.001, t + 0.06)
      osc.connect(oGain)
      oGain.connect(this.musicGain!)
      osc.start(t)
      osc.stop(t + 0.08)
      this.musicOscs.push(osc)
    }

    if (hit === 'h' || hit === 'o') {
      const dur = hit === 'h' ? 0.04 : 0.12
      const bufSize = this.ctx.sampleRate * (dur + 0.02)
      const buf = this.ctx.createBuffer(1, bufSize, this.ctx.sampleRate)
      const data = buf.getChannelData(0)
      for (let i = 0; i < bufSize; i++) data[i] = Math.random() * 2 - 1
      const noiseSrc = this.ctx.createBufferSource()
      noiseSrc.buffer = buf
      const nGain = this.ctx.createGain()
      nGain.gain.setValueAtTime(vol * 0.3, t)
      nGain.gain.exponentialRampToValueAtTime(0.001, t + dur)
      const hp = this.ctx.createBiquadFilter()
      hp.type = 'highpass'
      hp.frequency.value = 7000
      noiseSrc.connect(hp)
      hp.connect(nGain)
      nGain.connect(this.musicGain!)
      noiseSrc.start(t)
      noiseSrc.stop(t + dur + 0.02)
    }
  }

  private melodyNote(freq: number, voice: MusicTrack['melodyVoice']) {
    if (!this.ctx || !this.musicGain || !voice || freq <= 0) return
    const osc = this.ctx.createOscillator()
    const gain = this.ctx.createGain()
    osc.type = voice.type
    osc.frequency.value = freq
    const t0 = this.ctx.currentTime
    gain.gain.setValueAtTime(0, t0)
    gain.gain.linearRampToValueAtTime(voice.volume, t0 + voice.attack)
    gain.gain.linearRampToValueAtTime(voice.volume * 0.7, t0 + voice.attack + voice.sustain)
    gain.gain.linearRampToValueAtTime(0, t0 + voice.attack + voice.sustain + voice.release)
    osc.connect(gain)
    gain.connect(this.musicGain!)
    const dur = voice.attack + voice.sustain + voice.release
    osc.start(t0)
    osc.stop(t0 + dur + 0.02)
    this.musicOscs.push(osc)
  }

  // ── Background Music System ──

  startMusic(trackIdx?: number) {
    this.init()
    this.ensureResumed()
    if (this.musicPlaying || !this.ctx || !this.musicGain) return
    this.musicPlaying = true

    if (trackIdx !== undefined) this.currentTrack = trackIdx % TRACKS.length
    const track = TRACKS[this.currentTrack]
    this.trackName = track.name

    const beatMs = (60 / track.bpm) * 1000
    const chordMs = beatMs * track.beatsPerChord
    let chordIdx = 0

    const drumSteps = track.drums?.length || 0
    const melodySteps = track.melody?.length || 0
    const stepsPerChord = Math.max(drumSteps, melodySteps, 1)
    const stepMs = (chordMs * track.chords.length) / stepsPerChord
    let globalStep = 0

    const playChord = () => {
      if (!this.ctx || !this.musicGain || !this.musicPlaying) return
      this.musicOscs.forEach((o) => { try { o.stop() } catch { /* */ } })
      this.musicOscs = []
      this._arpTimeouts.forEach((t) => clearTimeout(t))
      this._arpTimeouts = []

      const chord = track.chords[chordIdx % track.chords.length]
      chordIdx++
      const totalDuration = chordMs / 1000

      for (const voice of track.voices) {
        chord.forEach((baseFreq, noteIdx) => {
          const delay = track.arpeggio ? noteIdx * (track.arpeggioDelay || 100) : 0
          const scheduleNote = () => {
            if (!this.ctx || !this.musicGain) return
            const freq = baseFreq * voice.octave
            const osc = this.ctx.createOscillator()
            const gain = this.ctx.createGain()
            osc.type = voice.type
            osc.frequency.value = freq
            if (voice.detuneRange) osc.detune.value = (Math.random() - 0.5) * voice.detuneRange * 2
            const t0 = this.ctx.currentTime
            const noteDur = Math.min(voice.attack + voice.sustain + voice.release, totalDuration + 0.5)
            gain.gain.setValueAtTime(0, t0)
            gain.gain.linearRampToValueAtTime(voice.volume, t0 + voice.attack)
            gain.gain.linearRampToValueAtTime(voice.volume * 0.7, t0 + voice.attack + voice.sustain)
            gain.gain.linearRampToValueAtTime(0, t0 + voice.attack + voice.sustain + voice.release)
            osc.connect(gain)
            gain.connect(this.musicGain!)
            osc.start()
            osc.stop(t0 + noteDur + 0.05)
            this.musicOscs.push(osc)
          }
          if (delay > 0) {
            this._arpTimeouts.push(window.setTimeout(scheduleNote, delay))
          } else {
            scheduleNote()
          }
        })
      }
    }

    let stepInterval: number | undefined
    if (drumSteps > 0 || melodySteps > 0) {
      const playStep = () => {
        if (!this.musicPlaying) return
        const drumVol = track.drumVolume ?? 0.35
        if (track.drums && track.drums.length > 0) {
          this.drumHit(track.drums[globalStep % track.drums.length], drumVol)
        }
        if (track.melody && track.melody.length > 0) {
          const step = track.melody[globalStep % track.melody.length]
          if (step.freq > 0) this.melodyNote(step.freq, track.melodyVoice)
        }
        globalStep++
      }
      playStep()
      stepInterval = window.setInterval(playStep, stepMs)
      this._beatTimeouts.push(stepInterval)
    }

    playChord()
    this._musicInterval = window.setInterval(playChord, chordMs)
  }

  stopMusic() {
    this.musicPlaying = false
    if (this._musicInterval) { clearInterval(this._musicInterval); this._musicInterval = undefined }
    this._arpTimeouts.forEach((t) => clearTimeout(t))
    this._arpTimeouts = []
    this._beatTimeouts.forEach((t) => clearInterval(t))
    this._beatTimeouts = []
    this.musicOscs.forEach((o) => { try { o.stop() } catch { /* */ } })
    this.musicOscs = []
  }

  nextTrack() {
    this.currentTrack = (this.currentTrack + 1) % TRACKS.length
  }

  getTrackName(): string { return this.trackName || TRACKS[this.currentTrack].name }
  getTrackCount(): number { return TRACKS.length }
  getTrackIndex(): number { return this.currentTrack }
  getAllTrackNames(): string[] { return TRACKS.map((t) => t.name) }

  destroy() {
    this.stopMusic()
    if (this.ctx) { this.ctx.close(); this.ctx = null }
  }
}
