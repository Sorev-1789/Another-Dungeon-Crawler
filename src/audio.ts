export type SoundName = 'click' | 'card' | 'hit' | 'block' | 'heal' | 'coin' | 'victory' | 'defeat' | 'shuffle';

export class AudioEngine {
  private context: AudioContext | null = null;
  private master: GainNode | null = null;
  private ambientStarted = false;
  muted = localStorage.getItem('adc-muted') === 'true';

  ensure(): void {
    if (this.muted) return;
    if (!this.context) {
      this.context = new AudioContext();
      this.master = this.context.createGain();
      this.master.gain.value = 0.24;
      this.master.connect(this.context.destination);
    }
    if (this.context.state === 'suspended') void this.context.resume();
    this.startAmbient();
  }

  toggle(): boolean {
    this.muted = !this.muted;
    localStorage.setItem('adc-muted', String(this.muted));
    if (!this.muted) {
      this.ensure();
      this.master?.gain.setTargetAtTime(0.24, this.context?.currentTime ?? 0, 0.05);
    } else if (this.master && this.context) {
      this.master.gain.setTargetAtTime(0, this.context.currentTime, 0.05);
    }
    return this.muted;
  }

  play(name: SoundName): void {
    if (this.muted) return;
    this.ensure();
    if (!this.context || !this.master) return;
    const now = this.context.currentTime;
    switch (name) {
      case 'click':
        this.tone(420, 0.06, 'triangle', 0.08, 520, now);
        break;
      case 'card':
        this.tone(260, 0.12, 'sine', 0.12, 620, now);
        this.tone(520, 0.09, 'triangle', 0.06, 780, now + 0.03);
        break;
      case 'hit':
        this.noise(0.16, 0.22, now);
        this.tone(95, 0.18, 'sawtooth', 0.16, 48, now);
        break;
      case 'block':
        this.tone(180, 0.16, 'square', 0.1, 120, now);
        this.tone(360, 0.1, 'triangle', 0.08, 260, now);
        break;
      case 'heal':
        this.tone(440, 0.22, 'sine', 0.1, 660, now);
        this.tone(660, 0.25, 'sine', 0.08, 880, now + 0.08);
        break;
      case 'coin':
        this.tone(880, 0.08, 'square', 0.07, 1320, now);
        this.tone(1320, 0.12, 'sine', 0.06, 1760, now + 0.06);
        break;
      case 'victory':
        [262, 330, 392, 523].forEach((frequency, index) => this.tone(frequency, 0.5, 'triangle', 0.09, frequency * 1.01, now + index * 0.12));
        break;
      case 'defeat':
        [220, 174, 130].forEach((frequency, index) => this.tone(frequency, 0.55, 'sawtooth', 0.08, frequency * 0.7, now + index * 0.18));
        break;
      case 'shuffle':
        this.noise(0.12, 0.08, now);
        break;
    }
  }

  private tone(frequency: number, duration: number, type: OscillatorType, volume: number, endFrequency: number, start: number): void {
    if (!this.context || !this.master) return;
    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, endFrequency), start + duration);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    oscillator.connect(gain);
    gain.connect(this.master);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.02);
  }

  private noise(duration: number, volume: number, start: number): void {
    if (!this.context || !this.master) return;
    const length = Math.floor(this.context.sampleRate * duration);
    const buffer = this.context.createBuffer(1, length, this.context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let index = 0; index < length; index += 1) data[index] = (Math.random() * 2 - 1) * (1 - index / length);
    const source = this.context.createBufferSource();
    const gain = this.context.createGain();
    const filter = this.context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 900;
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    source.buffer = buffer;
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    source.start(start);
  }

  private startAmbient(): void {
    if (this.ambientStarted || !this.context || !this.master) return;
    this.ambientStarted = true;
    const filter = this.context.createBiquadFilter();
    const gain = this.context.createGain();
    filter.type = 'lowpass';
    filter.frequency.value = 180;
    gain.gain.value = 0.035;
    filter.connect(gain);
    gain.connect(this.master);
    [55, 82.5].forEach((frequency) => {
      const oscillator = this.context?.createOscillator();
      if (!oscillator || !this.context) return;
      oscillator.type = 'sine';
      oscillator.frequency.value = frequency;
      oscillator.connect(filter);
      oscillator.start();
    });
  }
}
