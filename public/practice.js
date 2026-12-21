(function () {
    const proto = FretboardVisualizer.prototype;
    const original = {
        updateFretboardDisplayText: proto.updateFretboardDisplayText,
        updateFretboardDisplay: proto.updateFretboardDisplay,
        setFretWindow: proto.setFretWindow,
        resetNotes: proto.resetNotes,
        getControlGroupSummary: proto.getControlGroupSummary,
        applyRememberedPlaybackSettings: proto.applyRememberedPlaybackSettings,
        applyRememberedOverlaySettings: proto.applyRememberedOverlaySettings,
        persistPlaybackSettingsIfEnabled: proto.persistPlaybackSettingsIfEnabled,
        getCurrentPlaybackSettingValue: proto.getCurrentPlaybackSettingValue,
        setScale: proto.setScale,
        updateCustomScale: proto.updateCustomScale,
        updateViewTitle: proto.updateViewTitle,
        updateNotationBasedOnKey: proto.updateNotationBasedOnKey,
        setInstrument: proto.setInstrument,
        generateScaleNoteSequence: proto.generateScaleNoteSequence
    };

    const METER_OPTIONS = ['4/4', '3/4', '6/8'];
    const DRUM_KITS = ['Studio', 'Room', 'Brush'];
    const createDrumRoomImpulse = (ctx) => {
        const seconds = 0.85;
        const length = Math.max(1, Math.floor(ctx.sampleRate * seconds));
        const buffer = ctx.createBuffer(2, length, ctx.sampleRate);
        for (let channel = 0; channel < 2; channel++) {
            const data = buffer.getChannelData(channel);
            for (let i = 0; i < length; i++) {
                const t = i / length;
                const envelope = Math.pow(1 - t, channel === 0 ? 2.6 : 2.9);
                data[i] = (Math.random() * 2 - 1) * envelope * (i < 32 ? i / 32 : 1);
            }
        }
        return buffer;
    };
    const DRUM_PRESETS = [
        { id: 'rock', label: 'Rock' },
        { id: 'funk', label: 'Funk' },
        { id: 'ballad', label: 'Ballad' }
    ];
    const CHANGE_RATES = [
        { id: 'double', label: '2 bars' },
        { id: 'bar', label: 'Bar' },
        { id: 'half', label: 'Half' },
        { id: 'beat', label: 'Beat' }
    ];
    const BACKING_STYLES = [
        { id: 'chords', label: 'Chords' },
        { id: 'drone', label: 'Drone' },
        { id: 'vamp', label: 'Vamp' },
        { id: 'off', label: 'Off' }
    ];
    const BACKING_MODES = [
        { id: 'off', label: 'Off' },
        { id: 'drone', label: 'Drone' },
        { id: 'vamp', label: 'Vamp' },
        { id: 'chords', label: 'Chords' }
    ];
    const BACKING_VOICES = [
        { id: 'pad', label: 'Pad' },
        { id: 'organ', label: 'Organ' },
        { id: 'strings', label: 'Strings' },
        { id: 'piano', label: 'Piano' },
        { id: 'guitar', label: 'Guitar' }
    ];
    const BASS_MODES = [
        { id: 'root', label: 'Bass' },
        { id: 'pulse', label: 'Pulse' },
        { id: 'off', label: 'No bass' }
    ];
    const GUITAR_VOICES = [
        { id: 'acoustic', label: 'Acoustic' },
        { id: 'nylon', label: 'Nylon' },
        { id: 'electric', label: 'Electric' },
        { id: 'crunch', label: 'Crunch' }
    ];
    const MAP_VIEWS = [
        { id: 'sharps', label: '♯' },
        { id: 'flats', label: '♭' },
        { id: 'degrees', label: 'Degrees' },
        { id: 'caged', label: 'CAGED' },
        { id: '3nps', label: '3nps' }
    ];

    function clamp(value, min, max) {
        return Math.max(min, Math.min(max, value));
    }

    proto.setupPracticeFeatures = function () {
        if (!this.settings.playbackMemory) this.settings.playbackMemory = {};
        if (this.settings.playbackMemory.meter === undefined) this.settings.playbackMemory.meter = true;
        if (this.settings.playbackMemory.fretRange === undefined) this.settings.playbackMemory.fretRange = false;
        if (this.settings.playbackMemory.marks === undefined) this.settings.playbackMemory.marks = false;
        this.settings.volumes = {
            click: this.settings.volumes?.click ?? 0.32,
            instrument: this.settings.volumes?.instrument ?? 0.72,
            drums: this.settings.volumes?.drums ?? 0.55,
            backing: this.settings.volumes?.backing ?? 0.42,
            bass: this.settings.volumes?.bass ?? 0.58
        };
        this.backingVoice = BACKING_VOICES.some((item) => item.id === this.settings.backingVoice)
            ? this.settings.backingVoice
            : 'pad';
        this.bassMode = BASS_MODES.some((item) => item.id === this.settings.bassMode)
            ? this.settings.bassMode
            : 'root';
        this.guitarVoice = GUITAR_VOICES.some((item) => item.id === this.settings.guitarVoice)
            ? this.settings.guitarVoice
            : 'acoustic';

        this.meter = this.getRememberedPlaybackValue('meter', '4/4');
        if (!METER_OPTIONS.includes(this.meter)) this.meter = '4/4';
        this.volumes = { ...this.settings.volumes };
        this.audioBus = null;
        this.pluckCache = new Map();
        this.transport = {
            running: false,
            interval: null,
            nextTime: 0,
            step: 0,
            musicStep: 0,
            countInSteps: 0,
            playNotes: false,
            playbackSource: 'scale'
        };
        this.drums = {
            enabled: false,
            kit: this.settings.drumKit || 'Studio',
            preset: DRUM_PRESETS.some((item) => item.id === this.settings.drumPreset) ? this.settings.drumPreset : 'rock',
            steps: this.getStoredDrumStepCount(),
            mute: { kick: false, snare: false, hat: false, open: false },
            pattern: this.cloneDrumPattern(this.getDrumPreset(DRUM_PRESETS.some((item) => item.id === this.settings.drumPreset) ? this.settings.drumPreset : 'rock'))
        };
        this.progression = {
            text: '',
            chords: [],
            style: null,
            rate: 'bar',
            totalBeats: 0,
            backing: 'off',
            backingStyle: 'chords',
            enabled: false,
            index: 0,
            savedOverlay: null,
            savedRoot: null,
            step: 0,
            waitingForDownbeat: false
        };
        this.harmonyVoices = [];
        this.bassVoices = [];
        this.mapMode = 'off';
        this.boxEnabled = false;
        this.boxIndex = 0;
        this.npsIndex = 0;
        this.fingeringPositions = [];
        this.pathStepIndex = 0;
        this.playbackPath = [];
        this.previewPath = [];
        this.savedCustomScales = Array.isArray(this.settings.savedCustomScales) ? this.settings.savedCustomScales : [];
        this.scalePlayer.countInBeats = this.getBeatsPerBar();

        this.bindPracticeControls();
        this.applyRememberedPracticeView();
        this.renderDrumGrid();
        this.syncPracticeControls();
        this.renderSavedCustomScales();
        this.refreshSequencePreview();
        this.applyMapLabels();
    };

    proto.getBeatsPerBar = function () {
        if (this.meter === '3/4') return 3;
        if (this.meter === '6/8') return 6;
        return 4;
    };

    proto.getDefaultDrumStepCount = function (meter = this.meter) {
        return meter === '4/4' ? 16 : 12;
    };

    proto.getNativeDrumStepCount = function (meter = this.meter) {
        return meter === '4/4' ? 16 : 12;
    };

    proto.getStoredDrumStepCount = function () {
        const stored = parseInt(this.settings?.drumSteps, 10);
        if (Number.isFinite(stored)) return clamp(stored, 1, 16);
        return this.getDefaultDrumStepCount();
    };

    proto.getDrumStepCount = function () {
        const raw = this.drums && this.drums.steps != null ? this.drums.steps : this.getStoredDrumStepCount();
        const parsed = parseInt(raw, 10);
        return clamp(Number.isFinite(parsed) ? parsed : this.getDefaultDrumStepCount(), 1, 16);
    };

    proto.getStepsPerBeat = function () {
        const triplet = this.notesPerBeat === 3 || this.notesPerBeat === 6;
        if (this.meter === '6/8') return triplet ? 4 : 2;
        return triplet ? 12 : 4;
    };

    proto.getTransportStepDuration = function () {
        return (60 / this.metronome.tempo) / this.getStepsPerBeat();
    };

    proto.ensureAudioContext = function () {
        if (!this.scalePlayer.audioContext) {
            this.scalePlayer.audioContext = new (window.AudioContext || window.webkitAudioContext)();
        }
        this.metronome.audioContext = this.scalePlayer.audioContext;
        if (this.scalePlayer.audioContext.state === 'suspended') {
            this.scalePlayer.audioContext.resume();
        }
        this.ensureAudioBus();
        return this.scalePlayer.audioContext;
    };

    proto.ensureAudioBus = function () {
        const ctx = this.scalePlayer.audioContext;
        if (!ctx) return null;
        if (this.audioBus && this.audioBus.context === ctx) return this.audioBus;
        const clickGain = ctx.createGain();
        const instrumentGain = ctx.createGain();
        const drumsGain = ctx.createGain();
        const backingGain = ctx.createGain();
        const bassGain = ctx.createGain();
        const drumTone = ctx.createBiquadFilter();
        const drumDry = ctx.createGain();
        const drumRoomSend = ctx.createGain();
        const drumRoom = ctx.createConvolver();
        const drumWet = ctx.createGain();
        drumTone.type = 'lowpass';
        drumTone.frequency.value = 16000;
        drumTone.Q.value = 0.7;
        drumRoom.buffer = createDrumRoomImpulse(ctx);
        drumRoom.normalize = true;
        clickGain.connect(ctx.destination);
        instrumentGain.connect(ctx.destination);
        drumsGain.connect(drumTone);
        drumTone.connect(drumDry);
        drumDry.connect(ctx.destination);
        drumsGain.connect(drumRoomSend);
        drumRoomSend.connect(drumRoom);
        drumRoom.connect(drumWet);
        drumWet.connect(ctx.destination);
        backingGain.connect(ctx.destination);
        bassGain.connect(ctx.destination);
        this.audioBus = {
            context: ctx,
            clickGain,
            instrumentGain,
            drumsGain,
            drumTone,
            drumDry,
            drumRoomSend,
            drumRoom,
            drumWet,
            backingGain,
            bassGain
        };
        this.applyVolumes();
        this.updateDrumKitTone();
        return this.audioBus;
    };

    proto.applyVolumes = function () {
        if (!this.audioBus || !this.volumes) return;
        this.audioBus.clickGain.gain.value = this.volumes.click;
        this.audioBus.instrumentGain.gain.value = this.volumes.instrument;
        this.audioBus.drumsGain.gain.value = this.volumes.drums;
        this.audioBus.backingGain.gain.value = this.volumes.backing ?? 0.42;
        this.audioBus.bassGain.gain.value = this.volumes.bass ?? 0.58;
        this.metronome.clickVolume = 1;
    };

    proto.isGuitarInstrument = function (instrument = this.currentInstrument) {
        return instrument === '6string'
            || String(instrument || '').startsWith('6string-')
            || instrument === 'baritone-6string'
            || instrument === '7string'
            || instrument === '8string';
    };

    proto.getGuitarVoiceProfile = function (voice = this.guitarVoice, backing = false) {
        const hold = backing ? 0.7 : 0;
        if (voice === 'nylon') {
            return {
                duration: 2.05 + hold,
                decay: 0.9976,
                brightness: 0.42,
                damping: 0.58,
                pick: 0.28,
                stiffness: 0.04,
                tone: 2300,
                toneDecay: 0.16,
                q: 0.65,
                attack: 0.007,
                highpass: 68,
                body: [
                    { f: 155, q: 0.8, g: 5.4 },
                    { f: 310, q: 1.0, g: 2.2 },
                    { f: 1800, q: 0.8, g: -1.4 }
                ],
                drive: 0,
                seedTag: 'nylon'
            };
        }
        if (voice === 'electric') {
            return {
                duration: 1.9 + hold,
                decay: 0.9973,
                brightness: 0.68,
                damping: 0.3,
                pick: 0.12,
                stiffness: 0.1,
                tone: 3800,
                toneDecay: 0.1,
                q: 0.8,
                attack: 0.003,
                highpass: 92,
                cabinet: 4700,
                body: [
                    { f: 240, q: 0.9, g: 1.8 },
                    { f: 920, q: 0.85, g: 3.6 },
                    { f: 1850, q: 0.9, g: 2.4 }
                ],
                drive: 0,
                seedTag: 'electric'
            };
        }
        if (voice === 'crunch') {
            return {
                duration: 1.7 + hold,
                decay: 0.9969,
                brightness: 0.8,
                damping: 0.26,
                pick: 0.1,
                stiffness: 0.12,
                tone: 3300,
                toneDecay: 0.08,
                q: 0.9,
                attack: 0.0025,
                highpass: 100,
                cabinet: 4300,
                body: [
                    { f: 180, q: 0.9, g: 1.2 },
                    { f: 780, q: 0.8, g: 3.2 },
                    { f: 2100, q: 0.9, g: 2.8 }
                ],
                drive: 2.6,
                seedTag: 'crunch'
            };
        }
        return {
            duration: 1.8 + hold,
            decay: 0.9971,
            brightness: 0.74,
            damping: 0.36,
            pick: 0.18,
            stiffness: 0.08,
            tone: 4100,
            toneDecay: 0.12,
            q: 0.72,
            attack: 0.0035,
            highpass: 74,
            body: [
                { f: 112, q: 1.05, g: 4.6 },
                { f: 214, q: 0.9, g: 3.1 },
                { f: 390, q: 1.15, g: -1.6 },
                { f: 2700, q: 0.8, g: 1.7 }
            ],
            drive: 0,
            seedTag: 'acoustic'
        };
    };

    proto.getPluckProfile = function () {
        const instrument = this.currentInstrument;
        if (this.isGuitarInstrument(instrument)) return this.getGuitarVoiceProfile();
        if (instrument === 'oud-arabic' || instrument === 'oud-turkish') {
            return this.getGuitarVoiceProfile('nylon');
        }
        if (instrument === 'bass' || instrument === '5stringbass' || instrument === '6stringbass') {
            return {
                duration: 1.7, decay: 0.9968, brightness: 0.42, damping: 0.62, pick: 0.22, stiffness: 0.03,
                tone: 1200, toneDecay: 0.14, q: 0.7, attack: 0.006, highpass: 38,
                body: [{ f: 70, q: 0.8, g: 4.2 }, { f: 140, q: 0.9, g: 2.4 }], seedTag: 'bass'
            };
        }
        if (instrument === 'banjo5' || instrument === 'tenor-banjo') {
            return {
                duration: 0.62, decay: 0.987, brightness: 0.95, damping: 0.18, pick: 0.08, stiffness: 0.16,
                tone: 4600, toneDecay: 0.06, q: 1.1, attack: 0.002, highpass: 140,
                body: [{ f: 480, q: 1.1, g: 2.4 }, { f: 2400, q: 0.9, g: 2.8 }], seedTag: 'banjo'
            };
        }
        if (instrument === 'mandolin' || instrument === 'mandola' || instrument === 'mandocello' || instrument === 'irish-bouzouki') {
            return {
                duration: 0.7, decay: 0.989, brightness: 0.9, damping: 0.22, pick: 0.1, stiffness: 0.14,
                tone: 4000, toneDecay: 0.07, q: 1.0, attack: 0.002, highpass: 120,
                body: [{ f: 360, q: 1.0, g: 1.8 }, { f: 2100, q: 0.85, g: 2.2 }], seedTag: 'mandolin'
            };
        }
        if (instrument === 'ukulele' || instrument === 'baritone-ukulele' || instrument === 'guitalele') {
            return {
                duration: 1.05, decay: 0.994, brightness: 0.76, damping: 0.4, pick: 0.2, stiffness: 0.07,
                tone: 3400, toneDecay: 0.1, q: 0.75, attack: 0.004, highpass: 90,
                body: [{ f: 180, q: 0.9, g: 2.6 }, { f: 420, q: 1.0, g: 1.4 }], seedTag: 'ukulele'
            };
        }
        if (instrument === 'dulcimer') {
            return {
                duration: 1.15, decay: 0.9945, brightness: 0.68, damping: 0.44, pick: 0.16, stiffness: 0.06,
                tone: 3000, toneDecay: 0.11, q: 0.8, attack: 0.004, highpass: 80,
                body: [{ f: 160, q: 0.9, g: 2.8 }, { f: 520, q: 1.0, g: 1.2 }], seedTag: 'dulcimer'
            };
        }
        return this.getGuitarVoiceProfile('acoustic');
    };

    proto.hashString = function (value) {
        let hash = 2166136261;
        const text = String(value);
        for (let i = 0; i < text.length; i++) {
            hash ^= text.charCodeAt(i);
            hash = Math.imul(hash, 16777619);
        }
        return hash >>> 0;
    };

    proto.createNoise = function (seed) {
        let state = seed >>> 0;
        return function () {
            state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
            return (state / 4294967296) * 2 - 1;
        };
    };

    proto.createPluckBuffer = function (frequency, profile) {
        const cacheKey = [
            frequency.toFixed(2),
            profile.duration,
            profile.decay,
            profile.brightness,
            profile.damping || 0,
            profile.pick || 0,
            profile.stiffness || 0,
            profile.seedTag || ''
        ].join(':');
        if (this.pluckCache?.has(cacheKey)) return this.pluckCache.get(cacheKey);
        const ctx = this.ensureAudioContext();
        const sampleRate = ctx.sampleRate;
        const period = sampleRate / Math.max(40, frequency);
        const lineSize = Math.max(8, Math.ceil(period) + 4);
        const excitationLength = Math.max(2, Math.round(period));
        const length = Math.max(lineSize + 1, Math.floor(sampleRate * profile.duration));
        const buffer = ctx.createBuffer(1, length, sampleRate);
        const data = buffer.getChannelData(0);
        const delayLine = new Float32Array(lineSize);
        const noise = this.createNoise(this.hashString(cacheKey));
        const brightness = clamp(profile.brightness == null ? 0.7 : profile.brightness, 0.12, 0.98);
        let previous = 0;
        let mean = 0;
        for (let i = 0; i < excitationLength; i++) {
            previous = previous * (1 - brightness) + noise() * brightness;
            delayLine[i] = previous;
            mean += previous;
        }
        mean /= excitationLength;
        for (let i = 0; i < excitationLength; i++) delayLine[i] -= mean;
        const pickDelay = Math.max(1, Math.min(excitationLength - 1, Math.round(excitationLength * (profile.pick || 0.16))));
        for (let i = excitationLength - 1; i >= pickDelay; i--) {
            delayLine[i] -= 0.68 * delayLine[i - pickDelay];
        }
        const decay = clamp((profile.decay || 0.996) - Math.max(0, frequency - 220) / 190000, 0.984, 0.9994);
        const damping = clamp(profile.damping == null ? 0.4 : profile.damping, 0.05, 0.85);
        const stiffness = clamp(profile.stiffness || 0, 0, 0.35);
        let write = 0;
        let lowpass = 0;
        let allpass = 0;
        for (let i = 0; i < length; i++) {
            let readPos = write - period;
            while (readPos < 0) readPos += lineSize;
            const index = Math.floor(readPos);
            const frac = readPos - index;
            const next = (index + 1) % lineSize;
            const sample = delayLine[index] * (1 - frac) + delayLine[next] * frac;
            data[i] = sample;
            lowpass = lowpass * damping + sample * (1 - damping);
            let output = lowpass * decay;
            if (stiffness) {
                const dispersed = -stiffness * output + allpass;
                allpass = output + stiffness * dispersed;
                output = dispersed;
            }
            delayLine[write] = output;
            write = (write + 1) % lineSize;
        }
        let peak = 0.0001;
        for (let i = 0; i < length; i++) peak = Math.max(peak, Math.abs(data[i]));
        const scale = 0.86 / peak;
        for (let i = 0; i < length; i++) data[i] *= scale;
        const fade = Math.min(length, Math.floor(sampleRate * 0.04));
        for (let i = 0; i < fade; i++) {
            data[length - 1 - i] *= i / fade;
        }
        if (this.pluckCache) {
            if (this.pluckCache.size > 64) this.pluckCache.clear();
            this.pluckCache.set(cacheKey, buffer);
        }
        return buffer;
    };

    proto.getDriveCurve = function (amount) {
        if (!this.driveCurves) this.driveCurves = new Map();
        const key = Number(amount || 0).toFixed(2);
        if (this.driveCurves.has(key)) return this.driveCurves.get(key);
        const size = 1024;
        const curve = new Float32Array(size);
        const drive = Math.max(1, amount || 1);
        const norm = Math.tanh(drive);
        for (let i = 0; i < size; i++) {
            const x = (i * 2) / (size - 1) - 1;
            curve[i] = Math.tanh(x * drive) / norm;
        }
        this.driveCurves.set(key, curve);
        return curve;
    };

    proto.playPluck = function (frequency, time, destination, profile, peak) {
        const ctx = this.ensureAudioContext();
        const startAt = Math.max(time || ctx.currentTime, ctx.currentTime);
        const source = ctx.createBufferSource();
        source.buffer = this.createPluckBuffer(frequency, profile);
        let node = source;
        if (profile.drive) {
            const shaper = ctx.createWaveShaper();
            shaper.curve = this.getDriveCurve(profile.drive);
            shaper.oversample = '2x';
            node.connect(shaper);
            node = shaper;
        }
        if (profile.highpass) {
            const highpass = ctx.createBiquadFilter();
            highpass.type = 'highpass';
            highpass.frequency.value = profile.highpass;
            highpass.Q.value = 0.7;
            node.connect(highpass);
            node = highpass;
        }
        (profile.body || []).forEach((band) => {
            const eq = ctx.createBiquadFilter();
            eq.type = band.type || 'peaking';
            eq.frequency.value = band.f;
            eq.Q.value = band.q || 1;
            eq.gain.value = band.g || 0;
            node.connect(eq);
            node = eq;
        });
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.Q.value = profile.q || 0.75;
        const openTone = Math.min(12000, (profile.tone || 2800) * 1.4);
        filter.frequency.setValueAtTime(openTone, startAt);
        filter.frequency.exponentialRampToValueAtTime(Math.max(380, profile.tone || 2800), startAt + (profile.toneDecay || 0.11));
        if (profile.cabinet) {
            const cabinet = ctx.createBiquadFilter();
            cabinet.type = 'lowpass';
            cabinet.frequency.value = profile.cabinet;
            cabinet.Q.value = 0.7;
            node.connect(filter);
            filter.connect(cabinet);
            node = cabinet;
        } else {
            node.connect(filter);
            node = filter;
        }
        const gain = ctx.createGain();
        const level = peak == null ? 0.78 : peak;
        gain.gain.setValueAtTime(0.0001, startAt);
        gain.gain.exponentialRampToValueAtTime(level, startAt + (profile.attack || 0.004));
        gain.gain.exponentialRampToValueAtTime(0.0001, startAt + profile.duration);
        node.connect(gain);
        gain.connect(destination);
        source.start(startAt);
        source.stop(startAt + profile.duration + 0.03);
        return { gain, nodes: [source] };
    };

    proto.playNote = function (noteWithOctave, time, destination, options) {
        const bus = this.ensureAudioBus();
        const profile = options?.profile || this.getPluckProfile();
        const frequency = this.getNoteFrequency(noteWithOctave);
        return this.playPluck(
            frequency,
            time,
            destination || options?.destination || bus.instrumentGain,
            profile,
            options?.peak
        );
    };

    proto.getChordHoldDuration = function (chordInfo) {
        const beats = chordInfo?.beats || this.getBeatsPerBar();
        const seconds = (60 / Math.max(40, this.metronome.tempo || 120)) * beats;
        return Math.max(0.22, seconds + Math.min(0.22, seconds * 0.12));
    };

    proto.midiFrequency = function (midi) {
        return this.getNoteFrequency(this.midiToSharpNote(midi));
    };

    proto.trackVoice = function (list, voice) {
        if (!Array.isArray(list) || !voice) return;
        list.push(voice);
    };

    proto.releaseVoiceList = function (list, time, fade) {
        if (!Array.isArray(list) || !list.length) return;
        const ctx = this.ensureAudioContext();
        const when = time === undefined ? ctx.currentTime : time;
        const release = fade || 0.14;
        list.forEach((voice) => {
            const gain = voice.gain;
            if (gain) {
                try {
                    gain.gain.cancelScheduledValues(when);
                    const current = Math.max(0.0001, gain.gain.value || 0.0001);
                    gain.gain.setValueAtTime(current, when);
                    gain.gain.exponentialRampToValueAtTime(0.0001, when + release);
                } catch (error) {
                    /* voice already ended */
                }
            }
            (voice.nodes || []).forEach((node) => {
                try {
                    node.stop(when + release + 0.03);
                } catch (error) {
                    /* already stopped */
                }
            });
        });
        list.length = 0;
    };

    proto.stopBackingVoices = function (time) {
        this.releaseVoiceList(this.harmonyVoices, time, 0.12);
        this.releaseVoiceList(this.bassVoices, time, 0.1);
    };

    proto.isProgressionEnabled = function () {
        return !!this.progression?.enabled;
    };

    proto.hasHarmonicBacking = function () {
        return this.isProgressionEnabled() && ['chords', 'drone', 'vamp'].includes(this.progression.backing);
    };

    proto.playSustainedVoice = function (frequency, time, duration, destination, spec, list) {
        const ctx = this.ensureAudioContext();
        const startAt = Math.max(time, ctx.currentTime);
        const hold = Math.max(0.35, duration);
        const endAt = startAt + hold;
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();
        filter.type = 'lowpass';
        filter.Q.value = spec.q || 0.7;
        if (spec.sweep) {
            filter.frequency.setValueAtTime(Math.max(240, spec.cutoff * 0.5), startAt);
            filter.frequency.linearRampToValueAtTime(spec.cutoff, startAt + Math.min(0.42, hold * 0.28));
        } else {
            filter.frequency.value = spec.cutoff;
        }
        const nodes = (spec.partials || []).map((partial) => {
            const osc = ctx.createOscillator();
            const partialGain = ctx.createGain();
            osc.type = partial.type || 'sine';
            osc.frequency.value = frequency * (partial.ratio || 1);
            if (partial.detune) osc.detune.value = partial.detune;
            partialGain.gain.value = partial.gain == null ? 1 : partial.gain;
            osc.connect(partialGain);
            partialGain.connect(filter);
            osc.start(startAt);
            osc.stop(endAt + 0.05);
            return osc;
        });
        const peak = spec.peak || 0.16;
        const attack = Math.min(spec.attack || 0.08, hold * 0.35);
        const release = Math.min(spec.release || 0.22, hold * 0.4);
        gain.gain.setValueAtTime(0.0001, startAt);
        gain.gain.exponentialRampToValueAtTime(peak, startAt + attack);
        if (spec.decay) {
            const decayAt = Math.min(startAt + attack + spec.decay, endAt - release);
            gain.gain.exponentialRampToValueAtTime(Math.max(0.0001, peak * (spec.sustainLevel || 0.42)), decayAt);
        }
        const releaseStart = Math.max(startAt + attack + 0.03, endAt - release);
        gain.gain.setValueAtTime(Math.max(0.0001, spec.decay ? peak * (spec.sustainLevel || 0.42) : peak), releaseStart);
        gain.gain.exponentialRampToValueAtTime(0.0001, endAt);
        filter.connect(gain);
        gain.connect(destination);
        const voice = { gain, nodes };
        this.trackVoice(list, voice);
        return voice;
    };

    proto.playBackingVoiceNote = function (midi, time, duration, destination) {
        const bus = this.ensureAudioBus();
        const dest = destination || bus.backingGain;
        const frequency = this.midiFrequency(midi);
        const voice = this.backingVoice || 'pad';
        if (voice === 'guitar') {
            const profile = this.getGuitarVoiceProfile(this.guitarVoice || 'acoustic', true);
            profile.duration = Math.max(profile.duration, duration + 0.35);
            const played = this.playPluck(frequency, time, dest, profile, this.guitarVoice === 'crunch' ? 0.34 : 0.46);
            this.trackVoice(this.harmonyVoices, played);
            return;
        }
        if (voice === 'piano') {
            this.playSustainedVoice(frequency, time, Math.max(2.6, duration), dest, {
                partials: [
                    { type: 'triangle', ratio: 1, gain: 0.82 },
                    { type: 'sine', ratio: 2, gain: 0.22 },
                    { type: 'sine', ratio: 3.01, gain: 0.07 }
                ],
                cutoff: 2800,
                q: 0.6,
                peak: 0.22,
                attack: 0.008,
                decay: 0.55,
                sustainLevel: 0.38,
                release: 0.35
            }, this.harmonyVoices);
            return;
        }
        if (voice === 'organ') {
            this.playSustainedVoice(frequency, time, duration, dest, {
                partials: [
                    { type: 'sine', ratio: 1, gain: 0.7 },
                    { type: 'sine', ratio: 2, gain: 0.28 },
                    { type: 'sine', ratio: 3, gain: 0.12 },
                    { type: 'sine', ratio: 4, gain: 0.06 }
                ],
                cutoff: 3200,
                q: 0.5,
                peak: 0.15,
                attack: 0.02,
                release: 0.12
            }, this.harmonyVoices);
            return;
        }
        if (voice === 'strings') {
            this.playSustainedVoice(frequency, time, duration, dest, {
                partials: [
                    { type: 'sawtooth', ratio: 1, gain: 0.38, detune: -7 },
                    { type: 'sawtooth', ratio: 1, gain: 0.38, detune: 8 },
                    { type: 'triangle', ratio: 2, gain: 0.08 }
                ],
                cutoff: 1500,
                q: 0.8,
                sweep: true,
                peak: 0.13,
                attack: 0.2,
                release: 0.32
            }, this.harmonyVoices);
            return;
        }
        this.playSustainedVoice(frequency, time, duration, dest, {
            partials: [
                { type: 'sine', ratio: 1, gain: 0.72 },
                { type: 'triangle', ratio: 1, gain: 0.28, detune: 6 },
                { type: 'sine', ratio: 2, gain: 0.08 }
            ],
            cutoff: 1200,
            q: 0.7,
            sweep: true,
            peak: 0.16,
            attack: 0.12,
            release: 0.28
        }, this.harmonyVoices);
    };

    proto.playBassNote = function (midi, time, duration) {
        if (this.bassMode === 'off') return;
        const bus = this.ensureAudioBus();
        this.playSustainedVoice(this.midiFrequency(midi), time, duration, bus.bassGain, {
            partials: [
                { type: 'sine', ratio: 1, gain: 0.82 },
                { type: 'triangle', ratio: 1, gain: 0.22 },
                { type: 'sine', ratio: 2, gain: 0.08 }
            ],
            cutoff: 420,
            q: 0.9,
            peak: 0.55,
            attack: 0.018,
            release: 0.12
        }, this.bassVoices);
    };

    proto.playClick = function (time, accent, subdivision) {
        const ctx = this.ensureAudioContext();
        const bus = this.ensureAudioBus();
        const osc = ctx.createOscillator();
        const noise = ctx.createBufferSource();
        const noiseFilter = ctx.createBiquadFilter();
        const gain = ctx.createGain();
        const noiseGain = ctx.createGain();
        const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.04), ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
        noise.buffer = buffer;
        noiseFilter.type = 'bandpass';
        noiseFilter.frequency.value = accent ? 2100 : 1500;
        noiseFilter.Q.value = 1.4;
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(accent ? 1680 : 1180, time);
        osc.frequency.exponentialRampToValueAtTime(accent ? 920 : 740, time + 0.03);
        const peak = subdivision ? 0.28 : (accent ? 0.95 : 0.62);
        gain.gain.setValueAtTime(0.0001, time);
        gain.gain.exponentialRampToValueAtTime(peak, time + 0.002);
        gain.gain.exponentialRampToValueAtTime(0.0001, time + 0.045);
        noiseGain.gain.setValueAtTime(peak * 0.35, time);
        noiseGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.03);
        osc.connect(gain);
        noise.connect(noiseFilter);
        noiseFilter.connect(noiseGain);
        gain.connect(bus.clickGain);
        noiseGain.connect(bus.clickGain);
        osc.start(time);
        osc.stop(time + 0.05);
        noise.start(time);
        noise.stop(time + 0.04);
    };

    proto.getDrumKitProfile = function (kit = this.drums?.kit) {
        if (kit === 'Room') {
            return {
                kickStart: 112,
                kickEnd: 34,
                kickSweep: 0.22,
                kickGain: 0.98,
                kickDecay: 0.36,
                kickStop: 0.42,
                kickClickGain: 0.1,
                kickClickFreq: 780,
                kickClickDecay: 0.03,
                snareTone: 142,
                snareToneGain: 0.38,
                snareToneDecay: 0.22,
                snareToneType: 'sine',
                snareType: 'bandpass',
                snareFreq: 1450,
                snareQ: 0.65,
                snareGain: 0.52,
                snareDecay: 0.3,
                snareAttack: 0.002,
                hatType: 'highpass',
                hatFreq: 4800,
                hatQ: 0.7,
                hatGain: 0.2,
                hatDecay: 0.08,
                openGain: 0.27,
                openDecay: 0.32
            };
        }
        if (kit === 'Brush') {
            return {
                kickStart: 78,
                kickEnd: 46,
                kickSweep: 0.1,
                kickGain: 0.34,
                kickDecay: 0.14,
                kickStop: 0.2,
                kickClickGain: 0.2,
                kickClickFreq: 380,
                kickClickDecay: 0.05,
                snareTone: 0,
                snareToneGain: 0,
                snareToneDecay: 0.01,
                snareToneType: 'triangle',
                snareType: 'bandpass',
                snareFreq: 1800,
                snareSweep: 2900,
                snareQ: 0.5,
                snareGain: 0.24,
                snareDecay: 0.34,
                snareAttack: 0.014,
                hatType: 'bandpass',
                hatFreq: 3600,
                hatQ: 0.75,
                hatGain: 0.13,
                hatDecay: 0.12,
                hatAttack: 0.01,
                openGain: 0.17,
                openDecay: 0.36
            };
        }
        return {
            kickStart: 172,
            kickEnd: 48,
            kickSweep: 0.12,
            kickGain: 0.96,
            kickDecay: 0.15,
            kickStop: 0.22,
            kickClickGain: 0.28,
            kickClickFreq: 2600,
            kickClickDecay: 0.012,
            snareTone: 205,
            snareToneGain: 0.3,
            snareToneDecay: 0.08,
            snareToneType: 'triangle',
            snareType: 'highpass',
            snareFreq: 2100,
            snareQ: 0.8,
            snareGain: 0.62,
            snareDecay: 0.1,
            snareAttack: 0.001,
            hatType: 'highpass',
            hatFreq: 8800,
            hatQ: 0.7,
            hatGain: 0.16,
            hatDecay: 0.032,
            openGain: 0.22,
            openDecay: 0.15
        };
    };

    proto.updateDrumKitTone = function () {
        const bus = this.audioBus;
        if (!bus?.drumTone) return;
        const kit = this.drums?.kit || 'Studio';
        if (kit === 'Room') {
            bus.drumTone.frequency.value = 10500;
            bus.drumDry.gain.value = 0.68;
            bus.drumRoomSend.gain.value = 1;
            bus.drumWet.gain.value = 0.52;
            return;
        }
        if (kit === 'Brush') {
            bus.drumTone.frequency.value = 5200;
            bus.drumDry.gain.value = 1;
            bus.drumRoomSend.gain.value = 0;
            bus.drumWet.gain.value = 0;
            return;
        }
        bus.drumTone.frequency.value = 16000;
        bus.drumDry.gain.value = 1;
        bus.drumRoomSend.gain.value = 0;
        bus.drumWet.gain.value = 0;
    };

    proto.playDrumNoise = function (ctx, destination, time, options) {
        const duration = Math.max(0.04, (options.decay || 0.05) + 0.04);
        const noise = ctx.createBufferSource();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();
        noise.buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * duration), ctx.sampleRate);
        const data = noise.buffer.getChannelData(0);
        for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
        filter.type = options.type || 'highpass';
        filter.Q.value = options.q || 0.7;
        filter.frequency.setValueAtTime(options.freq, time);
        if (options.sweep) {
            filter.frequency.exponentialRampToValueAtTime(Math.max(80, options.sweep), time + Math.min(options.decay, 0.22));
        }
        const attack = options.attack || 0.001;
        gain.gain.setValueAtTime(0.0001, time);
        gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, options.gain), time + attack);
        gain.gain.exponentialRampToValueAtTime(0.0001, time + options.decay);
        noise.connect(filter);
        filter.connect(gain);
        gain.connect(destination);
        noise.start(time);
        noise.stop(time + duration);
    };

    proto.playDrumHit = function (lane, time, options) {
        if (!options?.preview && this.drums.mute[lane]) return;
        const ctx = this.ensureAudioContext();
        const bus = this.ensureAudioBus();
        this.updateDrumKitTone();
        const profile = this.getDrumKitProfile();
        const dest = bus.drumsGain;
        if (lane === 'kick') {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(profile.kickStart, time);
            osc.frequency.exponentialRampToValueAtTime(profile.kickEnd, time + profile.kickSweep);
            gain.gain.setValueAtTime(profile.kickGain, time);
            gain.gain.exponentialRampToValueAtTime(0.0001, time + profile.kickDecay);
            osc.connect(gain);
            gain.connect(dest);
            osc.start(time);
            osc.stop(time + profile.kickStop);
            if (profile.kickClickGain) {
                this.playDrumNoise(ctx, dest, time, {
                    type: 'bandpass',
                    freq: profile.kickClickFreq,
                    q: 1.1,
                    gain: profile.kickClickGain,
                    decay: profile.kickClickDecay
                });
            }
            return;
        }

        if (lane === 'snare') {
            if (profile.snareToneGain) {
                const tone = ctx.createOscillator();
                const toneGain = ctx.createGain();
                tone.type = profile.snareToneType || 'triangle';
                tone.frequency.setValueAtTime(profile.snareTone, time);
                tone.frequency.exponentialRampToValueAtTime(Math.max(40, profile.snareTone * 0.72), time + profile.snareToneDecay);
                toneGain.gain.setValueAtTime(profile.snareToneGain, time);
                toneGain.gain.exponentialRampToValueAtTime(0.0001, time + profile.snareToneDecay);
                tone.connect(toneGain);
                toneGain.connect(dest);
                tone.start(time);
                tone.stop(time + profile.snareToneDecay + 0.02);
            }
            this.playDrumNoise(ctx, dest, time, {
                type: profile.snareType,
                freq: profile.snareFreq,
                sweep: profile.snareSweep,
                q: profile.snareQ,
                gain: profile.snareGain,
                decay: profile.snareDecay,
                attack: profile.snareAttack
            });
            return;
        }

        const open = lane === 'open';
        this.playDrumNoise(ctx, dest, time, {
            type: profile.hatType,
            freq: profile.hatFreq,
            q: profile.hatQ,
            gain: open ? profile.openGain : profile.hatGain,
            decay: open ? profile.openDecay : profile.hatDecay,
            attack: profile.hatAttack || 0.001
        });
    };

    proto.playDrumKitPreview = function () {
        const ctx = this.ensureAudioContext();
        const time = ctx.currentTime + 0.03;
        this.playDrumHit('kick', time, { preview: true });
        this.playDrumHit('hat', time, { preview: true });
        this.playDrumHit('snare', time + 0.18, { preview: true });
        this.playDrumHit('hat', time + 0.18, { preview: true });
    };

    proto.getDrumPreset = function (name) {
        const nativeSteps = this.getNativeDrumStepCount();
        const empty = () => Array(nativeSteps).fill(0);
        const pattern = { kick: empty(), snare: empty(), hat: empty(), open: empty() };
        const set = (lane, indexes) => indexes.forEach((index) => {
            if (index < nativeSteps) pattern[lane][index] = 1;
        });
        if (this.meter === '3/4') {
            if (name === 'funk') {
                set('kick', [0, 3, 6, 9]);
                set('snare', [4, 10]);
                set('hat', [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
            } else if (name === 'ballad') {
                set('kick', [0, 8]);
                set('snare', [4]);
                set('hat', [0, 2, 4, 6, 8, 10]);
            } else {
                set('kick', [0, 6]);
                set('snare', [4, 8]);
                set('hat', [0, 2, 4, 6, 8, 10]);
            }
            return this.resampleDrumPattern(pattern, nativeSteps, this.getDrumStepCount());
        }
        if (this.meter === '6/8') {
            if (name === 'funk') {
                set('kick', [0, 5, 7]);
                set('snare', [3, 9]);
                set('hat', [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
            } else if (name === 'ballad') {
                set('kick', [0, 6]);
                set('snare', [6]);
                set('hat', [0, 2, 4, 6, 8, 10]);
                set('open', [5, 11]);
            } else {
                set('kick', [0, 6]);
                set('snare', [3, 9]);
                set('hat', [0, 2, 4, 6, 8, 10]);
            }
            return this.resampleDrumPattern(pattern, nativeSteps, this.getDrumStepCount());
        }
        if (name === 'funk') {
            set('kick', [0, 3, 6, 10]);
            set('snare', [4, 12]);
            set('hat', [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15]);
            set('open', [7, 15]);
        } else if (name === 'ballad') {
            set('kick', [0, 8]);
            set('snare', [4, 12]);
            set('hat', [0, 4, 8, 12]);
            set('open', [14]);
        } else {
            set('kick', [0, 8]);
            set('snare', [4, 12]);
            set('hat', [0, 2, 4, 6, 8, 10, 12, 14]);
        }
        return this.resampleDrumPattern(pattern, nativeSteps, this.getDrumStepCount());
    };

    proto.resampleDrumPattern = function (pattern, fromSteps, toSteps) {
        if (fromSteps === toSteps) return this.cloneDrumPattern(pattern);
        const next = {
            kick: Array(toSteps).fill(0),
            snare: Array(toSteps).fill(0),
            hat: Array(toSteps).fill(0),
            open: Array(toSteps).fill(0)
        };
        ['kick', 'snare', 'hat', 'open'].forEach((lane) => {
            for (let step = 0; step < fromSteps; step++) {
                if (!pattern[lane]?.[step]) continue;
                const dest = Math.min(toSteps - 1, Math.floor((step * toSteps) / fromSteps));
                next[lane][dest] = 1;
            }
        });
        return next;
    };

    proto.resizeDrumPattern = function () {
        const steps = this.getDrumStepCount();
        if (this.drums.preset !== 'custom') {
            this.drums.pattern = this.cloneDrumPattern(this.getDrumPreset(this.drums.preset));
            return;
        }
        ['kick', 'snare', 'hat', 'open'].forEach((lane) => {
            const previous = Array.isArray(this.drums.pattern[lane]) ? this.drums.pattern[lane] : [];
            const next = Array(steps).fill(0);
            for (let step = 0; step < Math.min(steps, previous.length); step++) next[step] = previous[step] ? 1 : 0;
            this.drums.pattern[lane] = next;
        });
    };

    proto.setDrumStepCount = function (steps) {
        const parsed = parseInt(steps, 10);
        const next = clamp(Number.isFinite(parsed) ? parsed : this.getDefaultDrumStepCount(), 1, 16);
        if (next === this.getDrumStepCount() && this.drums.pattern?.kick?.length === next) {
            this.syncPracticeControls();
            return;
        }
        this.drums.steps = next;
        this.settings.drumSteps = next;
        this.saveSettings();
        this.resizeDrumPattern();
        this.renderDrumGrid();
        this.syncPracticeControls();
    };

    proto.cloneDrumPattern = function (pattern) {
        return {
            kick: [...pattern.kick],
            snare: [...pattern.snare],
            hat: [...pattern.hat],
            open: [...pattern.open]
        };
    };

    proto.applyDrumPreset = function (name) {
        const preset = DRUM_PRESETS.some((item) => item.id === name) ? name : 'rock';
        this.drums.preset = preset;
        this.drums.pattern = this.cloneDrumPattern(this.getDrumPreset(preset));
        this.settings.drumPreset = preset;
        this.saveSettings();
        this.renderDrumGrid();
        this.syncPracticeControls();
    };

    proto.cycleDrumPreset = function () {
        const ids = DRUM_PRESETS.map((item) => item.id);
        const index = ids.indexOf(this.drums.preset);
        this.applyDrumPreset(ids[(index + 1) % ids.length]);
    };

    proto.renderDrumGrid = function () {
        const grid = document.getElementById('drumGrid');
        if (!grid || !this.drums) return;
        const steps = this.getDrumStepCount();
        const beats = this.getBeatsPerBar();
        this.resizeDrumPattern();
        grid.style.setProperty('--drum-steps', String(steps));
        grid.innerHTML = '';
        [['kick', 'K'], ['snare', 'S'], ['hat', 'H'], ['open', 'O']].forEach(([lane, label]) => {
            const row = document.createElement('div');
            row.className = 'drum-row';
            const mute = document.createElement('button');
            mute.type = 'button';
            mute.className = 'drum-mute' + (this.drums.mute[lane] ? ' muted' : '');
            mute.textContent = label;
            mute.setAttribute('aria-label', `Mute ${lane}`);
            mute.addEventListener('click', () => {
                this.drums.mute[lane] = !this.drums.mute[lane];
                this.renderDrumGrid();
            });
            row.appendChild(mute);
            for (let step = 0; step < steps; step++) {
                const button = document.createElement('button');
                button.type = 'button';
                const beatStart = step === 0 || Math.floor((step * beats) / steps) !== Math.floor(((step - 1) * beats) / steps);
                button.className = 'drum-step'
                    + (this.drums.pattern[lane][step] ? ' on' : '')
                    + (beatStart ? ' beat' : '');
                button.dataset.lane = lane;
                button.dataset.step = String(step);
                button.setAttribute('aria-label', `${lane} step ${step + 1}`);
                button.addEventListener('click', () => {
                    this.drums.pattern[lane][step] = this.drums.pattern[lane][step] ? 0 : 1;
                    this.drums.preset = 'custom';
                    this.renderDrumGrid();
                    this.syncPracticeControls();
                });
                row.appendChild(button);
            }
            grid.appendChild(row);
        });
    };

    proto.highlightDrumStep = function (step) {
        const grid = document.getElementById('drumGrid');
        if (!grid) return;
        grid.querySelectorAll('.drum-step.current').forEach((button) => button.classList.remove('current'));
        if (step === null) return;
        grid.querySelectorAll(`.drum-step[data-step="${step}"]`).forEach((button) => button.classList.add('current'));
    };

    proto.shouldTransportRun = function () {
        return !!(this.metronome.isPlaying || this.scalePlayer.isPlaying || this.drums.enabled || (this.isProgressionEnabled() && this.progression.chords.length));
    };

    proto.startTransport = function () {
        const ctx = this.ensureAudioContext();
        if (this.transport.running) return;
        this.transport.running = true;
        this.transport.nextTime = ctx.currentTime + 0.05;
        this.transport.step = 0;
        this.transport.musicStep = 0;
        this.progression.step = 0;
        this.progression.waitingForDownbeat = false;
        this.transport.interval = setInterval(() => this.scheduleTransport(), 25);
        this.scheduleTransport();
    };

    proto.stopTransport = function () {
        if (this.transport.interval) {
            clearInterval(this.transport.interval);
            this.transport.interval = null;
        }
        this.transport.running = false;
        this.highlightDrumStep(null);
        this.stopBackingVoices();
        this.progression.waitingForDownbeat = false;
        this.progression.step = 0;
        this.restoreProgressionOverlay();
    };

    proto.scheduleTransport = function () {
        if (!this.transport.running) return;
        const ctx = this.ensureAudioContext();
        const ahead = 0.12;
        while (this.transport.nextTime < ctx.currentTime + ahead) {
            this.emitTransportStep(this.transport.nextTime);
            this.transport.nextTime += this.getTransportStepDuration();
            this.transport.step += 1;
        }
    };

    proto.emitTransportStep = function (time) {
        const stepsPerBeat = this.getStepsPerBeat();
        const beatsPerBar = this.getBeatsPerBar();
        const stepsPerBar = stepsPerBeat * beatsPerBar;
        const stepInBar = this.transport.step % stepsPerBar;
        const beatStart = stepInBar % stepsPerBeat === 0;
        const beatIndex = Math.floor(stepInBar / stepsPerBeat);
        const countingIn = this.scalePlayer.isPlaying && this.transport.countInSteps > 0;

        if (beatStart && (this.metronome.isPlaying || countingIn)) {
            this.playClick(time, beatIndex === 0, false);
        } else if (!beatStart && this.metronome.isPlaying && this.notesPerBeat > 1 && (stepInBar % Math.max(1, Math.round(stepsPerBeat / this.notesPerBeat)) === 0)) {
            this.playClick(time, false, true);
        }

        if (this.drums.enabled && !countingIn) {
            const drumSteps = this.getDrumStepCount();
            const drumStep = Math.floor((stepInBar / stepsPerBar) * drumSteps) % drumSteps;
            const previousDrumStep = this.transport.step === 0
                ? -1
                : Math.floor((((this.transport.step - 1) % stepsPerBar) / stepsPerBar) * drumSteps) % drumSteps;
            if (drumStep !== previousDrumStep) {
                ['kick', 'snare', 'hat', 'open'].forEach((lane) => {
                    if (this.drums.pattern[lane][drumStep]) this.playDrumHit(lane, time);
                });
                const delayMs = Math.max(0, Math.round((time - this.scalePlayer.audioContext.currentTime) * 1000));
                setTimeout(() => this.highlightDrumStep(drumStep), delayMs);
            }
        }

        if (countingIn) {
            this.transport.countInSteps -= 1;
            return;
        }

        if (this.scalePlayer.waitingForDownbeat && stepInBar === 0) {
            this.scalePlayer.waitingForDownbeat = false;
            this.transport.playNotes = true;
        }

        if (this.progression.chords.length) {
            if (this.progression.waitingForDownbeat && stepInBar === 0) {
                this.progression.waitingForDownbeat = false;
                this.progression.step = 0;
            }
            if (!this.progression.waitingForDownbeat) {
                const beatPos = this.progression.step / stepsPerBeat;
                const totalBeats = this.progression.totalBeats || this.progression.chords.length;
                const loopPos = totalBeats > 0 ? beatPos % totalBeats : 0;
                const eventIndex = this.getProgressionEventIndexAt(loopPos);
                if (eventIndex !== this.progression.index || !this.progression.overlayActive) {
                    this.setProgressionIndex(eventIndex, time);
                } else if (beatStart && this.isProgressionEnabled()) {
                    this.playBassPulse(this.progression.chords[this.progression.index], beatIndex, time);
                }
                this.progression.step += 1;
            }
        }

        if (!this.scalePlayer.isPlaying || !this.transport.playNotes || this.scalePlayer.waitingForDownbeat) {
            this.transport.musicStep += 1;
            return;
        }

        const noteEvery = Math.max(1, Math.round(stepsPerBeat / Math.max(1, this.notesPerBeat)));
        if (this.transport.step % noteEvery === 0) {
            this.playScheduledPathNote(time);
        }
        this.transport.musicStep += 1;
    };

    proto.playScheduledPathNote = function (time) {
        const liveSequence = this.scalePlayer.playbackSource === 'selected'
            ? this.generateSelectedColorNoteSequence()
            : this.generateScaleNoteSequence();
        if (!liveSequence.length) {
            this.scalePlayer.pendingStop = true;
            setTimeout(() => this.stopScalePlay(), 0);
            return;
        }
        this.scalePlayer.noteSequence = liveSequence;
        this.playbackPath = this.buildPlaybackPath(liveSequence, this.scalePlayer.playbackSource);
        if (this.scalePlayer.currentNoteIndex >= liveSequence.length) {
            this.scalePlayer.currentNoteIndex = 0;
        }
        const index = this.scalePlayer.currentNoteIndex;
        const pathNote = this.playbackPath[index];
        const note = pathNote?.note || liveSequence[index];
        this.playNote(note, time);
        this.highlightPathNote(pathNote, time);
        this.highlightSequenceNote(index, time);
        this.scalePlayer.currentNoteIndex += 1;
        if (this.scalePlayer.currentNoteIndex >= liveSequence.length) {
            if (this.scalePlayer.loopEnabled) {
                this.scalePlayer.currentNoteIndex = 0;
            } else {
                this.scalePlayer.pendingStop = true;
                const stopDelay = Math.max(0, Math.round((time - this.scalePlayer.audioContext.currentTime) * 1000)) + 240;
                setTimeout(() => this.stopScalePlay(), stopDelay);
            }
        }
    };

    proto.startMetronome = function () {
        this.ensureAudioContext();
        this.metronome.isPlaying = true;
        this.metronome.startTime = Date.now();
        this.startTransport();
        this.updateMetronomeDisplay();
        this.updateCollapsedGroupLabels();
    };

    proto.stopMetronome = function () {
        this.metronome.isPlaying = false;
        if (!this.shouldTransportRun()) this.stopTransport();
        this.updateMetronomeDisplay();
        this.updateCollapsedGroupLabels();
        if (this.metronome.startTime) {
            const duration = Math.round((Date.now() - this.metronome.startTime) / 1000);
            if (typeof gtag === 'function') {
                gtag('event', 'metronome_session', {
                    duration_seconds: duration,
                    tempo: this.metronome.tempo
                });
            }
            delete this.metronome.startTime;
        }
    };

    proto.adjustTempo = function (change) {
        this.metronome.tempo = clamp(this.metronome.tempo + change, 40, 300);
        this.updateMetronomeDisplay();
        this.persistPlaybackSettingsIfEnabled();
    };

    proto.startScalePlay = function (sequenceOverride = null, playbackSource = 'scale') {
        this.ensureAudioContext();
        this.scalePlayer.currentNoteIndex = 0;
        this.clearSequenceHighlights();
        this.scalePlayer.noteSequence = Array.isArray(sequenceOverride) ? sequenceOverride : this.generateScaleNoteSequence();
        this.scalePlayer.playbackSource = playbackSource;
        this.playbackPath = this.buildPlaybackPath(this.scalePlayer.noteSequence, playbackSource);
        this.renderNoteSequence(this.scalePlayer.noteSequence);

        if (!this.scalePlayer.noteSequence.length) {
            if (playbackSource === 'selected') this.showTemporaryNoNotesMessage(4000);
            return;
        }

        const joiningRunningTransport = this.transport.running;
        this.scalePlayer.isPlaying = true;
        this.scalePlayer.pendingStop = false;
        this.scalePlayer.waitingForDownbeat = joiningRunningTransport;
        this.transport.playNotes = !joiningRunningTransport;
        this.transport.playbackSource = playbackSource;
        if (!joiningRunningTransport) {
            this.transport.musicStep = 0;
            this.transport.countInSteps = this.scalePlayer.countInEnabled
                ? this.getBeatsPerBar() * this.getStepsPerBeat()
                : 0;
        } else {
            this.transport.countInSteps = 0;
        }
        const playButton = document.getElementById('playScale');
        const playSelectedButton = document.getElementById('playSelectedNotesBtn');
        if (playButton) playButton.textContent = playbackSource === 'scale' ? '⏹' : '▶';
        if (playSelectedButton) playSelectedButton.textContent = playbackSource === 'selected' ? '⏹' : '▶';
        this.startTransport();
        this.updateCollapsedGroupLabels();
    };

    proto.stopScalePlay = function () {
        this.clearPlaybackHighlights();
        this.clearSequenceHighlights();
        this.scalePlayer.isPlaying = false;
        this.scalePlayer.pendingStop = false;
        this.scalePlayer.waitingForDownbeat = false;
        this.scalePlayer.currentNoteIndex = 0;
        this.scalePlayer.noteSequence = [];
        this.scalePlayer.playbackSource = null;
        this.transport.playNotes = false;
        this.transport.countInSteps = 0;
        const playButton = document.getElementById('playScale');
        const playSelectedButton = document.getElementById('playSelectedNotesBtn');
        if (playButton) playButton.textContent = '▶';
        if (playSelectedButton) playSelectedButton.textContent = '▶';
        if (!this.shouldTransportRun()) this.stopTransport();
        this.refreshSequencePreview();
        this.updateCollapsedGroupLabels();
    };

    proto.getScaleNoteCount = function () {
        const pattern = this.getCurrentDisplayPattern();
        return Array.isArray(pattern) ? pattern.length : 0;
    };

    proto.getNotesPerString = function () {
        const count = this.getScaleNoteCount();
        if (count <= 5) return 2;
        if (count <= 7) return 3;
        return 4;
    };

    proto.getFingerCycle = function () {
        const notesPerString = this.getNotesPerString();
        if (notesPerString <= 2) return [1, 3];
        if (notesPerString === 3) return [1, 2, 4];
        return [1, 2, 3, 4];
    };

    proto.getPlaybackOctaveRange = function () {
        const text = document.getElementById('octaveRange')?.textContent || '1 Oct';
        return clamp(parseInt(text, 10) || 1, 1, 3);
    };

    proto.collectScalePositions = function (startFret = this.fretStart, endFret = this.fretEnd) {
        const positions = [];
        if (!this.scalePositions) return positions;
        this.scalePositions.forEach((key) => {
            const [stringRaw, fretRaw] = key.split(',');
            const string = parseInt(stringRaw, 10);
            const fret = parseInt(fretRaw, 10);
            if (Number.isNaN(string) || Number.isNaN(fret) || !this.isFretVisible(fret)) return;
            if (fret < startFret || fret > endFret) return;
            const midi = this.getPositionMidi(string, fret);
            if (midi === null) return;
            positions.push({
                string,
                fret,
                midi,
                note: this.midiToSharpNote(midi)
            });
        });
        return positions;
    };

    proto.uniquePositionsByMidi = function (positions) {
        const sorted = [...positions].sort((a, b) => a.midi - b.midi || b.string - a.string || a.fret - b.fret);
        const seen = new Set();
        return sorted.filter((item) => {
            if (seen.has(item.midi)) return false;
            seen.add(item.midi);
            return true;
        });
    };

    proto.getScaleNotesOnString = function (string, startFret = this.fretStart, endFret = this.fretEnd) {
        return this.collectScalePositions(startFret, endFret)
            .filter((item) => item.string === string)
            .sort((a, b) => a.fret - b.fret);
    };

    proto.sliceFingeringByOctaves = function (positions, octaveRange = this.getPlaybackOctaveRange()) {
        if (!positions.length) return [];
        const rootSemitone = this.noteNameToSemitone(this.rootNote);
        const rootIndex = positions.findIndex((item) => ((item.midi % 12) + 12) % 12 === rootSemitone);
        const startIndex = rootIndex >= 0 ? rootIndex : 0;
        const startMidi = positions[startIndex].midi;
        const maxMidi = startMidi + (12 * octaveRange);
        return positions.filter((item, index) => index >= startIndex && item.midi >= startMidi && item.midi <= maxMidi);
    };

    proto.buildBoxPositions = function (box) {
        if (!box) return [];
        const start = Math.max(this.fretStart, box.start);
        const end = Math.min(this.fretEnd, box.end);
        if (start > end) return [];
        return this.uniquePositionsByMidi(this.collectScalePositions(start, end));
    };

    proto.getDefaultPlaybackBox = function () {
        const boxes = this.getBoxWindows();
        if (!boxes.length) return null;
        const lowestRoot = this.getLowestAvailableRootMidi();
        const match = boxes.find((box) => this.buildBoxPositions(box).some((item) => item.midi === lowestRoot));
        return match || boxes[0];
    };

    proto.buildBoxPlaybackPositions = function (startBox) {
        const boxes = this.getBoxWindows();
        if (!boxes.length) return [];
        const octaveRange = this.getPlaybackOctaveRange();
        let boxIndex = Math.max(0, boxes.findIndex((box) => box === startBox || (startBox && box.start === startBox.start && box.end === startBox.end && box.label === startBox.label)));
        if (boxIndex < 0) boxIndex = 0;
        let positions = this.sliceFingeringByOctaves(this.buildBoxPositions(boxes[boxIndex]), octaveRange);
        let guard = 0;
        while (positions.length && octaveRange > 1 && guard < boxes.length) {
            const startMidi = positions[0].midi;
            const maxMidi = startMidi + (12 * octaveRange);
            if (positions[positions.length - 1].midi >= maxMidi) break;
            boxIndex = (boxIndex + 1) % boxes.length;
            const extra = this.buildBoxPositions(boxes[boxIndex]).filter((item) => item.midi > positions[positions.length - 1].midi && item.midi <= maxMidi);
            if (!extra.length) {
                guard += 1;
                continue;
            }
            positions = positions.concat(extra);
            guard += 1;
        }
        return positions;
    };

    proto.buildThreeNpsPatternFrom = function (startString, startIndex) {
        const notesPerString = this.getNotesPerString();
        const path = [];
        let string = startString;
        let indexOnString = startIndex;
        while (string >= 0) {
            const notes = this.getScaleNotesOnString(string);
            if (indexOnString < 0 || indexOnString >= notes.length) break;
            const taken = notes.slice(indexOnString, indexOnString + notesPerString);
            if (taken.length < Math.min(notesPerString, notes.length - indexOnString) || !taken.length) break;
            if (string !== startString && taken.length < notesPerString && notes.length - indexOnString >= notesPerString) break;
            path.push(...taken);
            const last = taken[taken.length - 1];
            const nextString = string - 1;
            if (nextString < 0) break;
            const nextNotes = this.getScaleNotesOnString(nextString);
            const handFret = taken[0].fret;
            let nextIndex = nextNotes.findIndex((item) => item.midi > last.midi && item.fret >= handFret - 2 && item.fret <= handFret + 5);
            if (nextIndex < 0) nextIndex = nextNotes.findIndex((item) => item.midi > last.midi);
            if (nextIndex < 0) break;
            string = nextString;
            indexOnString = nextIndex;
        }
        return path;
    };

    proto.getThreeNpsPatterns = function () {
        const patterns = [];
        const seen = new Set();
        const minNotes = Math.max(this.getNotesPerString() * Math.max(1, this.strings - 1), this.getScaleNoteCount() + 1);
        for (let string = this.strings - 1; string >= 0; string--) {
            const notes = this.getScaleNotesOnString(string);
            notes.forEach((_, startIndex) => {
                const path = this.buildThreeNpsPatternFrom(string, startIndex);
                if (path.length < minNotes) return;
                const key = path.map((item) => `${item.string},${item.fret}`).join('|');
                if (seen.has(key)) return;
                seen.add(key);
                patterns.push(path);
            });
        }
        patterns.sort((a, b) => a[0].midi - b[0].midi || b[0].string - a[0].string || a[0].fret - b[0].fret);
        return patterns;
    };

    proto.getCurrentThreeNpsPattern = function () {
        const patterns = this.getThreeNpsPatterns();
        if (!patterns.length) return [];
        this.npsIndex = ((this.npsIndex % patterns.length) + patterns.length) % patterns.length;
        return patterns[this.npsIndex];
    };

    proto.getDefaultThreeNpsIndex = function () {
        const patterns = this.getThreeNpsPatterns();
        const rootSemitone = this.noteNameToSemitone(this.rootNote);
        const index = patterns.findIndex((path) => ((path[0].midi % 12) + 12) % 12 === rootSemitone);
        return index >= 0 ? index : 0;
    };

    proto.getFingeringMode = function () {
        if (this.boxEnabled) return 'box';
        if (this.mapMode === '3nps') return '3nps';
        return 'position';
    };

    proto.buildFingeringPositions = function () {
        const mode = this.getFingeringMode();
        if (mode === '3nps') {
            return this.sliceFingeringByOctaves(this.uniquePositionsByMidi(this.getCurrentThreeNpsPattern()));
        }
        const box = mode === 'box' ? this.getCurrentBox() : this.getDefaultPlaybackBox();
        return this.buildBoxPlaybackPositions(box);
    };

    proto.applyPlaybackDirection = function (sequence) {
        const direction = document.getElementById('directionBtn')?.dataset.direction || 'up';
        if (direction === 'down') return [...sequence].reverse();
        if (direction === 'updown' && sequence.length > 1) return [...sequence, ...sequence.slice(0, -1).reverse()];
        if (direction === 'downup' && sequence.length > 1) {
            const descending = [...sequence].reverse();
            return [...descending, ...descending.slice(0, -1).reverse()];
        }
        return sequence;
    };

    proto.applyPlaybackPattern = function (baseSequence) {
        const interval = parseInt(document.getElementById('intervalBtn')?.dataset.interval, 10) || 1;
        const patternLength = parseInt(document.getElementById('patternBtn')?.dataset.pattern, 10) || 1;
        const permutation = this.getCurrentPermutationValue(patternLength);
        const effectivePatternLength = Math.max(1, patternLength);
        const startStep = Math.max(1, interval - 1);
        const permArray = effectivePatternLength > 1 ? this.getPermutationArray(permutation) : [0];
        const patternedSequence = [];
        const appendPatternAtStart = (startIndex) => {
            if (startIndex < 0) return;
            const pattern = [];
            for (let offset = 0; offset < effectivePatternLength; offset++) {
                const note = baseSequence[startIndex + offset];
                if (note) pattern.push(note);
            }
            permArray.forEach((permIndex) => {
                if (permIndex < pattern.length) patternedSequence.push(pattern[permIndex]);
            });
        };
        if (startStep === 1) {
            for (let i = 0; i < baseSequence.length; i++) appendPatternAtStart(i);
        } else {
            for (let i = 0; i < baseSequence.length - 1; i++) {
                appendPatternAtStart(i);
                appendPatternAtStart(i + startStep);
            }
        }
        return patternedSequence;
    };

    proto.generateScaleNoteSequence = function () {
        if (!this.scalePositions || !this.scalePositions.size) {
            return original.generateScaleNoteSequence.call(this);
        }
        const positions = this.buildFingeringPositions();
        this.fingeringPositions = positions;
        if (!positions.length) return original.generateScaleNoteSequence.call(this);
        const directed = this.applyPlaybackDirection(positions.map((item) => item.note));
        return this.applyPlaybackPattern(directed);
    };

    proto.findMidiPositions = function (midi) {
        const positions = [];
        for (let string = 0; string < this.strings; string++) {
            for (let fret = this.fretStart; fret <= this.fretEnd; fret++) {
                if (this.getPositionMidi(string, fret) === midi) {
                    positions.push({ string, fret });
                }
            }
        }
        if (!positions.length) {
            for (let string = 0; string < this.strings; string++) {
                for (let fret = 0; fret <= this.frets; fret++) {
                    if (this.getPositionMidi(string, fret) === midi) {
                        positions.push({ string, fret });
                    }
                }
            }
        }
        return positions;
    };

    proto.choosePathPosition = function (midi, previous) {
        let candidates = this.findMidiPositions(midi);
        if (!candidates.length) return null;
        if (this.cagedShape && this.cagedShape !== 'all') {
            const inside = candidates.filter((item) => this.isInCagedPosition(item.fret));
            if (inside.length) candidates = inside;
        }
        if (this.boxEnabled) {
            const box = this.getCurrentBox();
            if (box) {
                const inside = candidates.filter((item) => item.fret >= box.start && item.fret <= box.end);
                if (inside.length) candidates = inside;
            }
        } else if (this.mapMode === '3nps') {
            const shape = new Set(this.getCurrentThreeNpsPattern().map((item) => `${item.string},${item.fret}`));
            const inside = candidates.filter((item) => shape.has(`${item.string},${item.fret}`));
            if (inside.length) candidates = inside;
        } else {
            const shape = new Set((this.fingeringPositions || []).map((item) => `${item.string},${item.fret}`));
            const inside = candidates.filter((item) => shape.has(`${item.string},${item.fret}`));
            if (inside.length) candidates = inside;
        }
        if (!previous) {
            candidates.sort((a, b) => a.fret - b.fret || b.string - a.string);
            return candidates[0];
        }
        candidates.sort((a, b) => {
            const scoreA = Math.abs(a.fret - previous.fret) * 2 + Math.abs(a.string - previous.string);
            const scoreB = Math.abs(b.fret - previous.fret) * 2 + Math.abs(b.string - previous.string);
            return scoreA - scoreB || a.fret - b.fret;
        });
        return candidates[0];
    };

    proto.buildPlaybackPath = function (sequence, source) {
        if (!Array.isArray(sequence) || !sequence.length) return [];
        if (source === 'selected') {
            return this.buildSelectedPath(sequence);
        }
        const fingering = Array.isArray(this.fingeringPositions) && this.fingeringPositions.length
            ? this.fingeringPositions
            : this.buildFingeringPositions();
        let previous = null;
        return sequence.map((note) => {
            const midi = this.noteToMidi(note);
            let position = null;
            if (midi !== null) {
                const matches = fingering.filter((item) => item.midi === midi);
                if (matches.length) {
                    if (!previous) {
                        position = matches[0];
                    } else {
                        position = [...matches].sort((a, b) => {
                            const scoreA = Math.abs(a.fret - previous.fret) * 2 + Math.abs(a.string - previous.string);
                            const scoreB = Math.abs(b.fret - previous.fret) * 2 + Math.abs(b.string - previous.string);
                            return scoreA - scoreB || a.fret - b.fret;
                        })[0];
                    }
                } else {
                    position = this.choosePathPosition(midi, previous);
                }
            }
            if (position) previous = position;
            return {
                note,
                midi,
                string: position ? position.string : null,
                fret: position ? position.fret : null
            };
        });
    };

    proto.buildSelectedPath = function (sequence) {
        const activeColor = (this.selectedColor || '').toLowerCase();
        const entries = [];
        this.selectedPositions.forEach((positionKey) => {
            const selectionColor = (this.noteColors.get(positionKey) || '').toLowerCase();
            if (!selectionColor || selectionColor !== activeColor) return;
            const [stringRaw, fretRaw] = positionKey.split(',');
            const string = parseInt(stringRaw, 10);
            const fret = parseInt(fretRaw, 10);
            if (Number.isNaN(string) || Number.isNaN(fret) || !this.isFretVisible(fret)) return;
            const midi = this.getPositionMidi(string, fret);
            if (midi === null) return;
            entries.push({ note: this.midiToSharpNote(midi), midi, string, fret });
        });
        const direction = document.getElementById('directionBtn')?.dataset.direction || 'up';
        let path = entries;
        if (direction === 'down') path = [...entries].reverse();
        if (direction === 'updown' && entries.length > 1) path = [...entries, ...entries.slice(0, -1).reverse()];
        if (direction === 'downup' && entries.length > 1) {
            const descending = [...entries].reverse();
            path = [...descending, ...descending.slice(0, -1).reverse()];
        }
        if (sequence.length && path.length && path.length !== sequence.length) {
            return sequence.map((note, index) => path[index] || { note, midi: this.noteToMidi(note), string: null, fret: null });
        }
        return path.length ? path : sequence.map((note) => ({ note, midi: this.noteToMidi(note), string: null, fret: null }));
    };

    proto.highlightPathNote = function (pathNote, scheduledTime) {
        if (!pathNote || pathNote.string === null || pathNote.fret === null || !this.fretboard) {
            if (pathNote?.note) this.highlightPlayedNote(pathNote.note, scheduledTime);
            return;
        }
        const circle = this.fretboard.querySelector(`[data-string="${pathNote.string}"][data-position="${pathNote.fret}"] .note-circle`);
        if (!circle) return;
        const delayMs = Math.max(0, Math.round((scheduledTime - this.scalePlayer.audioContext.currentTime) * 1000));
        const startTimer = setTimeout(() => {
            circle.classList.add('playback-note');
            const endTimer = setTimeout(() => {
                circle.classList.remove('playback-note');
                this.playbackHighlightTimeouts.delete(endTimer);
            }, this.playbackHighlightDurationMs);
            this.playbackHighlightTimeouts.add(endTimer);
            this.playbackHighlightTimeouts.delete(startTimer);
        }, delayMs);
        this.playbackHighlightTimeouts.add(startTimer);
    };

    proto.renderNoteSequence = function (sequence) {
        const sequenceContainer = document.getElementById('noteSequenceDisplay');
        if (!sequenceContainer) return;
        sequenceContainer.innerHTML = '';
        const track = document.createElement('div');
        track.className = 'sequence-ribbon-track';
        sequenceContainer.appendChild(track);
        if (!Array.isArray(sequence) || sequence.length === 0) {
            const placeholder = document.createElement('span');
            placeholder.className = 'sequence-ribbon-placeholder';
            placeholder.textContent = 'no notes to play';
            track.appendChild(placeholder);
            return;
        }
        const playbackPath = Array.isArray(this.playbackPath) ? this.playbackPath : [];
        const path = playbackPath.length === sequence.length
            ? playbackPath
            : this.buildPlaybackPath(sequence, this.scalePlayer.playbackSource || 'scale');
        this.previewPath = path;
        sequence.forEach((note, index) => {
            const token = document.createElement('span');
            token.className = 'sequence-note';
            token.dataset.index = index.toString();
            const pathNote = path[index];
            token.textContent = this.formatPathChip(note, pathNote);
            track.appendChild(token);
        });
        this.shiftSequenceRibbon(0, false);
    };

    proto.refreshSequencePreview = function () {
        if (!this.scalePlayer || this.scalePlayer.isPlaying || !this.fretboard) return;
        if (this.sequencePreviewRestoreTimeout) {
            clearTimeout(this.sequencePreviewRestoreTimeout);
            this.sequencePreviewRestoreTimeout = null;
        }
        const sequence = this.generateScaleNoteSequence();
        this.playbackPath = this.buildPlaybackPath(sequence, 'scale');
        this.pathStepIndex = 0;
        this.renderNoteSequence(sequence);
    };

    proto.stepPlaybackPath = function (delta) {
        if (this.scalePlayer.isPlaying) return;
        const sequence = this.generateScaleNoteSequence();
        const path = this.buildPlaybackPath(sequence, 'scale');
        if (!path.length) return;
        this.previewPath = path;
        this.playbackPath = path;
        this.renderNoteSequence(sequence);
        this.pathStepIndex = (this.pathStepIndex + delta + path.length) % path.length;
        const pathNote = path[this.pathStepIndex];
        const ctx = this.ensureAudioContext();
        this.playNote(pathNote.note, ctx.currentTime);
        this.clearPlaybackHighlights();
        this.highlightPathNote(pathNote, ctx.currentTime);
        const sequenceContainer = document.getElementById('noteSequenceDisplay');
        sequenceContainer?.querySelectorAll('.sequence-note.current').forEach((token) => token.classList.remove('current'));
        const token = sequenceContainer?.querySelector(`.sequence-note[data-index="${this.pathStepIndex}"]`);
        if (token) {
            token.classList.add('current');
            this.shiftSequenceRibbon(this.pathStepIndex, true);
        }
    };

    proto.parseChordToken = function (token) {
        const match = String(token || '').trim().match(/^([A-Ga-g])([#b]?)(.*)$/);
        if (!match) return null;
        let root = match[1].toUpperCase() + (match[2] || '');
        if (match[2] === 'b') {
            const flatName = match[1].toUpperCase() + 'b';
            const flatIndex = this.notesFlat.indexOf(flatName);
            root = flatIndex === -1 ? match[1].toUpperCase() : this.notesSharp[flatIndex];
        }
        const quality = match[3].replace(/\s+/g, '').toLowerCase();
        let chord = 'major';
        if (quality === 'm' || quality === 'min' || quality === '-') chord = 'minor';
        else if (quality === 'dim' || quality === 'o') chord = 'diminished';
        else if (quality === 'aug' || quality === '+') chord = 'augmented';
        else if (quality === 'maj7' || quality === 'ma7' || quality === 'm7+' || quality === '\u03947') chord = 'maj7';
        else if (quality === 'm7' || quality === 'min7' || quality === '-7') chord = 'min7';
        else if (quality === '7') chord = '7';
        else if (quality === 'm7b5' || quality === 'min7b5' || quality === '\u00f8') chord = 'm7b5';
        else if (quality === 'dim7' || quality === 'o7') chord = 'dim7';
        else if (quality === '9') chord = '9';
        else if (quality === 'maj9') chord = 'maj9';
        else if (quality === 'm9' || quality === 'min9') chord = 'min9';
        else if (quality === 'sus2') chord = 'sus2';
        else if (quality === 'sus4' || quality === 'sus') chord = 'sus4';
        else if (quality === '7sus4') chord = '7sus4';
        else if (quality) return null;
        const displayRootIndex = this.noteNameToSemitone(root);
        const displayRoot = displayRootIndex === -1 ? root : this.notes[displayRootIndex];
        const suffix = {
            major: '',
            minor: 'm',
            diminished: 'dim',
            augmented: 'aug',
            maj7: 'maj7',
            min7: 'm7',
            '7': '7',
            m7b5: 'm7b5',
            dim7: 'dim7',
            '9': '9',
            maj9: 'maj9',
            min9: 'm9',
            sus2: 'sus2',
            sus4: 'sus4',
            '7sus4': '7sus4'
        }[chord] || '';
        return { token: `${displayRoot}${suffix}`, root, chord };
    };

    proto.isMinorPracticeKey = function () {
        return this.getCagedQuality() === 'minor' || this.currentScale === 'natural-minor' || this.currentScale === 'minor-pentatonic';
    };

    proto.getChangeRateBeats = function () {
        const beats = this.getBeatsPerBar();
        if (this.progression.rate === 'double') return beats * 2;
        if (this.progression.rate === 'half') return beats / 2;
        if (this.progression.rate === 'beat') return 1;
        return beats;
    };

    proto.parseProgressionToken = function (raw) {
        const text = String(raw || '').trim();
        if (!text) return null;
        if (text === '|') return { type: 'bar' };
        const holdMatch = text.match(/^-(?::(\d+(?:\.\d+)?))?$/);
        if (holdMatch) {
            return { type: 'hold', beats: holdMatch[1] ? parseFloat(holdMatch[1]) : null };
        }
        const durationMatch = text.match(/^(.*):(\d+(?:\.\d+)?)$/);
        const chordText = durationMatch ? durationMatch[1] : text;
        const chord = this.parseChordToken(chordText);
        if (!chord) return null;
        return {
            type: 'chord',
            chord,
            beats: durationMatch ? parseFloat(durationMatch[2]) : null
        };
    };

    proto.parseProgression = function (text) {
        return this.buildProgressionEvents(text);
    };

    proto.buildProgressionEvents = function (text) {
        const tokens = String(text || '')
            .replace(/\|/g, ' | ')
            .split(/[\s,]+/)
            .map((token) => this.parseProgressionToken(token))
            .filter(Boolean);
        const events = [];
        let lastChord = null;
        const pushEvent = (chord, beats, token, barIndex, attack) => {
            if (!chord || !(beats > 0)) return;
            events.push({
                token: chord.token,
                root: chord.root,
                chord: chord.chord,
                beats,
                startBeat: 0,
                barIndex,
                display: token,
                attack: attack !== false
            });
            lastChord = chord;
        };
        const hasBars = tokens.some((token) => token.type === 'bar');
        if (!hasBars) {
            const slot = this.getChangeRateBeats();
            tokens.forEach((token) => {
                if (token.type === 'hold') {
                    if (lastChord) pushEvent(lastChord, token.beats || slot, '-', null, false);
                } else if (token.type === 'chord') {
                    pushEvent(token.chord, token.beats || slot, token.chord.token, null, true);
                }
            });
        } else {
            const barBeats = this.getBeatsPerBar();
            const bars = [[]];
            tokens.forEach((token) => {
                if (token.type === 'bar') {
                    if (bars[bars.length - 1].length) bars.push([]);
                } else {
                    bars[bars.length - 1].push(token);
                }
            });
            if (!bars[bars.length - 1].length) bars.pop();
            bars.forEach((barTokens, barIndex) => {
                const explicit = barTokens.some((token) => token.beats != null);
                if (explicit) {
                    let used = 0;
                    barTokens.forEach((token) => {
                        const chord = token.type === 'hold' ? lastChord : token.chord;
                        const beats = token.beats != null ? token.beats : 1;
                        used += beats;
                        pushEvent(chord, beats, token.type === 'hold' ? '-' : token.chord.token, barIndex, token.type !== 'hold');
                    });
                    if (events.length && used < barBeats && events[events.length - 1].barIndex === barIndex) {
                        events[events.length - 1].beats += barBeats - used;
                    }
                } else if (barTokens.length) {
                    const slot = barBeats / barTokens.length;
                    barTokens.forEach((token) => {
                        const chord = token.type === 'hold' ? lastChord : token.chord;
                        pushEvent(chord, slot, token.type === 'hold' ? '-' : token.chord.token, barIndex, token.type !== 'hold');
                    });
                }
            });
        }
        let startBeat = 0;
        events.forEach((event) => {
            event.startBeat = startBeat;
            startBeat += event.beats;
        });
        this.progression.totalBeats = startBeat;
        return events;
    };

    proto.getProgressionEventIndexAt = function (beatPos) {
        const events = this.progression.chords;
        if (!events.length) return 0;
        const total = this.progression.totalBeats || 0;
        let pos = total > 0 ? ((beatPos % total) + total) % total : 0;
        for (let index = 0; index < events.length; index++) {
            pos -= events[index].beats;
            if (pos < -1e-6) return index;
        }
        return events.length - 1;
    };

    proto.getProgressionPresets = function () {
        const rootIndex = this.noteNameToSemitone(this.rootNote);
        const nameAt = (semitones) => this.notes[((rootIndex < 0 ? 0 : rootIndex) + semitones + 12) % 12];
        if (this.isMinorPracticeKey()) {
            const blues = [0, 0, 0, 0, 5, 5, 0, 0, 7, 5, 0, 7];
            return [
                { id: 'pop', label: 'i VI III VII', text: `${nameAt(0)}m ${nameAt(8)} ${nameAt(3)} ${nameAt(10)}` },
                { id: 'fifties', label: 'i VII VI V', text: `${nameAt(0)}m ${nameAt(10)} ${nameAt(8)} ${nameAt(7)}` },
                { id: 'axis', label: 'i VI VII', text: `${nameAt(0)}m ${nameAt(8)} ${nameAt(10)}` },
                { id: 'jazz', label: 'ii V i', text: `${nameAt(2)}m7b5 ${nameAt(7)}7 ${nameAt(0)}m7` },
                { id: 'blues', label: 'Blues', text: blues.map((step, index) => `${nameAt(step)}${index === 8 || index === 11 ? '7' : 'm7'}`).join(' ') }
            ];
        }
        const blues = [0, 0, 0, 0, 5, 5, 0, 0, 7, 5, 0, 7];
        return [
            { id: 'pop', label: 'I V vi IV', text: `${nameAt(0)} ${nameAt(7)} ${nameAt(9)}m ${nameAt(5)}` },
            { id: 'fifties', label: 'I vi IV V', text: `${nameAt(0)} ${nameAt(9)}m ${nameAt(5)} ${nameAt(7)}` },
            { id: 'axis', label: 'I IV V', text: `${nameAt(0)} ${nameAt(5)} ${nameAt(7)}` },
            { id: 'jazz', label: 'ii V I', text: `${nameAt(2)}m7 ${nameAt(7)}7 ${nameAt(0)}maj7` },
            { id: 'blues', label: 'Blues', text: blues.map((step) => `${nameAt(step)}7`).join(' ') }
        ];
    };

    proto.getProgressionPreset = function (name) {
        return this.getProgressionPresets().find((preset) => preset.id === name) || this.getProgressionPresets()[0];
    };

    proto.matchProgressionStyle = function (text) {
        const normalized = String(text || '').trim().replace(/\s+/g, ' ');
        if (!normalized) return null;
        const match = this.getProgressionPresets().find((preset) => preset.text === normalized);
        return match ? match.id : 'custom';
    };

    proto.applyProgressionStyle = function (style) {
        const preset = this.getProgressionPreset(style);
        this.progression.rate = 'bar';
        this.progression.style = preset.id;
        this.applyProgressionText(preset.text, true);
    };

    proto.cycleProgressionStyle = function () {
        const presets = this.getProgressionPresets();
        const ids = presets.map((preset) => preset.id);
        const current = this.progression.style;
        const next = ids.includes(current) ? ids[(ids.indexOf(current) + 1) % ids.length] : ids[0];
        this.applyProgressionStyle(next);
    };

    proto.reapplyProgressionPreset = function () {
        const preset = this.getProgressionPresets().find((item) => item.id === this.progression.style);
        if (!preset) return;
        this.applyProgressionText(preset.text, false);
    };

    proto.cycleChangeRate = function () {
        const ids = CHANGE_RATES.map((item) => item.id);
        const index = ids.indexOf(this.progression.rate);
        this.progression.rate = ids[(index + 1) % ids.length];
        this.applyProgressionText(this.progression.text, true);
    };

    proto.applyProgressionText = function (text, startIfReady) {
        const input = document.getElementById('progressionInput');
        this.progression.text = String(text || '').trim();
        this.progression.chords = this.buildProgressionEvents(this.progression.text);
        this.progression.style = this.matchProgressionStyle(this.progression.text);
        this.progression.index = 0;
        this.progression.step = 0;
        if (input && input.value !== this.progression.text) input.value = this.progression.text;
        this.renderProgression();
        if (this.transport.running && this.progression.chords.length) {
            this.armProgressionDownbeat();
        } else {
            this.progression.waitingForDownbeat = false;
            if (startIfReady && this.shouldTransportRun()) this.startTransport();
        }
        if (!this.transport.running) this.restoreProgressionOverlay();
        this.syncPracticeControls();
    };

    proto.renderProgression = function () {
        const display = document.getElementById('progressionDisplay');
        if (!display) return;
        display.innerHTML = '';
        if (!this.progression.chords.length) {
            display.textContent = 'No changes';
            return;
        }
        this.progression.chords.forEach((chord, index) => {
            if (index > 0 && chord.barIndex != null && chord.barIndex !== this.progression.chords[index - 1].barIndex) {
                const bar = document.createElement('span');
                bar.className = 'progression-bar';
                bar.textContent = '|';
                display.appendChild(bar);
            }
            const chip = document.createElement('span');
            chip.className = 'progression-chip' + (index === this.progression.index ? ' current' : '');
            chip.textContent = chord.display || chord.token;
            chip.title = `${chord.token} · ${chord.beats} beat${chord.beats === 1 ? '' : 's'}`;
            display.appendChild(chip);
        });
    };

    proto.armProgressionDownbeat = function () {
        if (!this.progression?.chords.length) {
            this.progression.waitingForDownbeat = false;
            return;
        }
        if (!this.transport.running) {
            this.progression.waitingForDownbeat = false;
            this.progression.step = 0;
            return;
        }
        this.progression.waitingForDownbeat = true;
        this.progression.step = 0;
        this.stopBackingVoices();
        this.restoreProgressionOverlay();
    };

    proto.setProgressionIndex = function (index, time) {
        if (!this.progression.chords.length) return;
        const nextIndex = ((index % this.progression.chords.length) + this.progression.chords.length) % this.progression.chords.length;
        const changed = nextIndex !== this.progression.index || !this.progression.overlayActive;
        this.progression.index = nextIndex;
        this.renderProgression();
        const current = this.progression.chords[nextIndex];
        if (this.currentMode === 'scale') {
            if (!this.progression.overlayActive) {
                this.progression.savedOverlay = this.overlayChord;
                this.progression.savedRoot = this.overlayChordRoot;
                this.progression.overlayActive = true;
            }
            this.overlayChordRoot = current.root;
            this.overlayChord = current.chord;
            this.applyOverlayChordTones();
            this.updateFretboardDisplayText();
        }
        if ((changed || time !== undefined) && current.attack !== false) {
            this.playBackingChord(current, time);
        }
    };

    proto.getBackingIntervals = function (chordInfo) {
        if (this.progression.backing === 'drone') return [0];
        if (this.progression.backing === 'vamp') {
            const intervals = this.chords[chordInfo.chord] || [0, 7];
            const fifth = intervals.find((interval) => interval === 7 || interval === 6 || interval === 8);
            return [0, fifth == null ? 7 : fifth];
        }
        return this.chords[chordInfo.chord] || [0, 4, 7];
    };

    proto.voiceBackingChord = function (rootIndex, intervals) {
        const unique = [...new Set(intervals.map((interval) => ((interval % 12) + 12) % 12))];
        const rootMidi = 48 + rootIndex;
        const notes = [rootMidi];
        unique.filter((interval) => interval !== 0).sort((a, b) => a - b).forEach((interval) => {
            notes.push(rootMidi + interval);
        });
        if (this.progression.backing === 'drone') notes.push(rootMidi + 12);
        else if (notes.length <= 3) notes.push(rootMidi + 12);
        return notes;
    };

    proto.getChordFifthInterval = function (chordInfo) {
        const intervals = this.chords[chordInfo?.chord] || [0, 4, 7];
        return intervals.find((interval) => interval === 7 || interval === 6 || interval === 8) ?? 7;
    };

    proto.restoreProgressionOverlay = function () {
        if (!this.progression?.overlayActive) return;
        this.overlayChord = this.progression.savedOverlay;
        this.overlayChordRoot = this.progression.savedRoot;
        this.progression.overlayActive = false;
        this.progression.index = 0;
        this.applyOverlayChordTones();
        this.updateFretboardDisplayText();
        this.updateViewTitle();
        this.renderProgression();
    };

    proto.playBackingChord = function (chordInfo, time) {
        if (!chordInfo || !this.isProgressionEnabled()) return;
        const ctx = this.ensureAudioContext();
        this.ensureAudioBus();
        const when = time === undefined ? ctx.currentTime : time;
        const rootIndex = this.noteNameToSemitone(chordInfo.root);
        if (rootIndex < 0) return;
        const hold = this.getChordHoldDuration(chordInfo);
        if (this.hasHarmonicBacking()) {
            const notes = this.voiceBackingChord(rootIndex, this.getBackingIntervals(chordInfo));
            this.releaseVoiceList(this.harmonyVoices, when, 0.1);
            notes.forEach((midi, offset) => {
                const strum = this.backingVoice === 'guitar' ? offset * 0.018 : offset * 0.008;
                this.playBackingVoiceNote(midi, when + strum, hold, this.audioBus.backingGain);
            });
        } else {
            this.releaseVoiceList(this.harmonyVoices, when, 0.1);
        }
        if (this.bassMode === 'root') {
            this.releaseVoiceList(this.bassVoices, when, 0.08);
            this.playBassNote(36 + rootIndex, when, hold);
        } else if (this.bassMode === 'pulse') {
            this.releaseVoiceList(this.bassVoices, when, 0.06);
            this.playBassPulse(chordInfo, 0, when);
        }
    };

    proto.playBassPulse = function (chordInfo, beatIndex, time) {
        if (!chordInfo || this.bassMode !== 'pulse' || !this.isProgressionEnabled()) return;
        const rootIndex = this.noteNameToSemitone(chordInfo.root);
        if (rootIndex < 0) return;
        const interval = beatIndex % 2 === 0 ? 0 : this.getChordFifthInterval(chordInfo);
        const beat = 60 / Math.max(40, this.metronome.tempo || 120);
        const duration = Math.max(0.28, beat * 0.82);
        this.playBassNote(36 + rootIndex + interval, time, duration);
    };

    proto.getCagedFretLetters = function () {
        const letters = {};
        if (!this.isCagedTuning()) return letters;
        ['C', 'A', 'G', 'E', 'D'].forEach((shapeName) => {
            this.getCagedInstances(shapeName).forEach((instance) => {
                for (let fret = instance.start; fret <= instance.end; fret++) {
                    letters[fret] = letters[fret] ? `${letters[fret]}${shapeName}` : shapeName;
                }
            });
        });
        return letters;
    };

    proto.formatPathChip = function (note, pathNote) {
        const label = this.formatNoteForDisplay(note);
        if (!pathNote || pathNote.string === null || pathNote.fret === null || pathNote.string === undefined || pathNote.fret === undefined) {
            return label;
        }
        return `${label}·${this.getStringNumber(pathNote.string)}·${pathNote.fret}`;
    };

    proto.getThreeNpsFingers = function () {
        const fingers = new Map();
        const fingerCycle = this.getFingerCycle();
        const pattern = this.getCurrentThreeNpsPattern();
        const byString = new Map();
        pattern.forEach((item) => {
            if (!byString.has(item.string)) byString.set(item.string, []);
            byString.get(item.string).push(item);
        });
        byString.forEach((notes) => {
            notes.sort((a, b) => a.fret - b.fret).forEach((item, index) => {
                fingers.set(`${item.string},${item.fret}`, fingerCycle[index % fingerCycle.length]);
            });
        });
        return fingers;
    };

    proto.getBoxWindows = function () {
        const boxes = [];
        if (this.isCagedTuning()) {
            ['C', 'A', 'G', 'E', 'D'].forEach((shapeName) => {
                this.getCagedInstances(shapeName).forEach((instance) => {
                    boxes.push({ start: instance.start, end: instance.end, label: shapeName });
                });
            });
        }
        if (!boxes.length) {
            const span = Math.min(4, this.fretEnd - this.fretStart);
            for (let start = this.fretStart; start <= this.fretEnd; start += Math.max(1, span)) {
                boxes.push({ start, end: Math.min(this.fretEnd, start + span), label: `${start}` });
            }
        }
        boxes.sort((a, b) => a.start - b.start || a.end - b.end);
        return boxes;
    };

    proto.getCurrentBox = function () {
        const boxes = this.getBoxWindows();
        if (!boxes.length) return null;
        this.boxIndex = ((this.boxIndex % boxes.length) + boxes.length) % boxes.length;
        return boxes[this.boxIndex];
    };

    proto.getCircleMapView = function () {
        if (this.mapMode === '3nps') return '3nps';
        if (this.mapMode === 'caged') return 'caged';
        if (this.showDegrees) return 'degrees';
        return this.useSharps ? 'sharps' : 'flats';
    };

    proto.getCircleMapViewLabel = function () {
        const view = MAP_VIEWS.find((item) => item.id === this.getCircleMapView());
        return view ? view.label : '♯';
    };

    proto.applyCircleMapView = function (view, persist) {
        const next = MAP_VIEWS.some((item) => item.id === view) ? view : (this.useSharps ? 'sharps' : 'flats');
        const rootIndex = Math.max(this.notesSharp.indexOf(this.rootNote), this.notesFlat.indexOf(this.rootNote));
        this.mapMode = next === 'caged' || next === '3nps' ? next : 'off';
        if (next === '3nps') this.npsIndex = this.getDefaultThreeNpsIndex();
        this.showDegrees = next === 'degrees';
        if (next === 'sharps') this.useSharps = true;
        if (next === 'flats') this.useSharps = false;
        this.notes = this.useSharps ? this.notesSharp : this.notesFlat;
        if (rootIndex !== -1) this.rootNote = this.notes[rootIndex];
        this.updateKeyButtons();
        if (this.currentMode === 'chord') this.updateFretboardDisplayText();
        else this.updateFretboardDisplay();
        this.refreshSequencePreview();
        this.syncPracticeControls();
        if (persist) {
            this.persistPlaybackParameter('mapView');
            this.persistPlaybackParameter('notation');
            this.persistPlaybackParameter('noteDegreeDisplay');
        }
    };

    proto.cycleCircleMapView = function () {
        const views = MAP_VIEWS.map((item) => item.id);
        const index = views.indexOf(this.getCircleMapView());
        this.applyCircleMapView(views[(index + 1) % views.length], true);
    };

    proto.restoreRememberedMapView = function () {
        if (!this.settings?.playbackMemory?.mapView) {
            original.updateNotationBasedOnKey.call(this);
            this.applyCircleMapView(this.useSharps ? 'sharps' : 'flats', false);
            return;
        }
        const remembered = this.getRememberedPlaybackValue('mapView', null);
        if (MAP_VIEWS.some((item) => item.id === remembered)) {
            this.applyCircleMapView(remembered, false);
            return;
        }
        if (this.showDegrees) this.applyCircleMapView('degrees', false);
        else this.applyCircleMapView(this.useSharps ? 'sharps' : 'flats', false);
    };

    proto.updateNotationBasedOnKey = function () {
        const currentView = this.drums ? this.getCircleMapView() : null;
        original.updateNotationBasedOnKey.call(this);
        if (!this.drums) return;
        if (currentView === 'degrees' || currentView === 'caged' || currentView === '3nps') {
            if (currentView === '3nps') this.npsIndex = this.getDefaultThreeNpsIndex();
            this.applyCircleMapView(currentView, false);
            return;
        }
        this.syncPracticeControls();
    };

    proto.applyMapLabels = function () {
        if (!this.fretboard || !this.drums) return;
        const letters = this.mapMode === 'caged' ? this.getCagedFretLetters() : {};
        this.fretboard.querySelectorAll('.fret-number[data-fret]').forEach((cell) => {
            const fret = parseInt(cell.dataset.fret, 10);
            cell.innerHTML = '';
            const number = document.createElement('span');
            number.textContent = String(fret);
            cell.appendChild(number);
            if (letters[fret]) {
                const mark = document.createElement('span');
                mark.className = 'fret-caged-letter';
                mark.textContent = letters[fret];
                cell.appendChild(mark);
            }
        });

        const fingers = this.mapMode === '3nps' && !this.boxEnabled ? this.getThreeNpsFingers() : null;
        this.fretboard.querySelectorAll('.note-circle').forEach((circle) => {
            circle.classList.toggle('finger-number', !!fingers);
            if (!fingers) return;
            const position = circle.closest('.position');
            if (!position) return;
            const key = `${position.dataset.string},${position.dataset.position}`;
            if (fingers.has(key) && this.isFretVisible(parseInt(position.dataset.position, 10))) {
                circle.textContent = String(fingers.get(key));
            }
        });

        const box = this.boxEnabled ? this.getCurrentBox() : null;
        const npsKeys = !box && this.mapMode === '3nps'
            ? new Set(this.getCurrentThreeNpsPattern().map((item) => `${item.string},${item.fret}`))
            : null;
        this.fretboard.querySelectorAll('.position, .fret-number[data-fret]').forEach((cell) => {
            const fret = parseInt(cell.dataset.position ?? cell.dataset.fret, 10);
            const string = cell.dataset.string;
            let outside = !!box && (Number.isNaN(fret) || fret < box.start || fret > box.end);
            if (npsKeys && string !== undefined) {
                outside = !npsKeys.has(`${string},${fret}`);
            }
            cell.classList.toggle('box-out', outside);
        });
    };

    proto.updateFretboardDisplayText = function () {
        original.updateFretboardDisplayText.call(this);
        this.applyMapLabels();
    };

    proto.updateFretboardDisplay = function () {
        original.updateFretboardDisplay.call(this);
        this.applyMapLabels();
    };

    proto.setFretWindow = function (start, end) {
        original.setFretWindow.call(this, start, end);
        this.persistFretRangeIfEnabled();
        this.refreshSequencePreview();
        this.applyMapLabels();
    };

    proto.resetNotes = function () {
        original.resetNotes.call(this);
        this.persistMarksIfEnabled();
    };

    proto.getCurrentPlaybackSettingValue = function (parameter) {
        if (parameter === 'meter') return this.meter || '4/4';
        if (parameter === 'fretRange') return { start: this.fretStart, end: this.fretEnd };
        if (parameter === 'marks') {
            return [...this.selectedPositions].map((positionKey) => ({
                key: positionKey,
                color: this.noteColors.get(positionKey) || this.selectedColor
            }));
        }
        if (parameter === 'mapView') return this.getCircleMapView();
        return original.getCurrentPlaybackSettingValue.call(this, parameter);
    };

    proto.persistPlaybackSettingsIfEnabled = function () {
        original.persistPlaybackSettingsIfEnabled.call(this);
        ['meter'].forEach((key) => {
            if (this.settings?.playbackMemory?.[key]) {
                this.rememberPlaybackParameter(key, this.getCurrentPlaybackSettingValue(key));
            }
        });
        this.persistFretRangeIfEnabled();
        this.persistMarksIfEnabled();
    };

    proto.persistFretRangeIfEnabled = function () {
        if (!this.settings?.playbackMemory?.fretRange) return;
        this.settings.rememberedPlayback.fretRange = { start: this.fretStart, end: this.fretEnd };
        this.saveSettings();
    };

    proto.persistMarksIfEnabled = function () {
        if (!this.settings?.playbackMemory?.marks) return;
        this.settings.rememberedPlayback.marks = this.getCurrentPlaybackSettingValue('marks');
        this.saveSettings();
    };

    proto.restoreRememberedMarks = function () {
        if (!this.settings?.playbackMemory?.marks) return;
        const marks = this.settings.rememberedPlayback?.marks;
        if (!Array.isArray(marks) || !this.fretboard) return;
        marks.forEach((mark) => {
            if (!mark?.key) return;
            this.selectedPositions.add(mark.key);
            this.noteColors.set(mark.key, mark.color || this.selectedColor);
        });
        this.restoreSelectedNotes();
    };

    proto.applyRememberedPlaybackSettings = function () {
        original.applyRememberedPlaybackSettings.call(this);
        this.meter = this.getRememberedPlaybackValue('meter', this.meter || '4/4');
        if (!METER_OPTIONS.includes(this.meter)) this.meter = '4/4';
        this.scalePlayer.countInBeats = this.getBeatsPerBar();
        if (this.drums && !Number.isFinite(parseInt(this.settings?.drumSteps, 10))) {
            this.drums.steps = this.getDefaultDrumStepCount();
            this.resizeDrumPattern();
        }
        if (this.settings?.playbackMemory?.fretRange) {
            const range = this.settings.rememberedPlayback?.fretRange;
            if (range) original.setFretWindow.call(this, range.start, range.end);
        }
        this.restoreRememberedMarks();
        this.restoreRememberedMapView();
        this.syncPracticeControls();
        this.renderDrumGrid();
        this.applyMapLabels();
    };

    proto.applyRememberedOverlaySettings = function () {
        original.applyRememberedOverlaySettings.call(this);
        this.applySharedViewFromHash();
        this.refreshSequencePreview();
        this.applyMapLabels();
    };

    proto.applyRememberedPracticeView = function () {
        this.syncPracticeControls();
    };

    proto.getControlGroupSummary = function (groupId) {
        if (groupId === 'tempo') {
            const tempo = String(this.metronome?.tempo || 120);
            const meter = this.meter || '4/4';
            return this.metronome?.isPlaying ? `${tempo} · ${meter} · on` : `${tempo} · ${meter}`;
        }
        if (groupId === 'drums' || groupId === 'beat') {
            const steps = this.getDrumStepCount();
            return this.drums?.enabled ? `${this.drums.preset} · ${this.drums.kit} · ${steps}` : `Off · ${steps}`;
        }
        if (groupId === 'changes' || groupId === 'chord-changes') {
            if (!this.progression?.chords.length) return this.isProgressionEnabled() ? 'On' : 'None';
            const chords = this.progression.text || this.progression.chords.map((chord) => chord.display || chord.token).join(' ');
            return this.isProgressionEnabled() ? `${chords} · on` : chords;
        }
        if (groupId === 'play' || groupId === 'pattern' || groupId === 'pattern-generator') {
            const parts = [];
            if (this.scalePlayer?.isPlaying) parts.push('Playing');
            if (this.scalePlayer?.countInEnabled) parts.push('Count-in');
            if (this.scalePlayer?.loopEnabled) parts.push('Loop');
            ['#notesPerBeat', '#octaveRange', '#directionBtn', '#patternBtn', '#intervalBtn', '#permDisplay'].forEach((selector) => {
                const text = document.querySelector(selector)?.textContent.trim();
                if (text) parts.push(text);
            });
            return parts.join(' · ') || 'Ready';
        }
        if (groupId === 'instrument') {
            const name = original.getControlGroupSummary.call(this, groupId);
            if (!this.isGuitarInstrument()) return name;
            const voice = GUITAR_VOICES.find((item) => item.id === this.guitarVoice) || GUITAR_VOICES[0];
            return `${name} · ${voice.label}`;
        }
        if (groupId === 'map') {
            const parts = [this.getCircleMapViewLabel()];
            if (this.mapMode === '3nps' && !this.boxEnabled) {
                parts.push(String((this.npsIndex || 0) + 1));
            }
            if (this.boxEnabled) {
                const box = this.getCurrentBox();
                parts.push(box ? `Box ${box.label}` : 'Box');
            }
            return parts.join(' · ');
        }
        return original.getControlGroupSummary.call(this, groupId);
    };

    proto.syncGuitarVoiceControl = function () {
        const available = this.isGuitarInstrument();
        const voice = GUITAR_VOICES.find((item) => item.id === this.guitarVoice) || GUITAR_VOICES[0];
        const select = document.getElementById('settingsGuitarVoice');
        const cluster = document.querySelector('.instrument-cluster');
        const player = document.querySelector('.player-cluster');
        if (cluster) cluster.classList.toggle('voice-unavailable', !available);
        if (player) player.classList.toggle('voice-unavailable', !available);
        document.querySelectorAll('.guitar-voice-btn').forEach((button) => {
            button.textContent = voice.label;
            button.disabled = !available;
            button.setAttribute('aria-label', `Guitar sound: ${voice.label}`);
            button.title = available ? 'Guitar sound' : 'Guitar sound is available on guitar';
        });
        if (select) {
            select.value = voice.id;
            select.disabled = !available;
        }
    };

    proto.setGuitarVoice = function (voice, persist = true, preview = false) {
        if (!GUITAR_VOICES.some((item) => item.id === voice)) return;
        this.guitarVoice = voice;
        this.pluckCache?.clear();
        if (persist) {
            this.settings.guitarVoice = voice;
            this.saveSettings();
        }
        this.syncGuitarVoiceControl();
        this.updateCollapsedGroupLabels();
        if (preview && this.isGuitarInstrument()) {
            this.ensureAudioContext();
            const index = this.noteNameToSemitone(this.rootNote);
            const name = this.notesSharp[index] || 'C';
            this.playNote(`${name}3`, this.scalePlayer.audioContext.currentTime);
        }
        if (preview && this.transport?.running && this.hasHarmonicBacking() && this.backingVoice === 'guitar' && this.progression.chords.length) {
            this.playBackingChord(this.progression.chords[this.progression.index]);
        }
    };

    proto.setInstrument = function (instrument) {
        original.setInstrument.call(this, instrument);
        this.pluckCache?.clear();
        this.syncGuitarVoiceControl();
    };

    proto.setScale = function (scale) {
        original.setScale.call(this, scale);
        this.refreshSequencePreview();
        this.applyMapLabels();
        this.reapplyProgressionPreset();
    };

    proto.updateCustomScale = function () {
        original.updateCustomScale.call(this);
        this.refreshSequencePreview();
        this.applyMapLabels();
    };

    proto.saveCurrentCustomScale = function () {
        const nameInput = document.getElementById('customScaleName');
        const name = (nameInput?.value || '').trim();
        if (!name) return;
        const intervals = Array.isArray(this.scales.custom) ? [...this.scales.custom] : [0];
        const existing = this.savedCustomScales.findIndex((item) => item.name === name);
        const entry = { name, intervals };
        if (existing >= 0) this.savedCustomScales[existing] = entry;
        else this.savedCustomScales.push(entry);
        this.settings.savedCustomScales = this.savedCustomScales;
        this.saveSettings();
        this.renderSavedCustomScales();
        if (nameInput) nameInput.value = '';
    };

    proto.loadSavedCustomScale = function (name) {
        const entry = this.savedCustomScales.find((item) => item.name === name);
        if (!entry) return;
        this.currentScale = 'custom';
        this.scales.custom = [...entry.intervals];
        const customIntervals = document.querySelector('.custom-intervals');
        if (customIntervals) customIntervals.style.display = 'flex';
        document.querySelectorAll('.scale-selector .scale-btn').forEach((button) => {
            button.classList.toggle('active', button.dataset.scale === 'custom');
        });
        document.querySelectorAll('.interval-btn').forEach((button) => {
            const interval = parseInt(button.dataset.interval, 10);
            button.classList.toggle('active', this.scales.custom.includes(interval));
            button.disabled = interval === 0;
        });
        this.updateScaleDisplay();
        this.updateViewTitle();
        this.refreshSequencePreview();
    };

    proto.renderSavedCustomScales = function () {
        const container = document.getElementById('savedCustomScales');
        if (!container) return;
        container.innerHTML = '';
        this.savedCustomScales.forEach((entry) => {
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'saved-scale-btn';
            button.textContent = entry.name;
            button.addEventListener('click', () => this.loadSavedCustomScale(entry.name));
            container.appendChild(button);
        });
    };

    proto.buildShareUrl = function () {
        const params = new URLSearchParams();
        params.set('key', this.rootNote || 'C');
        params.set('mode', this.currentMode || 'scale');
        params.set('scale', this.currentScale || 'major');
        if (this.currentMode === 'chord') params.set('chord', this.currentChord || 'major');
        if (this.overlayChord) {
            params.set('overlay', this.overlayChord);
            if (this.overlayChordRoot) params.set('overlayRoot', this.overlayChordRoot);
        }
        if (this.cagedChoice) params.set('caged', this.cagedChoice);
        params.set('frets', `${this.fretStart}-${this.fretEnd}`);
        params.set('tempo', String(this.metronome.tempo));
        params.set('meter', this.meter || '4/4');
        if (this.getDrumStepCount() !== this.getDefaultDrumStepCount()) params.set('drumSteps', String(this.getDrumStepCount()));
        if (this.progression.text) params.set('changes', this.progression.text);
        if (this.progression.rate && this.progression.rate !== 'bar') params.set('rate', this.progression.rate);
        if (this.isProgressionEnabled()) params.set('back', this.progression.backing || this.progression.backingStyle || 'chords');
        if (this.backingVoice && this.backingVoice !== 'pad') params.set('voice', this.backingVoice);
        if (this.bassMode && this.bassMode !== 'root') params.set('bass', this.bassMode);
        params.set('map', this.getCircleMapView());
        if (this.mapMode === '3nps') params.set('nps', String(this.npsIndex || 0));
        if (this.boxEnabled) params.set('box', String(this.boxIndex || 0));
        if (this.isLeftHanded) params.set('left', '1');
        params.set('instrument', this.currentInstrument || '6string');
        if (this.isGuitarInstrument() && this.guitarVoice && this.guitarVoice !== 'acoustic') {
            params.set('guitar', this.guitarVoice);
        }
        if (this.currentScale === 'custom' && Array.isArray(this.scales.custom)) {
            params.set('custom', this.scales.custom.join('.'));
        }
        const title = document.getElementById('viewTitle')?.value?.trim();
        if (title) params.set('title', title);
        if (this.selectedPositions.size) {
            params.set('marks', [...this.selectedPositions].map((key) => {
                const color = (this.noteColors.get(key) || this.selectedColor || '').replace('#', '');
                return `${key}:${color}`;
            }).join('_'));
        }
        const url = new URL(window.location.href);
        url.hash = params.toString();
        return url.toString();
    };

    proto.copyShareUrl = async function () {
        const shareUrl = this.buildShareUrl();
        const button = document.getElementById('shareViewBtn');
        try {
            if (navigator.clipboard?.writeText) {
                await navigator.clipboard.writeText(shareUrl);
            } else {
                window.prompt('Copy this view link', shareUrl);
            }
            if (button) {
                button.classList.add('copied');
                button.textContent = 'Copied';
                setTimeout(() => {
                    button.classList.remove('copied');
                    button.textContent = 'Share';
                }, 1400);
            }
        } catch (error) {
            window.prompt('Copy this view link', shareUrl);
        }
        window.history.replaceState(null, '', shareUrl);
    };

    proto.applySharedViewFromHash = function () {
        const raw = window.location.hash.replace(/^#/, '');
        if (!raw || !raw.includes('=')) return;
        const params = new URLSearchParams(raw);
        const instrument = params.get('instrument');
        if (instrument && instrument !== this.currentInstrument) {
            this.setInstrument(instrument);
        }
        const guitarVoice = params.get('guitar');
        if (GUITAR_VOICES.some((item) => item.id === guitarVoice)) {
            this.setGuitarVoice(guitarVoice, false);
        }
        const key = params.get('key');
        if (key && this.noteNameToSemitone(key) !== -1) {
            this.rootNote = this.notesSharp[this.noteNameToSemitone(key)] || key;
            this.setActiveKeyButtons(this.rootNote);
        }
        const mode = params.get('mode');
        if (mode === 'chord' || mode === 'scale') {
            this.currentMode = mode;
            document.querySelectorAll('.mode-btn[data-mode]').forEach((button) => {
                button.classList.toggle('active', button.dataset.mode === mode);
            });
            this.updateModeUI();
        }
        const custom = params.get('custom');
        if (custom) {
            this.scales.custom = custom.split('.').map((value) => parseInt(value, 10)).filter((value) => value >= 0 && value <= 11);
        }
        const scale = params.get('scale');
        if (scale && (scale === 'custom' || Array.isArray(this.scales[scale]))) {
            this.currentScale = scale;
            document.querySelectorAll('.scale-selector .scale-btn').forEach((button) => {
                button.classList.toggle('active', button.dataset.scale === scale);
            });
            const selectedScaleButton = document.querySelector(`.scale-selector .scale-btn[data-scale="${scale}"]`);
            const dropdown = selectedScaleButton?.closest('.major-modes-dropdown, .melodic-minor-dropdown, .harmonic-minor-dropdown, .pentatonic-dropdown, .symmetrical-dropdown, .special-scales-dropdown');
            const toggle = dropdown?.querySelector('.dropdown-toggle, .dropdown-btn');
            if (toggle) toggle.classList.add('active');
            const customIntervals = document.querySelector('.custom-intervals');
            if (customIntervals) customIntervals.style.display = scale === 'custom' ? 'flex' : 'none';
        }
        const chord = params.get('chord');
        if (chord && this.chords[chord]) this.currentChord = chord;
        if (params.get('left') === '1') {
            if (typeof this.setLeftHanded === 'function') this.setLeftHanded(true, false);
            else this.isLeftHanded = true;
        }
        this.updateNotationBasedOnKey();
        this.redrawCurrentView();
        const overlay = params.get('overlay');
        this.overlayChordRoot = params.get('overlayRoot') || null;
        this.setOverlayChord(overlay || 'off');
        this.setCagedShape(params.get('caged') || 'off');
        const frets = params.get('frets');
        if (frets && frets.includes('-')) {
            const [start, end] = frets.split('-').map((value) => parseInt(value, 10));
            original.setFretWindow.call(this, start, end);
        }
        const tempo = parseInt(params.get('tempo'), 10);
        if (!Number.isNaN(tempo)) this.metronome.tempo = clamp(tempo, 40, 300);
        const meter = params.get('meter');
        if (METER_OPTIONS.includes(meter)) this.meter = meter;
        const drumSteps = parseInt(params.get('drumSteps'), 10);
        if (Number.isFinite(drumSteps)) {
            this.drums.steps = clamp(drumSteps, 1, 16);
            this.resizeDrumPattern();
        } else if (METER_OPTIONS.includes(meter) && !Number.isFinite(parseInt(this.settings?.drumSteps, 10))) {
            this.drums.steps = this.getDefaultDrumStepCount();
            this.resizeDrumPattern();
        }
        const mapMode = params.get('map');
        if (MAP_VIEWS.some((item) => item.id === mapMode)) this.applyCircleMapView(mapMode, false);
        else if (mapMode === 'caged' || mapMode === '3nps') this.applyCircleMapView(mapMode, false);
        if (params.has('nps')) this.npsIndex = parseInt(params.get('nps'), 10) || 0;
        if (params.has('box')) {
            this.boxEnabled = true;
            this.boxIndex = parseInt(params.get('box'), 10) || 0;
        }
        const rate = params.get('rate');
        if (CHANGE_RATES.some((item) => item.id === rate)) this.progression.rate = rate;
        const changes = params.get('changes');
        if (changes) this.applyProgressionText(changes, false);
        const back = params.get('back');
        if (BACKING_MODES.some((item) => item.id === back) || BACKING_STYLES.some((item) => item.id === back)) {
            this.progression.enabled = true;
            this.progression.backing = back;
            this.progression.backingStyle = back;
        }
        const voice = params.get('voice');
        if (BACKING_VOICES.some((item) => item.id === voice)) this.backingVoice = voice;
        const bass = params.get('bass');
        if (BASS_MODES.some((item) => item.id === bass)) this.bassMode = bass;
        const marks = params.get('marks');
        if (marks) {
            marks.split('_').forEach((item) => {
                const [key, color] = item.split(':');
                if (!key) return;
                this.selectedPositions.add(key);
                this.noteColors.set(key, color ? `#${color}` : this.selectedColor);
            });
            this.restoreSelectedNotes();
        }
        const title = params.get('title');
        this.updateViewTitle();
        if (title) {
            const viewTitle = document.getElementById('viewTitle');
            if (viewTitle) viewTitle.value = title;
        }
        this.syncPracticeControls();
        this.renderDrumGrid();
        this.applyMapLabels();
    };

    proto.syncPracticeControls = function () {
        if (!this.drums || !this.progression || !this.volumes) return;
        const meterBtn = document.getElementById('meterBtn');
        if (meterBtn) meterBtn.textContent = this.meter || '4/4';
        const drumsToggle = document.getElementById('drumsToggle');
        if (drumsToggle) {
            drumsToggle.textContent = this.drums.enabled ? 'On' : 'Off';
            drumsToggle.classList.toggle('active', this.drums.enabled);
            drumsToggle.setAttribute('aria-pressed', this.drums.enabled ? 'true' : 'false');
        }
        const drumPresetBtn = document.getElementById('drumPresetBtn');
        if (drumPresetBtn) {
            const preset = DRUM_PRESETS.find((item) => item.id === this.drums.preset);
            drumPresetBtn.textContent = preset ? preset.label : 'Custom';
            drumPresetBtn.classList.toggle('active', !!preset);
        }
        const kitBtn = document.getElementById('drumKitBtn');
        if (kitBtn) kitBtn.textContent = this.drums.kit;
        this.updateDrumKitTone();
        const drumStepsBtn = document.getElementById('drumStepsBtn');
        if (drumStepsBtn) drumStepsBtn.textContent = String(this.getDrumStepCount());
        const backingToggle = document.getElementById('backingToggle');
        if (backingToggle) {
            const backingOn = this.isProgressionEnabled();
            backingToggle.textContent = backingOn ? 'On' : 'Off';
            backingToggle.classList.toggle('active', backingOn);
            backingToggle.setAttribute('aria-pressed', backingOn ? 'true' : 'false');
        }
        const progressionPresetBtn = document.getElementById('progressionPresetBtn');
        if (progressionPresetBtn) {
            const preset = this.getProgressionPresets().find((item) => item.id === this.progression.style);
            progressionPresetBtn.textContent = preset ? preset.label : (this.progression.style === 'custom' ? 'Custom' : 'Preset');
            progressionPresetBtn.classList.toggle('active', !!this.progression.chords.length);
        }
        const changeRateBtn = document.getElementById('changeRateBtn');
        if (changeRateBtn) {
            const rate = CHANGE_RATES.find((item) => item.id === this.progression.rate) || CHANGE_RATES[1];
            changeRateBtn.textContent = rate.label;
            changeRateBtn.classList.toggle('active', !!this.progression.chords.length && !String(this.progression.text).includes('|'));
        }
        const backingStyleBtn = document.getElementById('backingStyleBtn');
        if (backingStyleBtn) {
            const style = BACKING_STYLES.find((item) => item.id === (this.progression.backingStyle || 'chords')) || BACKING_STYLES[0];
            backingStyleBtn.textContent = style.label;
            backingStyleBtn.classList.toggle('active', this.isProgressionEnabled() && style.id !== 'off');
        }
        const backingVoiceBtn = document.getElementById('backingVoiceBtn');
        if (backingVoiceBtn) {
            const voice = BACKING_VOICES.find((item) => item.id === this.backingVoice) || BACKING_VOICES[0];
            backingVoiceBtn.textContent = voice.label;
            backingVoiceBtn.classList.toggle('active', this.hasHarmonicBacking());
        }
        const bassBtn = document.getElementById('bassBtn');
        if (bassBtn) {
            const bass = BASS_MODES.find((item) => item.id === this.bassMode) || BASS_MODES[0];
            bassBtn.textContent = bass.label;
            bassBtn.classList.toggle('active', bass.id !== 'off' && this.isProgressionEnabled());
        }
        const backingVoiceSelect = document.getElementById('settingsBackingVoice');
        const bassModeSelect = document.getElementById('settingsBassMode');
        if (backingVoiceSelect) backingVoiceSelect.value = this.backingVoice || 'pad';
        if (bassModeSelect) bassModeSelect.value = this.bassMode || 'root';
        this.syncGuitarVoiceControl();
        const mapViewBtn = document.getElementById('mapViewBtn');
        if (mapViewBtn) {
            const view = MAP_VIEWS.find((item) => item.id === this.getCircleMapView()) || MAP_VIEWS[0];
            mapViewBtn.textContent = view.label;
            mapViewBtn.classList.toggle('active', view.id !== 'sharps' && view.id !== 'flats');
            mapViewBtn.setAttribute('aria-label', `Note labels: ${view.label}`);
        }
        const boxToggle = document.getElementById('boxToggle');
        if (boxToggle) {
            boxToggle.classList.toggle('active', this.boxEnabled);
            boxToggle.setAttribute('aria-pressed', this.boxEnabled ? 'true' : 'false');
        }
        const clickVolume = document.getElementById('settingsClickVolume');
        const instrumentVolume = document.getElementById('settingsInstrumentVolume');
        const drumsVolume = document.getElementById('settingsDrumsVolume');
        const backingVolume = document.getElementById('settingsBackingVolume');
        const bassVolume = document.getElementById('settingsBassVolume');
        if (clickVolume) clickVolume.value = String(Math.round((this.volumes.click || 0) * 100));
        if (instrumentVolume) instrumentVolume.value = String(Math.round((this.volumes.instrument || 0) * 100));
        if (drumsVolume) drumsVolume.value = String(Math.round((this.volumes.drums || 0) * 100));
        if (backingVolume) backingVolume.value = String(Math.round((this.volumes.backing || 0) * 100));
        if (bassVolume) bassVolume.value = String(Math.round((this.volumes.bass || 0) * 100));
        const meterCheck = document.getElementById('settingsPersistMeter');
        const fretCheck = document.getElementById('settingsPersistFretRange');
        const marksCheck = document.getElementById('settingsPersistMarks');
        if (meterCheck) meterCheck.checked = !!this.settings.playbackMemory.meter;
        if (fretCheck) fretCheck.checked = !!this.settings.playbackMemory.fretRange;
        if (marksCheck) marksCheck.checked = !!this.settings.playbackMemory.marks;
        this.updateMetronomeDisplay();
        this.renderProgression();
        this.updateCollapsedGroupLabels();
    };

    proto.bindPracticeControls = function () {
        const meterBtn = document.getElementById('meterBtn');
        meterBtn?.addEventListener('click', () => {
            const previousMeter = this.meter;
            const index = METER_OPTIONS.indexOf(this.meter);
            this.meter = METER_OPTIONS[(index + 1) % METER_OPTIONS.length];
            this.scalePlayer.countInBeats = this.getBeatsPerBar();
            if (!Number.isFinite(parseInt(this.settings?.drumSteps, 10)) && this.getDrumStepCount() === this.getDefaultDrumStepCount(previousMeter)) {
                this.drums.steps = this.getDefaultDrumStepCount();
            }
            this.resizeDrumPattern();
            this.rememberPlaybackParameter('meter', this.meter);
            this.renderDrumGrid();
            if (this.progression.text) this.applyProgressionText(this.progression.text, false);
            this.syncPracticeControls();
        });

        document.getElementById('stepPrevBtn')?.addEventListener('click', () => this.stepPlaybackPath(-1));
        document.getElementById('stepNextBtn')?.addEventListener('click', () => this.stepPlaybackPath(1));
        document.getElementById('shareViewBtn')?.addEventListener('click', () => this.copyShareUrl());

        document.getElementById('drumsToggle')?.addEventListener('click', () => {
            this.ensureAudioContext();
            this.drums.enabled = !this.drums.enabled;
            if (this.drums.enabled) this.startTransport();
            else if (!this.shouldTransportRun()) this.stopTransport();
            this.syncPracticeControls();
        });
        document.getElementById('drumPresetBtn')?.addEventListener('click', () => this.cycleDrumPreset());
        document.getElementById('drumKitBtn')?.addEventListener('click', () => {
            const index = DRUM_KITS.indexOf(this.drums.kit);
            this.drums.kit = DRUM_KITS[(index + 1) % DRUM_KITS.length];
            this.settings.drumKit = this.drums.kit;
            this.saveSettings();
            this.syncPracticeControls();
            this.playDrumKitPreview();
        });
        document.getElementById('drumStepsDec')?.addEventListener('click', () => this.setDrumStepCount(this.getDrumStepCount() - 1));
        document.getElementById('drumStepsInc')?.addEventListener('click', () => this.setDrumStepCount(this.getDrumStepCount() + 1));

        const progressionInput = document.getElementById('progressionInput');
        progressionInput?.addEventListener('change', () => this.applyProgressionText(progressionInput.value, true));
        progressionInput?.addEventListener('keydown', (event) => {
            if (event.key === 'Enter') {
                event.preventDefault();
                this.applyProgressionText(progressionInput.value, true);
            }
        });
        document.getElementById('progressionPresetBtn')?.addEventListener('click', () => this.cycleProgressionStyle());
        document.getElementById('changeRateBtn')?.addEventListener('click', () => this.cycleChangeRate());
        document.querySelectorAll('.key-btn').forEach((button) => {
            button.addEventListener('click', () => this.reapplyProgressionPreset());
        });
        document.getElementById('backingToggle')?.addEventListener('click', () => {
            this.ensureAudioContext();
            if (this.isProgressionEnabled()) {
                this.progression.backingStyle = this.progression.backing;
                this.progression.backing = 'off';
                this.progression.enabled = false;
                this.stopBackingVoices();
            } else {
                this.progression.enabled = true;
                this.progression.backing = this.progression.backingStyle || 'chords';
            }
            const wasRunning = this.transport.running;
            if (this.shouldTransportRun()) {
                if (wasRunning && this.isProgressionEnabled() && this.progression.chords.length) {
                    this.armProgressionDownbeat();
                }
                this.startTransport();
            } else {
                this.progression.waitingForDownbeat = false;
                this.stopTransport();
            }
            this.syncPracticeControls();
        });
        document.getElementById('backingStyleBtn')?.addEventListener('click', () => {
            const ids = BACKING_STYLES.map((item) => item.id);
            const current = this.progression.backingStyle || 'chords';
            const index = Math.max(0, ids.indexOf(current));
            const next = ids[(index + 1) % ids.length];
            this.progression.backingStyle = next;
            if (this.isProgressionEnabled()) {
                this.progression.backing = next;
                if (this.transport.running && !this.progression.waitingForDownbeat && this.progression.chords.length) {
                    this.playBackingChord(this.progression.chords[this.progression.index]);
                } else if (next === 'off') {
                    this.releaseVoiceList(this.harmonyVoices, undefined, 0.1);
                }
            }
            this.syncPracticeControls();
        });
        const setBackingVoice = (voice) => {
            if (!BACKING_VOICES.some((item) => item.id === voice)) return;
            this.backingVoice = voice;
            this.settings.backingVoice = voice;
            this.saveSettings();
            if (this.transport.running && !this.progression.waitingForDownbeat && this.hasHarmonicBacking() && this.progression.chords.length) {
                this.playBackingChord(this.progression.chords[this.progression.index]);
            }
            this.syncPracticeControls();
        };
        const setBassMode = (mode) => {
            if (!BASS_MODES.some((item) => item.id === mode)) return;
            this.bassMode = mode;
            this.settings.bassMode = mode;
            this.saveSettings();
            this.releaseVoiceList(this.bassVoices, undefined, 0.08);
            if (this.transport.running && !this.progression.waitingForDownbeat && this.isProgressionEnabled() && this.progression.chords.length) {
                const chord = this.progression.chords[this.progression.index];
                if (this.bassMode === 'root') this.playBassNote(36 + this.noteNameToSemitone(chord.root), this.ensureAudioContext().currentTime, this.getChordHoldDuration(chord));
                else if (this.bassMode === 'pulse') this.playBassPulse(chord, 0, this.ensureAudioContext().currentTime);
            }
            this.syncPracticeControls();
        };
        document.getElementById('backingVoiceBtn')?.addEventListener('click', () => {
            const index = BACKING_VOICES.findIndex((item) => item.id === this.backingVoice);
            setBackingVoice(BACKING_VOICES[(index + 1) % BACKING_VOICES.length].id);
        });
        document.getElementById('bassBtn')?.addEventListener('click', () => {
            const index = BASS_MODES.findIndex((item) => item.id === this.bassMode);
            setBassMode(BASS_MODES[(index + 1) % BASS_MODES.length].id);
        });
        document.getElementById('settingsBackingVoice')?.addEventListener('change', (event) => {
            setBackingVoice(event.target.value);
        });
        document.getElementById('settingsBassMode')?.addEventListener('change', (event) => {
            setBassMode(event.target.value);
        });
        document.querySelectorAll('.guitar-voice-btn').forEach((button) => {
            button.addEventListener('click', () => {
                const index = GUITAR_VOICES.findIndex((item) => item.id === this.guitarVoice);
                this.setGuitarVoice(GUITAR_VOICES[(index + 1) % GUITAR_VOICES.length].id, true, true);
            });
        });
        document.getElementById('settingsGuitarVoice')?.addEventListener('change', (event) => {
            this.setGuitarVoice(event.target.value, true, true);
        });
        document.getElementById('mapViewBtn')?.addEventListener('click', () => this.cycleCircleMapView());
        document.getElementById('boxToggle')?.addEventListener('click', () => {
            this.boxEnabled = !this.boxEnabled;
            this.syncPracticeControls();
            this.applyMapLabels();
            this.refreshSequencePreview();
        });
        document.getElementById('boxPrevBtn')?.addEventListener('click', () => {
            if (!this.boxEnabled && this.mapMode === '3nps') this.npsIndex -= 1;
            else {
                this.boxEnabled = true;
                this.boxIndex -= 1;
            }
            this.syncPracticeControls();
            this.applyMapLabels();
            this.refreshSequencePreview();
        });
        document.getElementById('boxNextBtn')?.addEventListener('click', () => {
            if (!this.boxEnabled && this.mapMode === '3nps') this.npsIndex += 1;
            else {
                this.boxEnabled = true;
                this.boxIndex += 1;
            }
            this.syncPracticeControls();
            this.applyMapLabels();
            this.refreshSequencePreview();
        });

        document.getElementById('saveCustomScaleBtn')?.addEventListener('click', () => this.saveCurrentCustomScale());
        document.getElementById('customScaleName')?.addEventListener('keydown', (event) => {
            if (event.key === 'Enter') {
                event.preventDefault();
                this.saveCurrentCustomScale();
            }
        });

        const bindVolume = (id, key) => {
            const input = document.getElementById(id);
            input?.addEventListener('input', () => {
                this.volumes[key] = clamp(parseInt(input.value, 10) || 0, 0, 100) / 100;
                this.settings.volumes[key] = this.volumes[key];
                this.applyVolumes();
                this.saveSettings();
            });
        };
        bindVolume('settingsClickVolume', 'click');
        bindVolume('settingsInstrumentVolume', 'instrument');
        bindVolume('settingsDrumsVolume', 'drums');
        bindVolume('settingsBackingVolume', 'backing');
        bindVolume('settingsBassVolume', 'bass');

        const bindRemember = (id, key) => {
            const checkbox = document.getElementById(id);
            checkbox?.addEventListener('change', () => {
                this.settings.playbackMemory[key] = checkbox.checked;
                if (checkbox.checked) {
                    this.rememberPlaybackParameter(key, this.getCurrentPlaybackSettingValue(key));
                } else {
                    delete this.settings.rememberedPlayback[key];
                    this.saveSettings();
                }
            });
        };
        bindRemember('settingsPersistMeter', 'meter');
        bindRemember('settingsPersistFretRange', 'fretRange');
        bindRemember('settingsPersistMarks', 'marks');

        window.addEventListener('hashchange', () => {
            this.applySharedViewFromHash();
            this.refreshSequencePreview();
        });
        this.fretboard?.addEventListener('click', () => {
            setTimeout(() => this.persistMarksIfEnabled(), 260);
        });
        this.fretboard?.addEventListener('dblclick', () => {
            setTimeout(() => this.persistMarksIfEnabled(), 0);
        });
    };
})();
