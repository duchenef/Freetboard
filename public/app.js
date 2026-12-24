class FretboardVisualizer {
    constructor(container) {
        this.container = container;
        this.strings = 6;
        this.frets = 24;
        this.selectedPositions = new Set();
        this.scalePositions = new Set();
        this.rootNote = 'C';
        this.currentScale = 'major';
        this.currentMode = 'scale';
        this.currentChord = 'major';
        this.overlayChord = null;
        this.overlayChordRoot = null;
        this.overlayPositions = new Set();
        this.cagedChoice = null;
        this.cagedShape = null;
        this.cagedTonePositions = new Set();
        this.cagedWindows = [];
        this.fretStart = 0;
        this.fretEnd = this.getDefaultFretEnd();
        this.currentStringGroup = '123';
        this.useSharps = true; // Default to sharp notation
        this.showDegrees = false; // Default to note names
        this.tuningOffset = 0; // Number of half steps from standard tuning
        this.currentInstrument = '6string';
        this.selectedColor = '#006400'; // Default color for selected notes
        this.noteColors = new Map(); // Store colors for individual notes
        this.isLeftHanded = false;
        
        // Add notes per beat property
        this.notesPerBeat = 1;
        this.notesPerBeatOptions = [1, 2, 3, 4, 6];
        
        // Add octave range property
        this.scaleOctaveRange = 1;
        this.octaveRangeOptions = [1, 2, 3];
        this.settingsStorageKey = 'freetboardUserSettings';
        this.settings = this.loadSettings();
        this.excludeOpenStringsFromFlashing = !!this.settings.excludeOpenStringsFromFlashing;
        this.currentInstrument = this.settings.defaultInstrument;
        this.rootNote = this.settings.defaultRootNote;
        this.currentScale = this.settings.defaultScale;
        this.notesPerBeat = this.getRememberedPlaybackValue('notesPerBeat', 1);
        
        // Define tunings for different instruments
        this.instrumentTunings = {
            '6string': {
                name: '6 String Guitar',
                strings: 6,
                tuning: ['E4', 'B3', 'G3', 'D3', 'A2', 'E2'],  // High to low
                stringGroups: {
                    '123': [0, 1, 2],  // EBG
                    '234': [1, 2, 3],  // BGD
                    '345': [2, 3, 4],  // GDA
                    '456': [3, 4, 5]   // DAE
                }
            },
            '6string-drop-d': {
                name: '6 String Guitar (Drop D)',
                strings: 6,
                tuning: ['E4', 'B3', 'G3', 'D3', 'A2', 'D2'],  // High to low
                stringGroups: {
                    '123': [0, 1, 2],
                    '234': [1, 2, 3],
                    '345': [2, 3, 4],
                    '456': [3, 4, 5]
                }
            },
            '6string-drop-c': {
                name: '6 String Guitar (Drop C)',
                strings: 6,
                tuning: ['D4', 'A3', 'F3', 'C3', 'G2', 'C2'],  // High to low
                stringGroups: {
                    '123': [0, 1, 2],
                    '234': [1, 2, 3],
                    '345': [2, 3, 4],
                    '456': [3, 4, 5]
                }
            },
            '6string-double-drop-d': {
                name: '6 String Guitar (Double Drop D)',
                strings: 6,
                tuning: ['D4', 'B3', 'G3', 'D3', 'A2', 'D2'],  // High to low
                stringGroups: {
                    '123': [0, 1, 2],
                    '234': [1, 2, 3],
                    '345': [2, 3, 4],
                    '456': [3, 4, 5]
                }
            },
            '6string-dadgad': {
                name: '6 String Guitar (DADGAD)',
                strings: 6,
                tuning: ['D4', 'A3', 'G3', 'D3', 'A2', 'D2'],  // High to low
                stringGroups: {
                    '123': [0, 1, 2],
                    '234': [1, 2, 3],
                    '345': [2, 3, 4],
                    '456': [3, 4, 5]
                }
            },
            '6string-open-e': {
                name: '6 String Guitar (Open E)',
                strings: 6,
                tuning: ['E4', 'B3', 'G#3', 'E3', 'B2', 'E2'],  // High to low
                stringGroups: {
                    '123': [0, 1, 2],
                    '234': [1, 2, 3],
                    '345': [2, 3, 4],
                    '456': [3, 4, 5]
                }
            },
            '6string-open-g': {
                name: '6 String Guitar (Open G)',
                strings: 6,
                tuning: ['D4', 'B3', 'G3', 'D3', 'G2', 'D2'],  // High to low
                stringGroups: {
                    '123': [0, 1, 2],
                    '234': [1, 2, 3],
                    '345': [2, 3, 4],
                    '456': [3, 4, 5]
                }
            },
            'baritone-6string': {
                name: 'Baritone 6 String Guitar',
                strings: 6,
                tuning: ['B3', 'F#3', 'D3', 'A2', 'E2', 'B1'],  // High to low
                stringGroups: {
                    '123': [0, 1, 2],  // B F# D
                    '234': [1, 2, 3],  // F# D A
                    '345': [2, 3, 4],  // D A E
                    '456': [3, 4, 5]   // A E B
                }
            },
            'bass': {
                name: '4 String Bass Guitar',
                strings: 4,
                tuning: ['G2', 'D2', 'A1', 'E1'],  // High to low
                stringGroups: {
                    '123': [0, 1, 2],  // GDA
                    '234': [1, 2, 3]   // DAE
                }
            },
            '5stringbass': {
                name: '5 String Bass Guitar',
                strings: 5,
                tuning: ['G2', 'D2', 'A1', 'E1', 'B0'],  // High to low
                stringGroups: {
                    '123': [0, 1, 2],  // GDA
                    '234': [1, 2, 3],  // DAE
                    '345': [2, 3, 4]   // AEB
                }
            },
            '6stringbass': {
                name: '6 String Bass Guitar',
                strings: 6,
                tuning: ['C3', 'G2', 'D2', 'A1', 'E1', 'B0'],  // High to low
                stringGroups: {
                    '123': [0, 1, 2],
                    '234': [1, 2, 3],
                    '345': [2, 3, 4],
                    '456': [3, 4, 5]
                }
            },
            '7string': {
                name: '7 String Guitar',
                strings: 7,
                tuning: ['E4', 'B3', 'G3', 'D3', 'A2', 'E2', 'B1'],  // High to low
                stringGroups: {
                    '123': [0, 1, 2],  // EBG
                    '234': [1, 2, 3],  // BGD
                    '345': [2, 3, 4],  // GDA
                    '456': [3, 4, 5],  // DAE
                    '567': [4, 5, 6]   // AEB
                }
            },
            '8string': {
                name: '8 String Guitar',
                strings: 8,
                tuning: ['E4', 'B3', 'G3', 'D3', 'A2', 'E2', 'B1', 'F#1'],  // High to low
                stringGroups: {
                    '123': [0, 1, 2],  // EBG
                    '234': [1, 2, 3],  // BGD
                    '345': [2, 3, 4],  // GDA
                    '456': [3, 4, 5],  // DAE
                    '567': [4, 5, 6],  // AEB
                    '678': [5, 6, 7]   // EBF#
                }
            },
            'ukulele': {
                name: 'Ukulele',
                strings: 4,
                tuning: ['A4', 'E4', 'C4', 'G4'],
                stringGroups: {
                    '123': [0, 1, 2],
                    '234': [1, 2, 3]
                }
            },
            'baritone-ukulele': {
                name: 'Ukulele, baritone',
                strings: 4,
                tuning: ['E4', 'B3', 'G3', 'D3'],
                stringGroups: {
                    '123': [0, 1, 2],
                    '234': [1, 2, 3]
                }
            },
            'mandolin': {
                name: 'Mandolin',
                strings: 4,
                tuning: ['E5', 'A4', 'D4', 'G3'],
                stringGroups: {
                    '123': [0, 1, 2],
                    '234': [1, 2, 3]
                }
            },
            'banjo5': {
                name: 'Banjo, 5-string',
                strings: 5,
                tuning: ['D4', 'B3', 'G3', 'D3', 'G4'],
                stringNumbers: [1, 2, 3, 4, 5],
                stringGroups: {
                    '123': [0, 1, 2],
                    '234': [1, 2, 3],
                    '345': [2, 3, 4]
                }
            },
            'tenor-banjo': {
                name: 'Banjo, 4-string',
                strings: 4,
                tuning: ['A4', 'D4', 'G3', 'C3'],
                stringGroups: {
                    '123': [0, 1, 2],
                    '234': [1, 2, 3]
                }
            },
            'irish-bouzouki': {
                name: 'Irish Bouzouki',
                strings: 4,
                tuning: ['D4', 'A3', 'D3', 'G2'],
                stringGroups: {
                    '123': [0, 1, 2],
                    '234': [1, 2, 3]
                }
            },
            'oud-arabic': {
                name: 'Oud, Arabic',
                strings: 6,
                tuning: ['C4', 'G3', 'D3', 'A2', 'F2', 'C2'],
                stringGroups: {
                    '123': [0, 1, 2],
                    '234': [1, 2, 3],
                    '345': [2, 3, 4],
                    '456': [3, 4, 5]
                }
            },
            'oud-turkish': {
                name: 'Oud, Turkish',
                strings: 6,
                tuning: ['D4', 'A3', 'E3', 'B2', 'G2', 'D2'],
                stringGroups: {
                    '123': [0, 1, 2],
                    '234': [1, 2, 3],
                    '345': [2, 3, 4],
                    '456': [3, 4, 5]
                }
            },
            'mandola': {
                name: 'Mandola',
                strings: 4,
                tuning: ['A4', 'D4', 'G3', 'C3'],
                stringGroups: {
                    '123': [0, 1, 2],
                    '234': [1, 2, 3]
                }
            },
            'mandocello': {
                name: 'Mandocello',
                strings: 4,
                tuning: ['A3', 'D3', 'G2', 'C2'],
                stringGroups: {
                    '123': [0, 1, 2],
                    '234': [1, 2, 3]
                }
            },
            'dulcimer': {
                name: 'Dulcimer, appalachian',
                strings: 3,
                tuning: ['D4', 'A3', 'D3'],
                stringGroups: {
                    '123': [0, 1, 2]
                }
            },
            'guitalele': {
                name: 'Guitalele',
                strings: 6,
                tuning: ['A4', 'E4', 'C4', 'G3', 'D3', 'A2'],
                stringGroups: {
                    '123': [0, 1, 2],
                    '234': [1, 2, 3],
                    '345': [2, 3, 4],
                    '456': [3, 4, 5]
                }
            }
        };
        
        // Set initial tuning
        this.standardTuning = this.instrumentTunings[this.currentInstrument].tuning.map(note => this.normalizeTuningNote(note));
        this.openStrings = [...this.standardTuning];
        
        // All possible notes in both sharp and flat notation
        this.notesSharp = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
        this.notesFlat = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
        this.notes = this.notesSharp; // Default to sharp notation
        
        // Scale patterns (intervals from root)
        this.scales = {
            'major': [0, 2, 4, 5, 7, 9, 11],
            'natural-minor': [0, 2, 3, 5, 7, 8, 10],
            'harmonic-minor': [0, 2, 3, 5, 7, 8, 11],
            'melodic-minor': [0, 2, 3, 5, 7, 9, 11],
            'dorian-b2': [0, 1, 3, 5, 7, 9, 10],
            'lydian-augmented': [0, 2, 4, 6, 8, 9, 11],
            'lydian-dominant': [0, 2, 4, 6, 7, 9, 10],
            'mixolydian-b6': [0, 2, 4, 5, 7, 8, 10],
            'locrian-sharp2': [0, 2, 3, 5, 6, 8, 10],
            'altered': [0, 1, 3, 4, 6, 8, 10],
            'harmonic-minor': [0, 2, 3, 5, 7, 8, 11],
            'locrian-natural6': [0, 1, 3, 5, 6, 9, 10],
            'ionian-augmented': [0, 2, 4, 5, 8, 9, 11],
            'dorian-sharp4': [0, 2, 3, 6, 7, 9, 10],
            'phrygian-dominant': [0, 1, 4, 5, 7, 8, 10],
            'lydian-sharp2': [0, 3, 4, 6, 7, 9, 11],
            'ultralocrian': [0, 1, 3, 4, 6, 8, 9],
            'major-pentatonic': [0, 2, 4, 7, 9],
            'minor-pentatonic': [0, 3, 5, 7, 10],
            'blues': [0, 3, 5, 6, 7, 10],
            'dorian': [0, 2, 3, 5, 7, 9, 10],
            'phrygian': [0, 1, 3, 5, 7, 8, 10],
            'lydian': [0, 2, 4, 6, 7, 9, 11],
            'mixolydian': [0, 2, 4, 5, 7, 9, 10],
            'locrian': [0, 1, 3, 5, 6, 8, 10],
            'whole-tone': [0, 2, 4, 6, 8, 10],
            'diminished': [0, 2, 3, 5, 6, 8, 9, 11],
            'augmented': [0, 3, 4, 7, 8, 11],
            'chromatic': [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
            'custom': [],  // Empty array for custom scale
            'hungarian-gypsy-minor': [0, 2, 3, 6, 7, 8, 11], // 1 2 b3 #4 5 b6 7
            'javanese': [0, 1, 3, 5, 7, 9, 10], // 1 b2 b3 4 5 6 b7
            'neapolitan': [0, 1, 3, 5, 7, 8, 11], // 1 b2 b3 4 5 b6 7
            'arabian': [0, 2, 4, 5, 6, 8, 10], // 1 2 3 4 b5 b6 b7
            'oriental': [0, 1, 4, 5, 6, 8, 10], // 1 b2 3 4 b5 b6 b7
            'koromogae': [0, 1, 5, 7, 8], // 1 b2 4 5 b6
            'chinese': [0, 4, 6, 7, 11], // 1 3 #4 5 7
            'persian': [0, 1, 4, 5, 6, 8, 11], // 1 b2 3 4 b5 b6 7
            'spanish-gypsy': [0, 1, 4, 5, 7, 8, 10], // 1 b2 3 4 5 b6 b7
            'egyptian': [0, 2, 5, 7, 10], // 1 2 4 5 b7
            'hungarian-gypsy': [0, 1, 4, 5, 7, 8, 11], // 1 b2 3 4 5 b6 7
            'byzantine': [0, 1, 4, 5, 7, 8, 11], // 1 b2 3 4 5 b6 7
            'hindu': [0, 2, 4, 5, 7, 8, 10], // 1 2 3 4 5 b6 b7
        };

        // Arpeggio patterns (intervals from root)
        this.arpeggios = {
            'major': [0, 4, 7],
            'minor': [0, 3, 7],
            'diminished': [0, 3, 6],
            'augmented': [0, 4, 8],
            'maj7': [0, 4, 7, 11],
            'min7': [0, 3, 7, 10],
            '7': [0, 4, 7, 10],
            'm7b5': [0, 3, 6, 10],
            'maj9': [0, 4, 7, 11, 2],
            'min9': [0, 3, 7, 10, 2],
            '9': [0, 4, 7, 10, 2],
            'dim7': [0, 3, 6, 9]
        };

        // Chord patterns (intervals from root)
        this.chords = {
            'major': [0, 4, 7],      // 1-3-5
            'minor': [0, 3, 7],      // 1-b3-5
            'diminished': [0, 3, 6],  // 1-b3-b5
            'augmented': [0, 4, 8],   // 1-3-#5
            'maj7': [0, 4, 7, 11],   // 1-3-5-7
            'min7': [0, 3, 7, 10],   // 1-b3-5-b7
            '7': [0, 4, 7, 10],      // 1-3-5-b7
            'm7b5': [0, 3, 6, 10],   // 1-b3-b5-b7
            'dim7': [0, 3, 6, 9],    // 1-b3-b5-bb7
            '9': [0, 4, 7, 10, 2],   // 1-3-5-b7-9
            'maj9': [0, 4, 7, 11, 2], // 1-3-5-7-9
            'min9': [0, 3, 7, 10, 2], // 1-b3-5-b7-9
            '7sharp5': [0, 4, 8, 10], // 1-3-#5-b7
            '7flat5': [0, 4, 6, 10],  // 1-3-b5-b7
            '7sharp9': [0, 4, 7, 10, 3], // 1-3-5-b7-#9
            '7flat9': [0, 4, 7, 10, 1],  // 1-3-5-b7-b9
            'aug7': [0, 4, 8, 11],    // 1-3-#5-7
            'sus2': [0, 2, 7],        // 1-2-5
            'sus4': [0, 5, 7],        // 1-4-5
            '7sus4': [0, 5, 7, 10],   // 1-4-5-b7
            'N/D': []
        };

        // String group definitions (0-based string indices)
        this.stringGroups = {
            // 3-string groups
            '123': [0, 1, 2],  // EBG
            '234': [1, 2, 3],  // BGD
            '345': [2, 3, 4],  // GDA
            '456': [3, 4, 5],  // DAE
            '567': [4, 5, 6],  // AEB
            '678': [5, 6, 7],  // EBF#
            // 4-string groups
            '1234': [0, 1, 2, 3],  // EBGD
            '2345': [1, 2, 3, 4],  // GBDA
            '3456': [2, 3, 4, 5],  // BDAE
            '4567': [3, 4, 5, 6],  // DAEB
            '5678': [4, 5, 6, 7],  // AEBF#
            '1235': [0, 1, 2, 4],  // EBGA
            '2346': [1, 2, 3, 5],  // BGDE
            '3457': [2, 3, 4, 6],  // GDAB
            '4568': [3, 4, 5, 7]   // DAEF#
        };
        
        // Define key signatures (number of sharps or flats)
        this.keySignatures = {
            'C': { sharps: 0, flats: 0 },
            'G': { sharps: 1, flats: 0 },
            'D': { sharps: 2, flats: 0 },
            'A': { sharps: 3, flats: 0 },
            'E': { sharps: 4, flats: 0 },
            'B': { sharps: 5, flats: 0 },
            'F#': { sharps: 6, flats: 0 },
            'C#': { sharps: 7, flats: 0 },
            'F': { sharps: 0, flats: 1 },
            'Bb': { sharps: 0, flats: 2 },
            'Eb': { sharps: 0, flats: 3 },
            'Ab': { sharps: 0, flats: 4 },
            'Db': { sharps: 0, flats: 5 },
            'Gb': { sharps: 0, flats: 6 },
            'Cb': { sharps: 0, flats: 7 }
        };
        
        // Add scale degree mappings
        this.scaleDegrees = {
            // Scale degrees
            'major': ['P1', 'M2', 'M3', 'P4', 'P5', 'M6', 'M7'],
            'dorian': ['P1', 'M2', 'm3', 'P4', 'P5', 'M6', 'm7'],
            'phrygian': ['P1', 'm2', 'm3', 'P4', 'P5', 'm6', 'm7'],
            'lydian': ['P1', 'M2', 'M3', 'A4', 'P5', 'M6', 'M7'],
            'mixolydian': ['P1', 'M2', 'M3', 'P4', 'P5', 'M6', 'm7'],
            'natural-minor': ['P1', 'M2', 'm3', 'P4', 'P5', 'm6', 'm7'], // Aeolian
            'locrian': ['P1', 'm2', 'm3', 'P4', 'd5', 'm6', 'm7'],

            'melodic-minor': ['P1', 'M2', 'm3', 'P4', 'P5', 'M6', 'M7'],
            'dorian-b2': ['P1', 'm2', 'm3', 'P4', 'P5', 'M6', 'm7'],
            'lydian-augmented': ['P1', 'M2', 'M3', 'A4', 'A5', 'M6', 'M7'],
            'lydian-dominant': ['P1', 'M2', 'M3', 'A4', 'P5', 'M6', 'm7'],
            'mixolydian-b6': ['P1', 'M2', 'M3', 'P4', 'P5', 'm6', 'm7'],
            'locrian-sharp2': ['P1', 'M2', 'm3', 'P4', 'd5', 'm6', 'm7'],
            'altered': ['P1', 'm2', 'm3', 'd4', 'd5', 'm6', 'm7'], // Super Locrian

            'harmonic-minor': ['P1', 'M2', 'm3', 'P4', 'P5', 'm6', 'M7'],
            'locrian-natural6': ['P1', 'm2', 'm3', 'P4', 'd5', 'M6', 'm7'],
            'ionian-augmented': ['P1', 'M2', 'M3', 'P4', 'A5', 'M6', 'M7'],
            'dorian-sharp4': ['P1', 'M2', 'm3', 'A4', 'P5', 'M6', 'm7'],
            'phrygian-dominant': ['P1', 'm2', 'M3', 'P4', 'P5', 'm6', 'm7'],
            'lydian-sharp2': ['P1', 'A2', 'M3', 'A4', 'P5', 'M6', 'M7'],
            'ultralocrian': ['P1', 'm2', 'm3', 'd4', 'd5', 'm6', 'd7'],

            'major-pentatonic': ['P1', 'M2', 'M3', 'P5', 'M6'],
            'minor-pentatonic': ['P1', 'm3', 'P4', 'P5', 'm7'],
            'blues': ['P1', 'm3', 'P4', 'd5', 'P5', 'm7'],

            // Add exotic scale degrees
            'whole-tone': ['P1', 'M2', 'M3', 'A4', 'A5', 'A6'],
            'diminished': ['P1', 'M2', 'm3', 'P4', 'd5', 'm6', 'd7', 'M7'],
            'augmented': ['P1', 'A2', 'M3', 'P5', 'A5', 'M7'],
            'hungarian-gypsy-minor': ['P1', 'M2', 'm3', 'A4', 'P5', 'm6', 'M7'],
            'javanese': ['P1', 'm2', 'm3', 'P4', 'P5', 'M6', 'm7'],
            'neapolitan': ['P1', 'm2', 'm3', 'P4', 'P5', 'm6', 'M7'],
            'arabian': ['P1', 'M2', 'M3', 'P4', 'd5', 'm6', 'm7'],
            'oriental': ['P1', 'm2', 'M3', 'P4', 'd5', 'm6', 'm7'],
            'koromogae': ['P1', 'm2', 'P4', 'P5', 'm6'],
            'chinese': ['P1', 'M3', 'A4', 'P5', 'M7'],
            'persian': ['P1', 'm2', 'M3', 'P4', 'd5', 'm6', 'M7'],
            'spanish-gypsy': ['P1', 'm2', 'M3', 'P4', 'P5', 'm6', 'm7'],
            'egyptian': ['P1', 'M2', 'P4', 'P5', 'm7'],
            'hungarian-gypsy': ['P1', 'm2', 'M3', 'P4', 'P5', 'm6', 'M7'],
            'byzantine': ['P1', 'm2', 'M3', 'P4', 'P5', 'm6', 'M7'],
            'hindu': ['P1', 'M2', 'M3', 'P4', 'P5', 'm6', 'm7'],

            // Chord degrees (using different property names to avoid collision)
            'major-chord': ['P1', 'M3', 'P5'],
            'minor-chord': ['P1', 'm3', 'P5'],
            'diminished-chord': ['P1', 'm3', 'd5'],
            'augmented-chord': ['P1', 'M3', 'A5'],
            'maj7-chord': ['P1', 'M3', 'P5', 'M7'],
            'min7-chord': ['P1', 'm3', 'P5', 'm7'],
            '7-chord': ['P1', 'M3', 'P5', 'm7'],
            'm7b5-chord': ['P1', 'm3', 'd5', 'm7'],
            'maj9-chord': ['P1', 'M3', 'P5', 'M7', 'M9'],
            'min9-chord': ['P1', 'm3', 'P5', 'm7', 'M9'],
            '9-chord': ['P1', 'M3', 'P5', 'm7', 'M9'],
            'dim7-chord': ['P1', 'm3', 'd5', 'd7'],
            '7sharp5-chord': ['P1', 'M3', 'A5', 'm7'],
            '7flat5-chord': ['P1', 'M3', 'd5', 'm7'],
            '7sharp9-chord': ['P1', 'M3', 'P5', 'm7', 'A9'],
            '7flat9-chord': ['P1', 'M3', 'P5', 'm7', 'm9'],
            'aug7-chord': ['P1', 'M3', 'A5', 'M7'],
            'sus2-chord': ['P1', 'M2', 'P5'],
            'sus4-chord': ['P1', 'P4', 'P5'],
            '7sus4-chord': ['P1', 'P4', 'P5', 'm7'],
            'N/D-chord': []
        };
        
        this.scalePlayer = {
            isPlaying: false,
            currentNoteIndex: 0,
            noteSequence: [],
            audioContext: null,
            interval: null,
            pendingStop: false,
            loopEnabled: false,
            countInEnabled: false,
            countInBeats: 4
        };

        this.setupFretboard();
        this.setupEventListeners();
        this.setupResetButton();
        this.setupScaleControls();
        this.setupModeControls();
        this.setupChordControls();
        this.setupOverlayChordControls();
        this.setupCagedControls();
        this.setupDropdownMenus();
        this.setupExportButton();
        
        // Metronome properties
        this.metronome = {
            tempo: this.getRememberedPlaybackValue('tempo', 120),
            isPlaying: false,
            audio: null,
            interval: null,
            audioContext: null,
            oscillator: null,
            gainNode: null,
            clickVolume: 0.22
        };
        
        // Setup metronome controls
        this.setupMetronomeControls();
        
        // Scale player properties
        this.scalePlayer.loopEnabled = this.getRememberedPlaybackValue('loop', false);
        this.scalePlayer.countInEnabled = this.getRememberedPlaybackValue('countIn', false);
        this.scalePlayer.countInBeats = 4;
        this.instrumentTimbrePresets = {
            default: { waveform: 'triangle', peak: 0.62, attack: 0.003, decay: 0.045, sustain: 0.2, duration: 0.18, cutoff: 3200, q: 1.0 },
            guitar: { waveform: 'triangle', peak: 0.7, attack: 0.002, decay: 0.055, sustain: 0.16, duration: 0.19, cutoff: 3000, q: 1.2 },
            bass: { waveform: 'sawtooth', peak: 0.58, attack: 0.004, decay: 0.085, sustain: 0.26, duration: 0.24, cutoff: 1400, q: 0.9 },
            banjo: { waveform: 'square', peak: 0.68, attack: 0.001, decay: 0.03, sustain: 0.1, duration: 0.12, cutoff: 4200, q: 1.8 },
            mandolin: { waveform: 'sawtooth', peak: 0.62, attack: 0.0015, decay: 0.035, sustain: 0.12, duration: 0.14, cutoff: 3900, q: 1.4 },
            ukulele: { waveform: 'triangle', peak: 0.66, attack: 0.002, decay: 0.05, sustain: 0.16, duration: 0.17, cutoff: 3500, q: 1.1 },
            dulcimer: { waveform: 'triangle', peak: 0.64, attack: 0.002, decay: 0.04, sustain: 0.14, duration: 0.15, cutoff: 3300, q: 1.3 }
        };
        this.playbackHighlightTimeouts = new Set();
        this.playbackHighlightDurationMs = 180;
        this.sequenceHighlightTimeouts = new Set();
        this.sequencePreviewRestoreTimeout = null;
        
        // Setup scale player controls
        this.setupScalePlayer();
        this.setupSettingsControls();
        if (typeof this.setupPracticeFeatures === 'function') {
            this.setupPracticeFeatures();
        }
        this.applyRememberedPlaybackSettings();
        this.applyDefaultScaleOnLoad();
        this.applyRememberedOverlaySettings();
        this.refreshSequencePreview();
        this.setupCollapsibleGroups();
    }

    getDefaultSettings() {
        return {
            defaultInstrument: '6string',
            defaultRootNote: 'C',
            defaultScale: 'major',
            excludeOpenStringsFromFlashing: false,
            playbackMemory: {
                tempo: true,
                countIn: true,
                loop: true,
                notesPerBeat: true,
                direction: true,
                patternLength: true,
                degreeJump: true,
                permutation: true,
                leftHanded: true,
                alternateTuning: true,
                notation: true,
                noteDegreeDisplay: true,
                mapView: true,
                collapsedGroups: true,
                overlayChord: true,
                cagedShape: true,
                meter: true,
                fretRange: false,
                marks: false
            },
            rememberedPlayback: {
                tempo: 120,
                countIn: false,
                loop: false,
                notesPerBeat: 1,
                direction: 'up',
                patternLength: 1,
                degreeJump: 1,
                permutation: '1',
                leftHanded: false,
                alternateTuning: null,
                notation: true,
                noteDegreeDisplay: false,
                mapView: null,
                overlayChord: { chord: null, root: null },
                cagedShape: null,
                meter: '4/4',
                fretRange: { start: 0, end: 24 },
                marks: []
            },
            volumes: {
                click: 0.32,
                instrument: 0.72,
                drums: 0.55,
                backing: 0.42,
                bass: 0.58
            },
            backingVoice: 'pad',
            bassMode: 'root',
            guitarVoice: 'acoustic',
            collapsedGroups: []
        };
    }

    loadSettings() {
        const defaults = this.getDefaultSettings();
        const raw = localStorage.getItem(this.settingsStorageKey);
        if (!raw) return defaults;

        try {
            const parsed = JSON.parse(raw);
            const merged = { ...defaults, ...parsed };
            merged.playbackMemory = { ...defaults.playbackMemory, ...(parsed.playbackMemory || {}) };
            merged.rememberedPlayback = { ...defaults.rememberedPlayback, ...(parsed.rememberedPlayback || {}) };
            merged.collapsedGroups = Array.isArray(parsed.collapsedGroups) ? parsed.collapsedGroups : [];
            return merged;
        } catch (error) {
            return defaults;
        }
    }

    saveSettings() {
        localStorage.setItem(this.settingsStorageKey, JSON.stringify(this.settings));
    }

    getRememberedPlaybackValue(parameter, fallbackValue) {
        if (!this.settings?.playbackMemory?.[parameter]) return fallbackValue;
        const remembered = this.settings?.rememberedPlayback?.[parameter];
        return remembered === undefined ? fallbackValue : remembered;
    }

    rememberPlaybackParameter(parameter, value) {
        if (!this.settings?.playbackMemory?.[parameter]) return;
        this.settings.rememberedPlayback[parameter] = value;
        this.saveSettings();
    }

    applyDefaultScaleOnLoad() {
        if (this.settings) {
            this.rootNote = this.settings.defaultRootNote || this.rootNote;
            this.currentScale = this.settings.defaultScale || this.currentScale;
        }

        if (!this.rootNote || this.noteNameToSemitone(this.rootNote) === -1) {
            this.rootNote = 'C';
        }
        if (!this.currentScale || !Array.isArray(this.scales[this.currentScale])) {
            this.currentScale = 'major';
        }

        this.setActiveKeyButtons(this.rootNote);

        document.querySelectorAll('.scale-selector .scale-btn').forEach((btn) => btn.classList.remove('active'));
        const targetScaleButton = document.querySelector(`.scale-selector .scale-btn[data-scale="${this.currentScale}"]`);
        if (targetScaleButton) {
            targetScaleButton.classList.add('active');
            const dropdown = targetScaleButton.closest('.major-modes-dropdown, .melodic-minor-dropdown, .harmonic-minor-dropdown, .pentatonic-dropdown, .symmetrical-dropdown, .special-scales-dropdown');
            if (dropdown) {
                const toggle = dropdown.querySelector('.dropdown-toggle, .dropdown-btn');
                if (toggle) toggle.classList.add('active');
            }
        }

        this.updateNotationBasedOnKey();
        this.updateScaleDisplay();
        this.updateFretboardDisplay();
        this.updateViewTitle();
    }

    setupSettingsControls() {
        const toggle = document.getElementById('settingsToggle');
        const panel = document.getElementById('settingsPanel');
        const defaultInstrumentSelect = document.getElementById('settingsDefaultInstrument');
        const defaultRootSelect = document.getElementById('settingsDefaultRoot');
        const defaultScaleSelect = document.getElementById('settingsDefaultScale');
        const handednessSelect = document.getElementById('settingsHandedness');
        const excludeOpenStringsFlashCheckbox = document.getElementById('settingsExcludeOpenStringsFlash');
        const persistenceCheckboxMap = {
            tempo: document.getElementById('settingsPersistTempo'),
            countIn: document.getElementById('settingsPersistCountIn'),
            loop: document.getElementById('settingsPersistLoop'),
            notesPerBeat: document.getElementById('settingsPersistNotesPerBeat'),
            direction: document.getElementById('settingsPersistDirection'),
            patternLength: document.getElementById('settingsPersistPatternLength'),
            degreeJump: document.getElementById('settingsPersistDegreeJump'),
            permutation: document.getElementById('settingsPersistPermutation'),
            leftHanded: document.getElementById('settingsPersistLeftHanded'),
            alternateTuning: document.getElementById('settingsPersistAlternateTuning'),
            mapView: document.getElementById('settingsPersistMapView'),
            collapsedGroups: document.getElementById('settingsPersistCollapsedGroups'),
            overlayChord: document.getElementById('settingsPersistOverlayChord'),
            cagedShape: document.getElementById('settingsPersistCagedShape')
        };
        if (!toggle || !panel || !defaultInstrumentSelect || !defaultRootSelect || !defaultScaleSelect) return;

        defaultInstrumentSelect.value = this.settings.defaultInstrument;
        defaultRootSelect.value = this.settings.defaultRootNote;
        defaultScaleSelect.value = this.settings.defaultScale;
        this.syncHandednessControl();
        if (excludeOpenStringsFlashCheckbox) {
            excludeOpenStringsFlashCheckbox.checked = !!this.settings.excludeOpenStringsFromFlashing;
        }
        Object.entries(persistenceCheckboxMap).forEach(([key, checkbox]) => {
            if (!checkbox) return;
            checkbox.checked = !!this.settings.playbackMemory[key];
        });

        toggle.addEventListener('click', (e) => {
            e.stopPropagation();
            const isOpen = panel.classList.toggle('show');
            toggle.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
            panel.setAttribute('aria-hidden', isOpen ? 'false' : 'true');
        });

        panel.addEventListener('click', (e) => e.stopPropagation());
        document.addEventListener('click', () => {
            panel.classList.remove('show');
            toggle.setAttribute('aria-expanded', 'false');
            panel.setAttribute('aria-hidden', 'true');
        });

        defaultInstrumentSelect.addEventListener('change', () => {
            this.settings.defaultInstrument = defaultInstrumentSelect.value;
            this.currentInstrument = this.settings.defaultInstrument;
            this.setInstrument(this.currentInstrument);
            this.applyDefaultScaleOnLoad();
            this.saveSettings();
        });

        defaultRootSelect.addEventListener('change', () => {
            this.settings.defaultRootNote = defaultRootSelect.value;
            this.rootNote = this.settings.defaultRootNote;
            this.applyDefaultScaleOnLoad();
            this.saveSettings();
        });

        defaultScaleSelect.addEventListener('change', () => {
            this.settings.defaultScale = defaultScaleSelect.value;
            this.currentScale = this.settings.defaultScale;
            this.applyDefaultScaleOnLoad();
            this.saveSettings();
        });

        if (handednessSelect) {
            handednessSelect.addEventListener('change', () => {
                this.setLeftHanded(handednessSelect.value === 'left');
            });
        }

        if (excludeOpenStringsFlashCheckbox) {
            excludeOpenStringsFlashCheckbox.addEventListener('change', () => {
                this.excludeOpenStringsFromFlashing = excludeOpenStringsFlashCheckbox.checked;
                this.settings.excludeOpenStringsFromFlashing = this.excludeOpenStringsFromFlashing;
                this.saveSettings();
            });
        }

        Object.entries(persistenceCheckboxMap).forEach(([key, checkbox]) => {
            if (!checkbox) return;
            checkbox.addEventListener('change', () => {
                this.settings.playbackMemory[key] = checkbox.checked;
                if (key === 'collapsedGroups') {
                    if (checkbox.checked) {
                        this.saveCollapsedGroups();
                    } else {
                        this.settings.collapsedGroups = [];
                        this.saveSettings();
                    }
                    return;
                }
                if (checkbox.checked) {
                    this.rememberPlaybackParameter(key, this.getCurrentPlaybackSettingValue(key));
                } else {
                    delete this.settings.rememberedPlayback[key];
                }
                this.saveSettings();
            });
        });
    }

    getCurrentPlaybackSettingValue(parameter) {
        const directionBtn = document.getElementById('directionBtn');
        const patternBtn = document.getElementById('patternBtn');
        const intervalBtn = document.getElementById('intervalBtn');
        const permDisplay = document.getElementById('permDisplay');

        const currentValues = {
            tempo: this.metronome.tempo,
            countIn: this.scalePlayer.countInEnabled,
            loop: this.scalePlayer.loopEnabled,
            notesPerBeat: this.notesPerBeat,
            direction: directionBtn?.dataset.direction || 'up',
            patternLength: parseInt(patternBtn?.dataset.pattern, 10) || 1,
            degreeJump: parseInt(intervalBtn?.dataset.interval, 10) || 1,
            permutation: permDisplay?.textContent?.trim() || '1',
            leftHanded: this.isLeftHanded,
            alternateTuning: {
                instrument: this.currentInstrument,
                tuningOffset: this.tuningOffset,
                openStrings: [...this.openStrings]
            },
            notation: this.useSharps,
            noteDegreeDisplay: this.showDegrees,
            mapView: typeof this.getCircleMapView === 'function' ? this.getCircleMapView() : (this.showDegrees ? 'degrees' : (this.useSharps ? 'sharps' : 'flats')),
            overlayChord: {
                chord: this.overlayChord,
                root: this.overlayChordRoot
            },
            cagedShape: this.cagedChoice
        };

        return currentValues[parameter];
    }

    applyRememberedPlaybackSettings() {
        const directionBtn = document.getElementById('directionBtn');
        const intervalBtn = document.getElementById('intervalBtn');
        const patternBtn = document.getElementById('patternBtn');
        const permDisplay = document.getElementById('permDisplay');

        const directionLabels = {
            up: 'Up',
            down: 'Down',
            updown: 'U→D',
            downup: 'D→U'
        };
        const intervalLabels = {
            1: '1st',
            2: '2nd',
            3: '3rd',
            4: '4th',
            5: '5th',
            6: '6th',
            7: '7th'
        };

        if (directionBtn) {
            const direction = this.getRememberedPlaybackValue('direction', directionBtn.dataset.direction || 'up');
            directionBtn.dataset.direction = direction;
            directionBtn.textContent = directionLabels[direction] || 'Up';
        }

        if (intervalBtn) {
            const jump = this.getRememberedPlaybackValue('degreeJump', parseInt(intervalBtn.dataset.interval, 10) || 1);
            const clampedJump = Math.max(1, Math.min(7, parseInt(jump, 10) || 1));
            intervalBtn.dataset.interval = clampedJump.toString();
            intervalBtn.textContent = intervalLabels[clampedJump];
        }

        if (patternBtn) {
            const length = this.getRememberedPlaybackValue('patternLength', parseInt(patternBtn.dataset.pattern, 10) || 1);
            const clampedLength = Math.max(1, Math.min(6, parseInt(length, 10) || 1));
            patternBtn.dataset.pattern = clampedLength.toString();
            patternBtn.textContent = clampedLength.toString();
        }

        if (permDisplay) {
            const permutation = this.getRememberedPlaybackValue('permutation', permDisplay.textContent.trim() || '1');
            permDisplay.textContent = String(permutation);
            this.updatePermutationControls();
        }

        const rememberedLeftHanded = this.getRememberedPlaybackValue('leftHanded', this.isLeftHanded);
        this.setLeftHanded(!!rememberedLeftHanded, false);

        const rememberedNotation = this.getRememberedPlaybackValue('notation', this.useSharps);
        this.useSharps = !!rememberedNotation;
        this.notes = this.useSharps ? this.notesSharp : this.notesFlat;
        const notationToggle = document.getElementById('notationToggle');
        if (notationToggle) notationToggle.classList.toggle('active', !this.useSharps);

        const rememberedDegreeView = this.getRememberedPlaybackValue('noteDegreeDisplay', this.showDegrees);
        this.showDegrees = !!rememberedDegreeView;
        const degreeToggle = document.getElementById('degreeToggle');
        if (degreeToggle) degreeToggle.classList.toggle('active', this.showDegrees);

        const rememberedTuning = this.getRememberedPlaybackValue('alternateTuning', null);
        if (
            rememberedTuning &&
            rememberedTuning.instrument === this.currentInstrument &&
            Array.isArray(rememberedTuning.openStrings) &&
            rememberedTuning.openStrings.length === this.strings
        ) {
            this.tuningOffset = parseInt(rememberedTuning.tuningOffset, 10) || 0;
            this.openStrings = [...rememberedTuning.openStrings];
        }

        const notesPerBeatButton = document.getElementById('notesPerBeat');
        if (notesPerBeatButton) {
            const displayMap = { 1: '1/4', 2: '8th', 3: '8/t', 4: '16th', 6: '16/t' };
            notesPerBeatButton.textContent = displayMap[this.notesPerBeat] || '1/4';
        }

        this.updateCountInButtonState();
        this.updateLoopButtonState();
        this.updateMetronomeDisplay();
        this.updateKeyButtons();
        this.restoreRememberedCagedShape();
        this.updateFretboardDisplay();
        this.updateViewTitle();
    }

    applyRememberedOverlaySettings() {
        const rememberedOverlay = this.getRememberedPlaybackValue('overlayChord', { chord: null, root: null });
        const overlayChord = rememberedOverlay && typeof rememberedOverlay === 'object'
            ? rememberedOverlay.chord
            : rememberedOverlay;
        const overlayRoot = rememberedOverlay && typeof rememberedOverlay === 'object'
            ? rememberedOverlay.root
            : null;

        this.overlayChordRoot = overlayRoot || null;
        const rootSelect = document.getElementById('overlayChordRoot');
        if (rootSelect) rootSelect.value = this.overlayChordRoot || 'follow';
        this.setOverlayChord(overlayChord || 'off');

        const rememberedCaged = this.getRememberedPlaybackValue('cagedShape', null);
        this.setCagedShape(rememberedCaged || 'off');
    }

    restoreRememberedCagedShape() {
        if (!this.settings?.playbackMemory?.cagedShape) {
            this.setCagedShape(this.cagedChoice || 'off');
            return;
        }
        const rememberedCaged = this.getRememberedPlaybackValue('cagedShape', this.cagedChoice);
        this.setCagedShape(rememberedCaged || 'off');
    }

    persistPlaybackSettingsIfEnabled() {
        const keys = ['tempo', 'countIn', 'loop', 'notesPerBeat', 'direction', 'patternLength', 'degreeJump', 'permutation', 'leftHanded', 'alternateTuning', 'notation', 'noteDegreeDisplay', 'mapView', 'overlayChord', 'cagedShape'];
        keys.forEach((key) => {
            if (!this.settings?.playbackMemory?.[key]) return;
            this.rememberPlaybackParameter(key, this.getCurrentPlaybackSettingValue(key));
        });
    }

    persistPlaybackParameter(parameter) {
        if (!this.settings?.playbackMemory?.[parameter]) return;
        this.rememberPlaybackParameter(parameter, this.getCurrentPlaybackSettingValue(parameter));
    }

    syncHandednessControl() {
        const handednessSelect = document.getElementById('settingsHandedness');
        if (handednessSelect) handednessSelect.value = this.isLeftHanded ? 'left' : 'right';
        if (this.fretboard) this.fretboard.classList.toggle('left-handed', this.isLeftHanded);
    }

    setLeftHanded(leftHanded, persist = true) {
        this.isLeftHanded = !!leftHanded;
        this.syncHandednessControl();
        if (persist) this.persistPlaybackParameter('leftHanded');
    }

    isFretVisible(position) {
        return position >= this.fretStart && position <= this.fretEnd;
    }

    getOverlayChordRoot() {
        return this.overlayChordRoot || this.rootNote;
    }

    getOverlayChordDegree(noteName) {
        if (!this.overlayChord) return null;
        const noteIndex = this.notes.indexOf(noteName);
        const rootIndex = this.noteNameToSemitone(this.getOverlayChordRoot());
        if (noteIndex === -1 || rootIndex === -1) return null;
        const interval = (noteIndex - rootIndex + 12) % 12;
        const pattern = this.chords[this.overlayChord] || [];
        const degreeIndex = this.getPatternDegreeIndex(pattern, interval);
        if (degreeIndex === -1) return null;
        return this.scaleDegrees[`${this.overlayChord}-chord`]?.[degreeIndex] || null;
    }

    applyOverlayChordTones() {
        this.overlayPositions.clear();
        if (!this.fretboard) return;

        this.fretboard.querySelectorAll('.note-circle').forEach((circle) => {
            circle.classList.remove('chord-tone', 'overlay-only');
        });

        if (this.currentMode !== 'scale' || !this.overlayChord) {
            this.applyCagedOverlay();
            return;
        }

        const pattern = this.chords[this.overlayChord];
        if (!pattern) {
            this.applyCagedOverlay();
            return;
        }

        const rootIndex = this.noteNameToSemitone(this.getOverlayChordRoot());
        if (rootIndex === -1) {
            this.applyCagedOverlay();
            return;
        }

        for (let string = 0; string < this.strings; string++) {
            for (let position = this.fretStart; position <= this.fretEnd; position++) {
                const note = this.getNoteAtPosition(string, position);
                const noteIndex = this.notes.indexOf(note);
                if (noteIndex === -1) continue;
                const interval = (noteIndex - rootIndex + 12) % 12;
                if (!this.patternHasInterval(pattern, interval)) continue;

                const noteCircle = this.fretboard.querySelector(`[data-string="${string}"][data-position="${position}"] .note-circle`);
                if (!noteCircle) continue;

                noteCircle.classList.add('chord-tone');
                this.overlayPositions.add(`${string},${position}`);
                if (!noteCircle.classList.contains('scale-note')) {
                    noteCircle.classList.add('overlay-only');
                }
            }
        }

        this.applyCagedOverlay();
    }

    ensureAudioContext() {
        if (!this.scalePlayer.audioContext) {
            this.scalePlayer.audioContext = new (window.AudioContext || window.webkitAudioContext)();
        }
        if (this.scalePlayer.audioContext.state === 'suspended') {
            this.scalePlayer.audioContext.resume();
        }
        return this.scalePlayer.audioContext;
    }

    playClickedFret(position) {
        if (!position || position.classList.contains('string-muted') || position.classList.contains('fret-disabled')) return;
        const string = parseInt(position.dataset.string, 10);
        const fret = parseInt(position.dataset.position, 10);
        if (Number.isNaN(string) || Number.isNaN(fret) || fret > this.frets || !this.isFretVisible(fret)) return;

        const midi = this.getPositionMidi(string, fret);
        if (midi === null) return;

        const audioContext = this.ensureAudioContext();
        this.playNote(this.midiToSharpNote(midi), audioContext.currentTime);

        const noteCircle = position.querySelector('.note-circle');
        if (!noteCircle) return;
        const isVisible = noteCircle.classList.contains('scale-note')
            || noteCircle.classList.contains('selected')
            || noteCircle.classList.contains('chord-tone')
            || noteCircle.classList.contains('overlay-only')
            || noteCircle.classList.contains('caged-tone')
            || noteCircle.classList.contains('caged-only');
        if (!isVisible) return;

        noteCircle.classList.add('playback-note');
        setTimeout(() => noteCircle.classList.remove('playback-note'), this.playbackHighlightDurationMs || 180);
    }

    restoreSelectedNotes() {
        if (!this.fretboard) return;
        this.selectedPositions.forEach((positionKey) => {
            const [stringRaw, fretRaw] = positionKey.split(',');
            const string = parseInt(stringRaw, 10);
            const fret = parseInt(fretRaw, 10);
            const noteCircle = this.fretboard.querySelector(`[data-string="${string}"][data-position="${fret}"] .note-circle`);
            if (!noteCircle) return;
            noteCircle.classList.add('selected');
            const color = this.noteColors.get(positionKey);
            if (color) noteCircle.style.backgroundColor = color;
        });
    }

    rebuildFretboard() {
        if (this.fretboard) {
            this.fretboard.remove();
        }
        this.setupFretboard();
        this.bindFretboardListeners();
        this.redrawCurrentView();
        this.restoreSelectedNotes();
    }

    getFretCount() {
        return this.frets + 1;
    }

    isPhoneViewport() {
        return window.matchMedia('(max-width: 640px)').matches;
    }

    getDefaultFretEnd() {
        return this.isPhoneViewport() ? Math.min(12, this.frets) : this.frets;
    }

    syncFretRangeControls() {
        if (!this.fretboard) return;
        const startHandle = this.fretboard.querySelector('.fret-range-handle.start');
        const endHandle = this.fretboard.querySelector('.fret-range-handle.end');
        const fill = this.fretboard.querySelector('.fret-range-fill');
        const count = this.getFretCount();
        const startEdge = (this.fretStart / count) * 100;
        const endEdge = ((this.fretEnd + 1) / count) * 100;

        if (startHandle) {
            startHandle.style.left = `${startEdge}%`;
            startHandle.setAttribute('aria-valuenow', String(this.fretStart));
            startHandle.setAttribute('aria-valuemax', String(this.fretEnd));
            startHandle.setAttribute('aria-valuetext', `Fret ${this.fretStart}`);
        }
        if (endHandle) {
            endHandle.style.left = `${endEdge}%`;
            endHandle.setAttribute('aria-valuenow', String(this.fretEnd));
            endHandle.setAttribute('aria-valuemin', String(this.fretStart));
            endHandle.setAttribute('aria-valuetext', `Fret ${this.fretEnd}`);
        }
        if (fill) {
            fill.style.left = `${startEdge}%`;
            fill.style.width = `${endEdge - startEdge}%`;
        }
    }

    applyFretRange() {
        if (!this.fretboard) return;
        if (!this.fretboard.classList.contains('fret-zoomed')) this.rememberFullRangeFretMetrics();
        this.fretboard.querySelectorAll('.position, .fret-number[data-fret], .fret-marker[data-fret]').forEach((cell) => {
            const fret = parseInt(cell.dataset.position ?? cell.dataset.fret, 10);
            const disabled = Number.isNaN(fret) || !this.isFretVisible(fret);
            cell.classList.toggle('fret-disabled', disabled);
        });
        this.syncFretZoom();
        this.syncFretRangeControls();
    }

    isFretRangeZoomed() {
        return this.fretStart > 0 || this.fretEnd < this.frets;
    }

    ensureFretZoomObserver() {
        if (!this.container || typeof ResizeObserver === 'undefined') return;
        if (!this.fretZoomObserver) {
            this.fretZoomObserver = new ResizeObserver(() => {
                const width = this.container.getBoundingClientRect().width;
                if (this.fretZoomLastWidth && Math.abs(width - this.fretZoomLastWidth) < 0.5) return;
                this.fretZoomLastWidth = width;
                if (!this.isFretRangeZoomed()) {
                    this.rememberFullRangeFretMetrics();
                    return;
                }
                this.syncFretZoom(true);
            });
            this.fretZoomObserver.observe(this.container);
        }
        if (this.fretboard && this.fretZoomObservedBoard !== this.fretboard) {
            if (this.fretZoomObservedBoard) this.fretZoomObserver.unobserve(this.fretZoomObservedBoard);
            this.fretZoomObserver.observe(this.fretboard);
            this.fretZoomObservedBoard = this.fretboard;
        }
    }

    rememberFullRangeFretMetrics() {
        if (!this.fretboard || this.fretboard.classList.contains('fret-zoomed')) return;
        const cell = this.fretboard.querySelector('.position');
        const note = this.fretboard.querySelector('.note-circle');
        if (cell) this.fullRangeFretCellSize = cell.getBoundingClientRect().height;
        if (note) this.fullRangeNoteSize = parseFloat(window.getComputedStyle(note).width) || this.fullRangeNoteSize;
        this.fullRangeBoardWidth = this.fretboard.getBoundingClientRect().width;
        this.fretZoomLastWidth = this.container?.getBoundingClientRect().width || this.fretZoomLastWidth;
    }

    getFullRangeFretCellSize(fromCurrentLayout = false) {
        if (!fromCurrentLayout && this.fullRangeFretCellSize) return this.fullRangeFretCellSize;
        if (!this.fretboard) return this.fullRangeFretCellSize || 0;
        const columns = window.getComputedStyle(this.fretboard).gridTemplateColumns
            .split(' ')
            .map((value) => parseFloat(value))
            .filter((value) => Number.isFinite(value));
        const fretArea = columns.slice(1).reduce((sum, value) => sum + value, 0);
        return fretArea / this.getFretCount();
    }

    syncFretZoom(fromResize = false) {
        if (!this.fretboard) return;
        this.ensureFretZoomObserver();
        const fullCount = this.getFretCount();
        const visibleCount = Math.max(1, this.fretEnd - this.fretStart + 1);
        const zoomed = visibleCount < fullCount;
        this.fretboard.classList.toggle('fret-zoomed', zoomed);
        this.fretboard.style.gridTemplateColumns = `auto repeat(${zoomed ? visibleCount : fullCount}, minmax(0, 1fr))`;

        if (!zoomed) {
            this.fretboard.style.removeProperty('--fret-cell-size');
            this.fretboard.style.removeProperty('--note-dot-size');
            this.rememberFullRangeFretMetrics();
            return;
        }

        const fullCell = Math.max(0, this.getFullRangeFretCellSize(fromResize || !this.fullRangeFretCellSize));
        const mobile = window.matchMedia('(max-width: 640px)').matches;
        const fallbackNote = mobile ? Math.min(22, fullCell * 0.82) : Math.min(28, fullCell * 0.78);
        const noteSize = (!fromResize && this.fullRangeNoteSize) ? this.fullRangeNoteSize : fallbackNote;

        this.fretboard.style.setProperty('--fret-cell-size', `${fullCell}px`);
        this.fretboard.style.setProperty('--note-dot-size', `${noteSize}px`);
        if (fromResize) {
            this.fullRangeFretCellSize = fullCell;
            this.fullRangeNoteSize = noteSize;
        }
    }

    setFretWindow(start, end) {
        let nextStart = Number.isFinite(start) ? Math.round(start) : this.fretStart;
        let nextEnd = Number.isFinite(end) ? Math.round(end) : this.fretEnd;
        nextStart = Math.max(0, Math.min(this.frets, nextStart));
        nextEnd = Math.max(0, Math.min(this.frets, nextEnd));
        if (nextEnd < nextStart) nextEnd = nextStart;
        if (nextStart === this.fretStart && nextEnd === this.fretEnd) {
            this.applyFretRange();
            return;
        }
        this.fretStart = nextStart;
        this.fretEnd = nextEnd;
        this.applyFretRange();
        this.redrawCurrentView();
        this.restoreSelectedNotes();
    }

    fretFromRangePointer(clientX, track) {
        const rect = track.getBoundingClientRect();
        if (!rect.width) return 0;
        let ratio = (clientX - rect.left) / rect.width;
        if (this.isLeftHanded) ratio = 1 - ratio;
        ratio = Math.max(0, Math.min(1, ratio));
        return ratio * this.getFretCount();
    }

    bindFretRangeListeners() {
        const track = this.fretboard?.querySelector('.fret-range-track');
        const startHandle = this.fretboard?.querySelector('.fret-range-handle.start');
        const endHandle = this.fretboard?.querySelector('.fret-range-handle.end');
        if (!track || !startHandle || !endHandle) return;

        let activeHandle = null;

        const moveHandle = (handle, edge) => {
            if (handle === startHandle) {
                const nextStart = Math.max(0, Math.min(this.fretEnd, Math.round(edge)));
                this.setFretWindow(nextStart, this.fretEnd);
                return;
            }
            const nextEnd = Math.max(this.fretStart, Math.min(this.frets, Math.round(edge) - 1));
            this.setFretWindow(this.fretStart, nextEnd);
        };

        const onPointerMove = (event) => {
            if (!activeHandle) return;
            moveHandle(activeHandle, this.fretFromRangePointer(event.clientX, track));
        };

        const stopDrag = () => {
            activeHandle = null;
            window.removeEventListener('pointermove', onPointerMove);
            window.removeEventListener('pointerup', stopDrag);
            window.removeEventListener('pointercancel', stopDrag);
        };

        const startDrag = (handle, event) => {
            if (event.button !== 0) return;
            event.preventDefault();
            event.stopPropagation();
            activeHandle = handle;
            handle.focus();
            window.addEventListener('pointermove', onPointerMove);
            window.addEventListener('pointerup', stopDrag);
            window.addEventListener('pointercancel', stopDrag);
            moveHandle(handle, this.fretFromRangePointer(event.clientX, track));
        };

        startHandle.addEventListener('pointerdown', (event) => startDrag(startHandle, event));
        endHandle.addEventListener('pointerdown', (event) => startDrag(endHandle, event));

        track.addEventListener('pointerdown', (event) => {
            if (event.button !== 0 || event.target.closest('.fret-range-handle')) return;
            const edge = this.fretFromRangePointer(event.clientX, track);
            const startDistance = Math.abs(edge - this.fretStart);
            const endDistance = Math.abs(edge - (this.fretEnd + 1));
            startDrag(startDistance <= endDistance ? startHandle : endHandle, event);
        });

        const onHandleKey = (handle, event) => {
            const visualLeft = this.isLeftHanded ? 'ArrowRight' : 'ArrowLeft';
            const visualRight = this.isLeftHanded ? 'ArrowLeft' : 'ArrowRight';
            let delta = 0;
            if (event.key === visualLeft || event.key === 'ArrowDown') delta = -1;
            if (event.key === visualRight || event.key === 'ArrowUp') delta = 1;
            if (!delta && event.key !== 'Home' && event.key !== 'End') return;
            event.preventDefault();
            if (handle === startHandle) {
                if (event.key === 'Home') this.setFretWindow(0, this.fretEnd);
                else if (event.key === 'End') this.setFretWindow(this.fretEnd, this.fretEnd);
                else this.setFretWindow(this.fretStart + delta, this.fretEnd);
                return;
            }
            if (event.key === 'Home') this.setFretWindow(this.fretStart, this.fretStart);
            else if (event.key === 'End') this.setFretWindow(this.fretStart, this.frets);
            else this.setFretWindow(this.fretStart, this.fretEnd + delta);
        };

        startHandle.addEventListener('keydown', (event) => onHandleKey(startHandle, event));
        endHandle.addEventListener('keydown', (event) => onHandleKey(endHandle, event));
        this.syncFretRangeControls();
    }

    updateOverlayRootOptions() {
        const select = document.getElementById('overlayChordRoot');
        if (!select) return;
        Array.from(select.options).forEach((option) => {
            if (option.value === 'follow') {
                option.textContent = 'Key';
                return;
            }
            const noteIndex = this.noteNameToSemitone(option.value);
            if (noteIndex !== -1) option.textContent = this.notes[noteIndex];
        });
    }

    setOverlayChord(chordName) {
        this.overlayChord = !chordName || chordName === 'off' ? null : chordName;
        document.querySelectorAll('.overlay-chord-btn').forEach((button) => {
            if (button.classList.contains('dropdown-btn')) {
                const moreSelected = !!this.overlayChord && !['major', 'minor', '7', 'maj7', 'min7'].includes(this.overlayChord);
                button.classList.toggle('active', moreSelected);
                return;
            }
            const value = button.dataset.overlay;
            button.classList.toggle('active', value === (this.overlayChord || 'off'));
        });
        this.applyOverlayChordTones();
        this.updateFretboardDisplayText();
        this.updateViewTitle();
        this.persistPlaybackParameter('overlayChord');
    }

    getCagedShapeLibrary() {
        return {
            major: {
                C: { anchor: 4, window: [-3, 0], tones: [[4, 0], [3, -1], [2, -3], [1, -2], [0, -3]] },
                A: { anchor: 4, window: [-1, 2], tones: [[4, 0], [3, 2], [2, 2], [1, 2], [0, 0]] },
                G: { anchor: 5, window: [-4, 0], tones: [[5, 0], [4, -1], [3, -3], [2, -3], [1, -3], [0, 0]] },
                E: { anchor: 5, window: [-1, 3], tones: [[5, 0], [4, 2], [3, 2], [2, 1], [1, 0], [0, 0]] },
                D: { anchor: 3, window: [-1, 3], tones: [[3, 0], [2, 2], [1, 3], [0, 2]] }
            },
            minor: {
                C: { anchor: 4, window: [-3, 0], tones: [[4, 0], [3, -2], [2, -3], [1, -2], [0, 0]] },
                A: { anchor: 4, window: [-1, 2], tones: [[4, 0], [3, 2], [2, 2], [1, 1], [0, 0]] },
                G: { anchor: 5, window: [-4, 0], tones: [[5, 0], [4, -2], [3, -3], [2, -3], [1, 0], [0, 0]] },
                E: { anchor: 5, window: [-1, 3], tones: [[5, 0], [4, 2], [3, 2], [2, 0], [1, 0], [0, 0]] },
                D: { anchor: 3, window: [-1, 3], tones: [[3, 0], [2, 2], [1, 3], [0, 1]] }
            }
        };
    }

    isCagedTuning() {
        if (this.strings !== 6 || !Array.isArray(this.openStrings) || this.openStrings.length !== 6) return false;
        const semitones = this.openStrings.map((note) => this.noteNameToSemitone(note));
        if (semitones.some((value) => value < 0)) return false;
        const pairs = [[5, 4], [4, 3], [3, 2], [2, 1], [1, 0]];
        const expected = [5, 5, 5, 4, 5];
        return pairs.every(([low, high], index) => ((semitones[high] - semitones[low] + 12) % 12) === expected[index]);
    }

    getCagedQuality() {
        const pattern = this.scales[this.currentScale] || [];
        const intervals = pattern.map((interval) => this.normalizeInterval(interval));
        const hasMinorThird = intervals.includes(3);
        const hasMajorThird = intervals.includes(4);
        return hasMinorThird && !hasMajorThird ? 'minor' : 'major';
    }

    getCagedInstances(shapeName) {
        const shape = this.getCagedShapeLibrary()[this.getCagedQuality()]?.[shapeName];
        if (!shape) return [];

        const rootIndex = this.noteNameToSemitone(this.rootNote);
        const anchorIndex = this.noteNameToSemitone(this.openStrings[shape.anchor]);
        if (rootIndex < 0 || anchorIndex < 0) return [];

        const baseFret = (rootIndex - anchorIndex + 12) % 12;
        const instances = [];
        for (let rootFret = baseFret; rootFret <= this.frets; rootFret += 12) {
            const tones = shape.tones
                .map(([string, offset]) => ({ string, fret: rootFret + offset }))
                .filter((tone) => tone.fret >= 0 && tone.fret <= this.frets);
            if (!tones.some((tone) => tone.string === shape.anchor && tone.fret === rootFret)) continue;
            if (tones.length < 3) continue;
            instances.push({
                start: Math.max(0, rootFret + shape.window[0]),
                end: Math.min(this.frets, rootFret + shape.window[1]),
                tones
            });
        }
        return instances;
    }

    isInCagedPosition(fret) {
        if (!this.cagedShape || this.cagedShape === 'all') return true;
        return this.cagedWindows.some((windowRange) => fret >= windowRange.start && fret <= windowRange.end);
    }

    clearCagedClasses() {
        if (!this.fretboard) return;
        this.fretboard.querySelectorAll('.note-circle').forEach((circle) => {
            circle.classList.remove('caged-tone', 'caged-only', 'caged-out');
        });
        this.cagedTonePositions.clear();
        this.cagedWindows = [];
    }

    syncCagedControls() {
        const available = this.isCagedTuning();
        this.cagedShape = available ? this.cagedChoice : null;
        const cluster = document.querySelector('.caged-cluster');
        if (cluster) {
            cluster.title = available ? '' : 'CAGED needs standard 6-string tuning';
        }
        document.querySelectorAll('.caged-btn').forEach((button) => {
            button.disabled = !available;
            const value = button.dataset.caged;
            button.classList.toggle('active', value === (this.cagedShape || 'off'));
        });
    }

    applyCagedOverlay() {
        this.clearCagedClasses();
        this.syncCagedControls();
        if (this.currentMode !== 'scale' || !this.cagedShape || !this.fretboard) return;

        const shapeNames = this.cagedShape === 'all' ? ['C', 'A', 'G', 'E', 'D'] : [this.cagedShape];
        shapeNames.forEach((shapeName) => {
            this.getCagedInstances(shapeName).forEach((instance) => {
                if (this.cagedShape !== 'all') {
                    this.cagedWindows.push({ start: instance.start, end: instance.end });
                }
                instance.tones.forEach((tone) => {
                    if (!this.isFretVisible(tone.fret)) return;
                    const key = `${tone.string},${tone.fret}`;
                    this.cagedTonePositions.add(key);
                    const noteCircle = this.fretboard.querySelector(`[data-string="${tone.string}"][data-position="${tone.fret}"] .note-circle`);
                    if (!noteCircle) return;
                    noteCircle.classList.add('caged-tone');
                    if (!noteCircle.classList.contains('scale-note') && !noteCircle.classList.contains('overlay-only')) {
                        noteCircle.classList.add('caged-only');
                    }
                });
            });
        });

        if (this.cagedShape === 'all') return;

        this.fretboard.querySelectorAll('.note-circle').forEach((circle) => {
            const position = circle.closest('.position');
            if (!position) return;
            const fret = parseInt(position.dataset.position, 10);
            if (Number.isNaN(fret) || this.isInCagedPosition(fret)) return;
            if (circle.classList.contains('scale-note') || circle.classList.contains('overlay-only') || circle.classList.contains('caged-tone')) {
                circle.classList.add('caged-out');
            }
        });
    }

    setCagedShape(shapeName) {
        this.cagedChoice = !shapeName || shapeName === 'off' ? null : shapeName;
        this.cagedShape = this.isCagedTuning() ? this.cagedChoice : null;
        this.applyCagedOverlay();
        this.updateFretboardDisplayText();
        this.updateViewTitle();
        this.refreshSequencePreview();
        this.persistPlaybackParameter('cagedShape');
    }

    setupCagedControls() {
        document.querySelectorAll('.caged-btn').forEach((button) => {
            button.addEventListener('click', () => {
                this.setCagedShape(button.dataset.caged);
            });
        });
        this.syncCagedControls();
    }

    setupOverlayChordControls() {
        document.querySelectorAll('.overlay-chord-btn[data-overlay]').forEach((button) => {
            button.addEventListener('click', (event) => {
                event.stopPropagation();
                this.setOverlayChord(button.dataset.overlay);
                document.querySelectorAll('.overlay-chords-dropdown').forEach((dropdown) => dropdown.classList.remove('open'));
            });
        });

        const rootSelect = document.getElementById('overlayChordRoot');
        if (rootSelect) {
            rootSelect.addEventListener('change', () => {
                this.overlayChordRoot = rootSelect.value === 'follow' ? null : rootSelect.value;
                this.applyOverlayChordTones();
                this.updateFretboardDisplayText();
                this.updateViewTitle();
                this.persistPlaybackParameter('overlayChord');
            });
        }
        this.updateOverlayRootOptions();
    }

    setupFretboard() {
        // Create the main grid container
        this.fretboard = document.createElement('div');
        this.fretboard.className = 'fretboard';
        this.fretboard.dataset.strings = String(this.strings);
        this.fretboard.classList.toggle('left-handed', this.isLeftHanded);
        this.fretboard.style.gridTemplateColumns = `auto repeat(${this.getFretCount()}, minmax(0, 1fr))`;
        
        // Create the grid cells - maintain the correct string order (low to high)
        for (let string = 0; string < this.strings; string++) {
            // Create a container for tuning controls and string label
            const stringHeader = document.createElement('div');
            stringHeader.className = 'string-header';
            
            // Add string tuning controls
            const tuningControls = document.createElement('div');
            tuningControls.className = 'string-tuning-controls';
            tuningControls.dataset.string = string;
            
            const tuneDownBtn = document.createElement('button');
            tuneDownBtn.className = 'string-tune-btn';
            tuneDownBtn.textContent = '-';
            tuneDownBtn.dataset.string = string;
            
            const tuneUpBtn = document.createElement('button');
            tuneUpBtn.className = 'string-tune-btn';
            tuneUpBtn.textContent = '+';
            tuneUpBtn.dataset.string = string;
            
            tuningControls.appendChild(tuneDownBtn);
            tuningControls.appendChild(tuneUpBtn);
            stringHeader.appendChild(tuningControls);

            // Add string label
            const stringLabel = document.createElement('div');
            stringLabel.className = 'string-label';
            stringLabel.textContent = `${this.getStringNumber(string)} (${this.openStrings[string]})`;
            stringHeader.appendChild(stringLabel);

            this.fretboard.appendChild(stringHeader);
            
            // Add position cells
            for (let position = 0; position <= this.frets; position++) {
                const cell = document.createElement('div');
                cell.className = 'position';
                cell.dataset.string = string;
                cell.dataset.position = position;
                
                // Add fret line
                if (position > 0) {
                    const fretLine = document.createElement('div');
                    fretLine.className = 'fret-line';
                    if (position === 1) {
                        fretLine.classList.add('nut');
                    }
                    cell.appendChild(fretLine);
                }
                
                // Add string line
                const stringLine = document.createElement('div');
                stringLine.className = 'string-line';
                cell.appendChild(stringLine);
                
                // Add note circle (hidden by default)
                const noteCircle = document.createElement('div');
                noteCircle.className = 'note-circle';
                noteCircle.textContent = this.getNoteAtPosition(string, position);
                noteCircle.title = 'Click to hear and color, double-click to color all';
                cell.appendChild(noteCircle);
                
                this.fretboard.appendChild(cell);
            }
        }
        
        // Create fret numbers row
        const fretNumbers = document.createElement('div');
        fretNumbers.className = 'fret-numbers';
        
        // Add empty cell for string labels column
        const emptyCell = document.createElement('div');
        emptyCell.className = 'fret-number';
        fretNumbers.appendChild(emptyCell);
        
        for (let i = 0; i <= this.frets; i++) {
            const fretNumber = document.createElement('div');
            fretNumber.className = 'fret-number';
            fretNumber.dataset.fret = String(i);
            fretNumber.textContent = i;
            fretNumbers.appendChild(fretNumber);
        }

        const fretRange = document.createElement('div');
        fretRange.className = 'fret-range';
        fretRange.setAttribute('role', 'group');
        fretRange.setAttribute('aria-label', 'Enabled fret range');

        const rangeSpacer = document.createElement('div');
        rangeSpacer.className = 'fret-range-spacer';
        fretRange.appendChild(rangeSpacer);

        const rangeTrack = document.createElement('div');
        rangeTrack.className = 'fret-range-track';

        const rangeFill = document.createElement('div');
        rangeFill.className = 'fret-range-fill';
        rangeTrack.appendChild(rangeFill);

        const startHandle = document.createElement('button');
        startHandle.type = 'button';
        startHandle.className = 'fret-range-handle start';
        startHandle.setAttribute('role', 'slider');
        startHandle.setAttribute('aria-label', 'First enabled fret');
        startHandle.setAttribute('aria-valuemin', '0');
        startHandle.setAttribute('aria-valuemax', String(this.frets));
        startHandle.setAttribute('aria-orientation', 'horizontal');

        const endHandle = document.createElement('button');
        endHandle.type = 'button';
        endHandle.className = 'fret-range-handle end';
        endHandle.setAttribute('role', 'slider');
        endHandle.setAttribute('aria-label', 'Last enabled fret');
        endHandle.setAttribute('aria-valuemin', '0');
        endHandle.setAttribute('aria-valuemax', String(this.frets));
        endHandle.setAttribute('aria-orientation', 'horizontal');

        rangeTrack.appendChild(startHandle);
        rangeTrack.appendChild(endHandle);
        fretRange.appendChild(rangeTrack);
        
        // Create fret markers row
        const fretMarkers = document.createElement('div');
        fretMarkers.className = 'fret-markers';
        
        // Add empty cell for string labels column
        const emptyMarkerCell = document.createElement('div');
        emptyMarkerCell.className = 'fret-marker';
        fretMarkers.appendChild(emptyMarkerCell);
        
        for (let i = 0; i <= this.frets; i++) {
            const markerCell = document.createElement('div');
            markerCell.className = 'fret-marker';
            markerCell.dataset.fret = String(i);
            
            // Add dots at specific fret positions
            if ([3, 5, 7, 9, 15, 17, 19, 21].includes(i)) {
                const dot = document.createElement('div');
                dot.className = 'dot';
                markerCell.appendChild(dot);
            } else if ([12, 24].includes(i)) {
                const doubleDot = document.createElement('div');
                doubleDot.className = 'double-dot';
                markerCell.appendChild(doubleDot);
            }
            
            fretMarkers.appendChild(markerCell);
        }
        
        this.fretboard.appendChild(fretNumbers);
        this.fretboard.appendChild(fretRange);
        this.fretboard.appendChild(fretMarkers);
        
        // Add the fretboard to the container
        this.container.appendChild(this.fretboard);
        this.applyFretRange();
    }

    setupModeControls() {
        const modeButtons = document.querySelectorAll('.mode-btn[data-mode]');
        modeButtons.forEach(btn => {
            btn.addEventListener('click', () => {
                modeButtons.forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                this.currentMode = btn.dataset.mode;
                this.updateModeUI();
                this.redrawCurrentView();
                this.container.dispatchEvent(new Event('modeChanged'));
            });
        });
    }

    updateModeUI() {
        // Hide all mode content
        document.querySelectorAll('.mode-content').forEach(content => {
            content.classList.remove('active');
        });
        
        // Show content for current mode
        const currentContent = document.querySelector(`.${this.currentMode}-selector`);
        if (currentContent) {
            currentContent.classList.add('active');
        }
    }

    updateScaleDisplay() {
        // Clear previous scale positions
        this.scalePositions.clear();
        this.overlayPositions.clear();
        
        // First, clear all scale and root note classes from all note circles
        const noteCircles = this.fretboard.querySelectorAll('.note-circle');
        noteCircles.forEach(circle => {
            circle.classList.remove('scale-note', 'root-note', 'third-note', 'fifth-note', 'seventh-note', 'ninth-note', 'chord-tone', 'overlay-only', 'caged-tone', 'caged-only', 'caged-out');
        });
        this.cagedTonePositions.clear();
        this.cagedWindows = [];
        
        // Get root note index
        const rootIndex = this.notes.indexOf(this.rootNote);
        
        // Find all positions that match the scale/arpeggio
        for (let string = 0; string < this.strings; string++) {
            for (let position = this.fretStart; position <= this.fretEnd; position++) {
                const note = this.getNoteAtPosition(string, position);
                const noteIndex = this.notes.indexOf(note);
                const interval = (noteIndex - rootIndex + 12) % 12;
                
                const pattern = this.getCurrentDisplayPattern();
                
                if (this.patternHasInterval(pattern, interval)) {
                    this.scalePositions.add(`${string},${position}`);
                    const noteCircle = this.fretboard.querySelector(`[data-string="${string}"][data-position="${position}"] .note-circle`);
                    if (!noteCircle) continue;
                    noteCircle.classList.add('scale-note');
                    
                    // In scale mode, only add root-note class for root notes
                    if (interval === 0) {
                        noteCircle.classList.add('root-note');
                    }
                    // Only add other note type classes in chord mode
                    else if (this.currentMode === 'chord') {
                        if (interval === 3 || interval === 4) {
                            noteCircle.classList.add('third-note');
                        } else if (interval === 7) {
                            noteCircle.classList.add('fifth-note');
                        } else if (interval === 10 || interval === 11) {
                            noteCircle.classList.add('seventh-note');
                        }
                    }
                }
            }
        }
        this.applyOverlayChordTones();
        this.updateFretboardDisplayText();
        this.updateStringMuteState();
        this.refreshSequencePreview();
    }

    updateStringMuteState() {
        if (!this.fretboard) return;
        const chordMode = this.currentMode === 'chord';
        const headers = this.fretboard.querySelectorAll('.string-header');
        for (let string = 0; string < this.strings; string++) {
            const muted = chordMode && this.activeStrings && !this.activeStrings.has(string);
            this.fretboard.querySelectorAll(`[data-string="${string}"]`).forEach((el) => {
                el.classList.toggle('string-muted', muted);
            });
            if (headers[string]) {
                headers[string].classList.toggle('string-muted', muted);
            }
        }
    }

    setupScaleControls() {
        // Key selector
        const keyButtons = document.querySelectorAll('.key-btn');
        this.setActiveKeyButtons('C');
        keyButtons.forEach(btn => {
            btn.addEventListener('click', () => {
                this.applyKeySelection(btn.dataset.key);
                this.closeKeyMenus();
            });
        });
        this.setupKeyWheels();

        // Scale/Arpeggio selector
        const scaleButtons = document.querySelectorAll('.scale-btn, .arpeggio-btn');
        const customIntervals = document.querySelector('.custom-intervals');
        
        scaleButtons.forEach(btn => {
            btn.addEventListener('click', () => {
                const selectedScale = btn.dataset.scale;
                if (!selectedScale) return;
                // Remove active class from all buttons in current mode
                const currentModeButtons = document.querySelectorAll(`.${this.currentMode}-selector .${this.currentMode}-btn`);
                currentModeButtons.forEach(b => b.classList.remove('active'));
                // Add active class to clicked button
                btn.classList.add('active');
                const dropdown = btn.closest('.major-modes-dropdown, .melodic-minor-dropdown, .harmonic-minor-dropdown, .pentatonic-dropdown, .symmetrical-dropdown, .special-scales-dropdown');
                const toggle = dropdown?.querySelector('.dropdown-toggle, .dropdown-btn');
                if (toggle) toggle.classList.add('active');
                this.currentScale = selectedScale;

                // Show/hide custom intervals row
                if (customIntervals) {
                    if (this.currentScale === 'custom') {
                        customIntervals.style.display = 'flex';
                        this.initializeCustomScale();
                    } else {
                        customIntervals.style.display = 'none';
                    }
                }

                this.updateNotationBasedOnKey();
                this.updateScaleDisplay();
                // Update view title
                this.updateViewTitle();
                this.refreshSequencePreview();
            });
        });

        // Custom interval buttons
        const intervalButtons = document.querySelectorAll('.interval-btn');
        intervalButtons.forEach(btn => {
            btn.addEventListener('click', () => {
                btn.classList.toggle('active');
                this.updateCustomScale();
            });
        });

        // Reset button
        this.setupResetScaleButton();
    }

    initializeCustomScale() {
        // Clear any previous custom scale
        this.scales.custom = [0]; // Always include root note
        
        // Reset all interval buttons except root
        const intervalButtons = document.querySelectorAll('.interval-btn');
        intervalButtons.forEach(btn => {
            if (btn.dataset.interval === '0') {
                btn.classList.add('active');
                btn.disabled = true; // Root note cannot be deselected
            } else {
                btn.classList.remove('active');
                btn.disabled = false;
            }
        });
    }

    updateCustomScale() {
        // Get all active intervals
        const activeIntervals = Array.from(document.querySelectorAll('.interval-btn.active'))
            .map(btn => parseInt(btn.dataset.interval))
            .sort((a, b) => a - b);

        // Update the custom scale
        this.scales.custom = activeIntervals;
        this.updateScaleDisplay();
    }

    setupResetScaleButton() {
        const resetScaleBtn = document.getElementById('resetScaleBtn');
        if (resetScaleBtn) {
            /*resetScaleBtn.textContent = 'Rst';*/
            resetScaleBtn.addEventListener('click', () => {
                this.resetScale();
                // Remove active class from all buttons in current mode
                const currentModeButtons = document.querySelectorAll(`.${this.currentMode}-selector .${this.currentMode}-btn`);
                currentModeButtons.forEach(b => b.classList.remove('active'));
            });
        }
    }

    bindFretboardListeners() {
        // Remove any existing event listeners from the fretboard
        if (this.fretboard) {
            const newFretboard = this.fretboard.cloneNode(true);
            this.fretboard.parentNode.replaceChild(newFretboard, this.fretboard);
            this.fretboard = newFretboard;
        }

        const applyPositionSelection = (position, shouldSelect) => {
            if (!position) return;
            const string = parseInt(position.dataset.string, 10);
            const pos = parseInt(position.dataset.position, 10);
            if (Number.isNaN(string) || Number.isNaN(pos) || pos > this.frets) return;

            const noteCircle = position.querySelector('.note-circle');
            if (!noteCircle) return;

            const positionKey = `${string},${pos}`;
            if (shouldSelect) {
                this.selectedPositions.add(positionKey);
                this.noteColors.set(positionKey, this.selectedColor);
                noteCircle.classList.add('selected');

                const hex = this.selectedColor.replace('#', '');
                const r = parseInt(hex.substring(0, 2), 16);
                const g = parseInt(hex.substring(2, 4), 16);
                const b = parseInt(hex.substring(4, 6), 16);
                noteCircle.style.backgroundColor = `rgb(${r}, ${g}, ${b})`;
            } else {
                this.selectedPositions.delete(positionKey);
                this.noteColors.delete(positionKey);
                noteCircle.classList.remove('selected');
                noteCircle.style.backgroundColor = '';

                // Restore scale/chord visuals if this note belongs to the active pattern
                if (noteCircle.classList.contains('root-note') || noteCircle.classList.contains('scale-note')) {
                    noteCircle.style.backgroundColor = 'rgba(77, 124, 255, 0.88)';
                } else if (noteCircle.classList.contains('overlay-only')) {
                    noteCircle.style.backgroundColor = '#2c241e';
                }
            }
        };

        const toggleSinglePositionSelection = (position) => {
            const string = parseInt(position.dataset.string, 10);
            const pos = parseInt(position.dataset.position, 10);
            if (Number.isNaN(string) || Number.isNaN(pos) || pos > this.frets) return;
            const positionKey = `${string},${pos}`;
            const isSelected = this.selectedPositions.has(positionKey);
            applyPositionSelection(position, !isSelected);
        };

        let pendingSingleClickTimeout = null;
        const singleClickDelayMs = 220;

        // Single click: toggle only clicked note position.
        this.fretboard.addEventListener('pointerdown', (e) => {
            if (e.button !== 0) return;
            const position = e.target.closest('.position');
            if (!position || position.classList.contains('fret-disabled')) return;
            this.playClickedFret(position);
        });

        this.fretboard.addEventListener('click', (e) => {
            const position = e.target.closest('.position');
            if (!position || position.classList.contains('fret-disabled')) return;

            if (e.detail > 1) return;
            clearTimeout(pendingSingleClickTimeout);
            pendingSingleClickTimeout = setTimeout(() => {
                toggleSinglePositionSelection(position);
                pendingSingleClickTimeout = null;
            }, singleClickDelayMs);
        });

        // Double click: toggle all occurrences of the clicked note on the fretboard.
        this.fretboard.addEventListener('dblclick', (e) => {
            const clickedPosition = e.target.closest('.position');
            if (!clickedPosition || clickedPosition.classList.contains('fret-disabled')) return;

            clearTimeout(pendingSingleClickTimeout);
            pendingSingleClickTimeout = null;

            const clickedCircle = clickedPosition.querySelector('.note-circle');
            if (!clickedCircle) return;

            const targetNote = clickedCircle.textContent.trim();
            if (!targetNote) return;

            const matchingPositions = Array.from(this.fretboard.querySelectorAll('.position')).filter((position) => {
                const pos = parseInt(position.dataset.position, 10);
                if (Number.isNaN(pos) || pos > this.frets || !this.isFretVisible(pos)) return false;
                const circle = position.querySelector('.note-circle');
                return !!circle && circle.textContent.trim() === targetNote;
            });

            if (!matchingPositions.length) return;

            const allAlreadySelected = matchingPositions.every((position) => {
                const string = parseInt(position.dataset.string, 10);
                const pos = parseInt(position.dataset.position, 10);
                return this.selectedPositions.has(`${string},${pos}`);
            });

            matchingPositions.forEach((position) => {
                applyPositionSelection(position, !allAlreadySelected);
            });
        });

        const stringTuneButtons = this.fretboard.querySelectorAll('.string-tune-btn');
        stringTuneButtons.forEach(button => {
            button.addEventListener('click', () => {
                const string = parseInt(button.dataset.string);
                const isUp = button.textContent === '+';
                this.adjustStringTuning(string, isUp ? 1 : -1);
            });
        });

        this.bindFretRangeListeners();
    }

    setupEventListeners() {
        this.bindFretboardListeners();

        // Add color button event listeners
        const colorButtons = document.querySelectorAll('.color-btn');
        if (!this.colorControlsBound) {
            colorButtons.forEach(button => {
                button.addEventListener('click', (e) => {
                    // Remove active class from all color buttons
                    colorButtons.forEach(btn => btn.classList.remove('active'));
                    // Add active class to clicked button
                    button.classList.add('active');
                    // Update selected color
                    this.selectedColor = button.dataset.color;
                });
            });
            this.colorControlsBound = true;
        }

        // Set default color button as active
        if (!document.querySelector('.color-btn.active')) {
            const defaultColorBtn = document.querySelector('.color-btn[data-color="#006400"]');
            if (defaultColorBtn) {
                defaultColorBtn.classList.add('active');
            }
        }

        // Define brighter shades for root notes
        this.getBrighterShade = (color) => {
            const colorMap = {
                '#006400': '#00CC00',  // Less bright green
                '#FF0000': '#FF4D4D',  // Less bright red
                '#ff6b1a': '#FF884D',  // Less bright orange
                '#FF69B4': '#FF99CC',  // Less bright pink 
                '#9400D3': '#B366FF',  // Less bright violet
                '#008080': '#00B3B3'   // Less bright teal
            };
            return colorMap[color] || color;
        };

        // Add notation toggle listener
        const notationToggle = document.getElementById('notationToggle');
        if (notationToggle) {
            // Remove any existing listeners by cloning and replacing the button
            const newNotationToggle = notationToggle.cloneNode(true);
            notationToggle.parentNode.replaceChild(newNotationToggle, notationToggle);
            
            newNotationToggle.addEventListener('click', () => {
                // Store the current root note's chromatic index before changing notation
                const rootIndex = Math.max(this.notesSharp.indexOf(this.rootNote), this.notesFlat.indexOf(this.rootNote));
                
                // Toggle notation
                this.useSharps = !this.useSharps;
                this.notes = this.useSharps ? this.notesSharp : this.notesFlat;
                newNotationToggle.classList.toggle('active', !this.useSharps);
                
                // Preserve the root note's identity by using the stored index
                this.rootNote = this.notes[rootIndex];
                
                // Update display based on mode
                this.updateKeyButtons();
                if (this.currentMode === 'chord') {
                    // In chord mode, only update the display text without recalculating positions
                    this.updateFretboardDisplayText();
                } else {
                    // For other modes, perform full update
                    this.updateFretboardDisplay();
                }
                this.refreshSequencePreview();
                this.persistPlaybackParameter('notation');
            });
        }

        // Add degree toggle listener
        const degreeToggle = document.getElementById('degreeToggle');
        if (degreeToggle) {
            // Remove any existing listeners by cloning and replacing the button
            const newDegreeToggle = degreeToggle.cloneNode(true);
            degreeToggle.parentNode.replaceChild(newDegreeToggle, degreeToggle);
            
            newDegreeToggle.addEventListener('click', () => {
                this.showDegrees = !this.showDegrees;
                newDegreeToggle.classList.toggle('active');
                if (this.currentMode === 'chord') {
                    // In chord mode, only update the display text without recalculating positions
                    this.updateFretboardDisplayText();
                } else {
                    // For other modes, perform full update
                    this.updateFretboardDisplay();
                }
                this.persistPlaybackParameter('noteDegreeDisplay');
            });
        }

        // Add tuning adjustment listeners
        const tuneDownBtn = document.getElementById('tuneDownBtn');
        const tuneUpBtn = document.getElementById('tuneUpBtn');
        if (tuneDownBtn && tuneUpBtn) {
            // Remove any existing listeners by cloning and replacing the buttons
            const newTuneDownBtn = tuneDownBtn.cloneNode(true);
            const newTuneUpBtn = tuneUpBtn.cloneNode(true);
            tuneDownBtn.parentNode.replaceChild(newTuneDownBtn, tuneDownBtn);
            tuneUpBtn.parentNode.replaceChild(newTuneUpBtn, tuneUpBtn);
            
            newTuneDownBtn.addEventListener('click', () => this.adjustTuning(-1));
            newTuneUpBtn.addEventListener('click', () => this.adjustTuning(1));
        }

        // Add instrument selection listeners
        const instrumentBtn = document.getElementById('instrumentBtn');
        const instrumentOptions = document.getElementById('instrumentOptions');
        if (instrumentBtn && instrumentOptions) {
            // Remove any existing listeners
            const newInstrumentBtn = instrumentBtn.cloneNode(true);
            instrumentBtn.parentNode.replaceChild(newInstrumentBtn, instrumentBtn);
            
            const newInstrumentOptions = instrumentOptions.cloneNode(true);
            instrumentOptions.parentNode.replaceChild(newInstrumentOptions, instrumentOptions);

            // Toggle dropdown on button click
            newInstrumentBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                newInstrumentOptions.classList.toggle('show');
            });

            // Close dropdown when clicking outside
            document.addEventListener('click', (e) => {
                if (!newInstrumentBtn.contains(e.target) && !newInstrumentOptions.contains(e.target)) {
                    newInstrumentOptions.classList.remove('show');
                    newInstrumentOptions.querySelectorAll('.instrument-submenu.open').forEach((submenu) => submenu.classList.remove('open'));
                }
            });

            // Handle instrument selection
            newInstrumentOptions.querySelectorAll('.instrument-option').forEach(option => {
                option.addEventListener('click', (e) => {
                    e.stopPropagation();
                    if (!option.hasAttribute('data-instrument')) {
                        const submenu = option.closest('.instrument-submenu');
                        if (submenu) submenu.classList.toggle('open');
                        return;
                    }
                    const instrument = option.getAttribute('data-instrument');
                    this.setInstrument(instrument);
                });
            });
        }

        this.syncHandednessControl();

        // Direction button setup and click handler
        const directionBtn = document.getElementById('directionBtn');
        if (directionBtn) {
            // Ensure initial state is set
            if (!directionBtn.dataset.direction) {
                directionBtn.dataset.direction = 'up';
                directionBtn.textContent = 'Up';
            }
            
            // Remove any existing click listeners by cloning and replacing
            const newDirectionBtn = directionBtn.cloneNode(true);
            directionBtn.parentNode.replaceChild(newDirectionBtn, directionBtn);
            
            // Add click listener to the new button
            newDirectionBtn.addEventListener('click', (e) => {
                e.preventDefault(); // Prevent any default behavior
                
                // Current direction
                const current = newDirectionBtn.dataset.direction || 'up';
                // Direction cycling map
                let newDirection;
                let newText;
                
                // Explicit state machine approach
                if (current === 'up') {
                    newDirection = 'down';
                    newText = 'Down';
                } else if (current === 'down') {
                    newDirection = 'updown';
                    newText = 'U→D';
                } else if (current === 'updown') {
                    newDirection = 'downup';
                    newText = 'D→U';
                } else {
                    newDirection = 'up';
                    newText = 'Up';
                }
                
                // Update button state
                newDirectionBtn.dataset.direction = newDirection;
                newDirectionBtn.textContent = newText;
                this.persistPlaybackParameter('direction');
                this.refreshSequencePreview();
            });
        } else {
            console.error('Direction button not found in DOM');
        }
        
        // Interval button setup and click handler
        const intervalBtn = document.getElementById('intervalBtn');
        if (intervalBtn) {
            // Ensure initial state is set
            if (!intervalBtn.dataset.interval) {
                intervalBtn.dataset.interval = '1';
                intervalBtn.textContent = '1st';
            }
            
            // Remove any existing click listeners by cloning and replacing
            const newIntervalBtn = intervalBtn.cloneNode(true);
            intervalBtn.parentNode.replaceChild(newIntervalBtn, intervalBtn);
            
            // Add click listener to the new button
            newIntervalBtn.addEventListener('click', (e) => {
                e.preventDefault();
                
                // Current interval
                const current = parseInt(newIntervalBtn.dataset.interval) || 1;
                
                // Cycle through intervals 1-7
                let newInterval = current + 1;
                if (newInterval > 7) newInterval = 1;
                
                // Text mapping for ordinals
                const ordinals = {
                    1: '1st',
                    2: '2nd',
                    3: '3rd',
                    4: '4th',
                    5: '5th',
                    6: '6th',
                    7: '7th'
                };
                
                // Update button state
                newIntervalBtn.dataset.interval = newInterval.toString();
                newIntervalBtn.textContent = ordinals[newInterval];
                this.persistPlaybackParameter('degreeJump');
                this.refreshSequencePreview();
            });
        } else {
            console.error('Interval button not found in DOM');
        }
        
        // Pattern button setup and click handler
        const patternBtn = document.getElementById('patternBtn');
        if (patternBtn) {
            // Ensure initial state is set
            if (!patternBtn.dataset.pattern) {
                patternBtn.dataset.pattern = '1';
                patternBtn.textContent = '1';
            }

            // Remove any existing click listeners by cloning and replacing
            const newPatternBtn = patternBtn.cloneNode(true);
            patternBtn.parentNode.replaceChild(newPatternBtn, patternBtn);

            // Add click listener to the new button
            newPatternBtn.addEventListener('click', (e) => {
                e.preventDefault();

                // Current pattern length
                const current = parseInt(newPatternBtn.dataset.pattern, 10) || 1;

                // Cycle through pattern lengths 1-6
                let newPattern = current + 1;
                if (newPattern > 6) newPattern = 1;

                // Update button state
                newPatternBtn.dataset.pattern = newPattern.toString();
                newPatternBtn.textContent = newPattern.toString();
                this.updatePermutationControls();
                this.persistPlaybackParameter('patternLength');
                this.persistPlaybackParameter('permutation');
                this.refreshSequencePreview();
            });
        } else {
            console.error('Pattern button not found in DOM');
        }

        // Permutation controls logic
        this.permutations = [];
        this.currentPermutationIndex = 0;

        const permLeft = document.getElementById('permLeft');
        const permRight = document.getElementById('permRight');
        const permDisplay = document.getElementById('permDisplay');

        if (permDisplay) {
            permDisplay.contentEditable = 'true';
            permDisplay.spellcheck = false;
            permDisplay.addEventListener('click', (e) => e.stopPropagation());
            permDisplay.addEventListener('keydown', (e) => {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    this.updatePermutationControls();
                    permDisplay.blur();
                }
            });
            permDisplay.addEventListener('blur', () => {
                this.updatePermutationControls();
                this.persistPlaybackParameter('permutation');
                this.refreshSequencePreview();
            });
        }

        if (permLeft) {
            const newPermLeft = permLeft.cloneNode(true);
            permLeft.parentNode.replaceChild(newPermLeft, permLeft);
            newPermLeft.addEventListener('click', () => {
                if (!this.permutations.length) return;
                this.currentPermutationIndex = (this.currentPermutationIndex - 1 + this.permutations.length) % this.permutations.length;
                if (permDisplay) permDisplay.textContent = this.permutations[this.currentPermutationIndex];
                this.persistPlaybackParameter('permutation');
                this.refreshSequencePreview();
            });
        }
        if (permRight) {
            const newPermRight = permRight.cloneNode(true);
            permRight.parentNode.replaceChild(newPermRight, permRight);
            newPermRight.addEventListener('click', () => {
                if (!this.permutations.length) return;
                this.currentPermutationIndex = (this.currentPermutationIndex + 1) % this.permutations.length;
                if (permDisplay) permDisplay.textContent = this.permutations[this.currentPermutationIndex];
                this.persistPlaybackParameter('permutation');
                this.refreshSequencePreview();
            });
        }

        this.updatePermutationControls();
    }

    applyKeySelection(keyName) {
        this.setActiveKeyButtons(keyName);
        const keyIndex = this.noteNameToSemitone(keyName);
        this.rootNote = keyIndex === -1 ? keyName : this.notes[keyIndex];
        this.updateNotationBasedOnKey();
        if (this.currentMode === 'chord') {
            this.updateChordDisplay();
        } else {
            this.updateScaleDisplay();
        }
        this.updateViewTitle();
        this.refreshSequencePreview();
    }

    selectKeyBySemitone(index) {
        const key = this.notesSharp[((index % 12) + 12) % 12];
        const button = document.querySelector(`.key-btn[data-key="${key}"]`);
        if (button) button.click();
        else this.applyKeySelection(key);
    }

    stepKey(delta) {
        const current = this.noteNameToSemitone(this.rootNote);
        if (current < 0) return;
        this.selectKeyBySemitone(current + delta);
    }

    closeKeyMenus() {
        document.querySelectorAll('.key-wheel.open').forEach((wheel) => {
            wheel.classList.remove('open');
            const menu = wheel.querySelector('.key-wheel-menu');
            const current = wheel.querySelector('.key-wheel-current');
            if (menu) menu.hidden = true;
            if (current) current.setAttribute('aria-expanded', 'false');
        });
    }

    syncKeyWheels() {
        const rootIndex = this.noteNameToSemitone(this.rootNote);
        const safeIndex = rootIndex === -1 ? 0 : rootIndex;
        const prev = this.notes[(safeIndex + 11) % 12];
        const current = this.notes[safeIndex];
        const next = this.notes[(safeIndex + 1) % 12];
        document.querySelectorAll('.key-wheel').forEach((wheel) => {
            const prevSide = wheel.querySelector('.key-wheel-side[data-offset="-1"]');
            const nextSide = wheel.querySelector('.key-wheel-side[data-offset="1"]');
            const currentBtn = wheel.querySelector('.key-wheel-current');
            if (prevSide) {
                prevSide.textContent = prev;
                prevSide.setAttribute('aria-label', `Key ${prev}`);
            }
            if (nextSide) {
                nextSide.textContent = next;
                nextSide.setAttribute('aria-label', `Key ${next}`);
            }
            if (currentBtn) {
                currentBtn.textContent = current;
                currentBtn.setAttribute('aria-label', `Current key ${current}. Open key list`);
            }
        });
    }

    setupKeyWheels() {
        document.querySelectorAll('.key-wheel').forEach((wheel) => {
            const face = wheel.querySelector('.key-wheel-face');
            const current = wheel.querySelector('.key-wheel-current');
            const menu = wheel.querySelector('.key-wheel-menu');
            if (!face || !current || !menu) return;

            wheel.querySelectorAll('.key-wheel-step').forEach((button) => {
                button.addEventListener('click', () => this.stepKey(Number(button.dataset.dir) || 0));
            });
            wheel.querySelectorAll('.key-wheel-side').forEach((button) => {
                button.addEventListener('click', () => this.stepKey(Number(button.dataset.offset) || 0));
            });
            current.addEventListener('click', () => {
                if (face.dataset.suppressClick === 'true') return;
                const willOpen = !wheel.classList.contains('open');
                this.closeKeyMenus();
                if (!willOpen) return;
                wheel.classList.add('open');
                menu.hidden = false;
                current.setAttribute('aria-expanded', 'true');
            });

            let lastWheelStep = 0;
            face.addEventListener('wheel', (event) => {
                event.preventDefault();
                const now = Date.now();
                if (now - lastWheelStep < 90) return;
                const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
                if (!delta) return;
                lastWheelStep = now;
                this.stepKey(delta > 0 ? 1 : -1);
            }, { passive: false });

            let dragStartX = null;
            let dragged = false;
            face.addEventListener('pointerdown', (event) => {
                if (event.button != null && event.button !== 0) return;
                dragStartX = event.clientX;
                dragged = false;
            });
            face.addEventListener('pointermove', (event) => {
                if (dragStartX == null) return;
                const dx = event.clientX - dragStartX;
                if (Math.abs(dx) < 20) return;
                if (!dragged) {
                    dragged = true;
                    face.setPointerCapture?.(event.pointerId);
                }
                this.stepKey(dx < 0 ? 1 : -1);
                dragStartX = event.clientX;
            });
            const endDrag = () => {
                if (dragged) {
                    face.dataset.suppressClick = 'true';
                    window.setTimeout(() => {
                        delete face.dataset.suppressClick;
                    }, 0);
                }
                dragStartX = null;
                dragged = false;
            };
            face.addEventListener('pointerup', endDrag);
            face.addEventListener('pointercancel', endDrag);

            face.addEventListener('keydown', (event) => {
                if (event.key === 'ArrowLeft' || event.key === 'ArrowDown') {
                    event.preventDefault();
                    this.stepKey(-1);
                } else if (event.key === 'ArrowRight' || event.key === 'ArrowUp') {
                    event.preventDefault();
                    this.stepKey(1);
                } else if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    current.click();
                } else if (event.key === 'Escape') {
                    this.closeKeyMenus();
                }
            });
        });

        if (!this.keyMenuBound) {
            document.addEventListener('click', (event) => {
                if (!event.target.closest('.key-wheel')) this.closeKeyMenus();
            });
            document.addEventListener('keydown', (event) => {
                if (event.key === 'Escape') this.closeKeyMenus();
            });
            this.keyMenuBound = true;
        }

        this.syncKeyWheels();
    }

    setActiveKeyButtons(rootNote) {
        const rootIndex = this.noteNameToSemitone(rootNote);
        document.querySelectorAll('.key-btn').forEach((button) => {
            const buttonIndex = this.noteNameToSemitone(button.dataset.key);
            const isActive = rootIndex === -1
                ? button.dataset.key === rootNote
                : buttonIndex === rootIndex;
            button.classList.toggle('active', isActive);
        });
        this.syncKeyWheels();
    }

    updateKeyButtons() {
        const keyButtons = document.querySelectorAll('.key-btn');
        keyButtons.forEach(button => {
            const currentKey = button.getAttribute('data-key');
            const noteIndex = this.noteNameToSemitone(currentKey);
            if (noteIndex !== -1) {
                button.textContent = this.notes[noteIndex];
            }
        });
        this.syncKeyWheels();
        this.updateOverlayRootOptions();
    }

    setupResetButton() {
        const resetButton = document.getElementById('resetNotesBtn');
        if (resetButton) {
            resetButton.addEventListener('click', () => this.resetNotes());
        }
    }

    resetNotes() {
        // Clear all selected positions
        this.selectedPositions.clear();
        this.noteColors.clear();
        
        // Remove selected class and clear background colors from all note circles
        const noteCircles = this.fretboard.querySelectorAll('.note-circle');
        noteCircles.forEach(circle => {
            circle.classList.remove('selected');
            // Only clear background color if it's not part of an active scale
            if (!circle.classList.contains('scale-note')) {
                circle.style.backgroundColor = '';
            } else {
                // Restore scale note colors
                circle.style.backgroundColor = 'rgba(77, 124, 255, 0.88)';
            }
        });
    }

    resetScale() {
        // Clear scale positions
        this.scalePositions.clear();
        
        // Remove scale-related classes and clear background colors from all note circles
        const noteCircles = this.fretboard.querySelectorAll('.note-circle');
        noteCircles.forEach(circle => {
            circle.classList.remove('scale-note', 'root-note', 'third-note', 'fifth-note', 'seventh-note', 'ninth-note', 'chord-tone', 'overlay-only', 'caged-tone', 'caged-only', 'caged-out');
            // Only clear background color if it's not manually selected
            if (!circle.classList.contains('selected')) {
                circle.style.backgroundColor = '';
            }
        });

        // Reset all buttons in current mode to default color
        const currentModeButtons = document.querySelectorAll(`.${this.currentMode}-selector .${this.currentMode}-btn`);
        currentModeButtons.forEach(b => b.classList.remove('active'));
        
        // Hide custom intervals row
        const customIntervals = document.querySelector('.custom-intervals');
        if (customIntervals) {
            customIntervals.style.display = 'none';
        }
        
        // If in scale or chord mode, reactivate only the C button
        if (this.currentMode === 'scale' || this.currentMode === 'chord') {
            this.setActiveKeyButtons('C');
            this.rootNote = 'C';  // Reset root note to C
            
            // Update view title after resetting to C
            this.updateViewTitle();
        }
        
        this.setCagedShape('off');

        // Stop scale playback if it's running
        if (this.scalePlayer?.isPlaying) {
            this.stopScalePlay();
        }
    }

    getNoteAtPosition(string, position) {
        // Get the open string note from the current instrument's tuning
        const openStringNote = this.openStrings[string];
        
        // Find the index in the sharp notes array (our reference)
        const sharpIndex = this.notesSharp.indexOf(openStringNote);
        if (sharpIndex === -1) {
            // If not found in sharp notes, try flat notes
            const flatIndex = this.notesFlat.indexOf(openStringNote);
            if (flatIndex !== -1) {
                // Convert the index to sharp notation
                const sharpNote = this.notesSharp[flatIndex];
                const sharpIndex = this.notesSharp.indexOf(sharpNote);
                const noteIndex = (sharpIndex + position) % 12;
                return this.notes[noteIndex];
            }
        }
        
        // Calculate the note index based on the open string and position
        const noteIndex = (sharpIndex + position) % 12;
        return this.notes[noteIndex];
    }

    noteNameToSemitone(noteName) {
        if (!noteName) return -1;
        const sharpIndex = this.notesSharp.indexOf(noteName);
        if (sharpIndex !== -1) return sharpIndex;
        return this.notesFlat.indexOf(noteName);
    }

    parseOctavedNote(noteWithOctave) {
        if (typeof noteWithOctave !== 'string') return null;
        const match = noteWithOctave.match(/^([A-G](?:#|b)?)(-?\d+)$/);
        if (!match) return null;
        return {
            note: match[1],
            octave: parseInt(match[2], 10)
        };
    }

    noteToMidi(noteWithOctave) {
        const parsed = this.parseOctavedNote(noteWithOctave);
        if (!parsed) return null;
        const semitone = this.noteNameToSemitone(parsed.note);
        if (semitone === -1) return null;
        return (parsed.octave + 1) * 12 + semitone;
    }

    midiToSharpNote(midi) {
        const semitone = ((midi % 12) + 12) % 12;
        const octave = Math.floor(midi / 12) - 1;
        return `${this.notesSharp[semitone]}${octave}`;
    }

    formatNoteForDisplay(noteWithOctave) {
        const parsed = this.parseOctavedNote(noteWithOctave);
        if (!parsed) return noteWithOctave;
        const semitone = this.noteNameToSemitone(parsed.note);
        if (semitone === -1) return noteWithOctave;
        const displayNotes = this.useSharps ? this.notesSharp : this.notesFlat;
        return `${displayNotes[semitone]}${parsed.octave}`;
    }

    getOpenStringMidi(stringIndex) {
        const tuningWithOctaves = this.instrumentTunings[this.currentInstrument]?.tuning || [];
        const openNote = tuningWithOctaves[stringIndex];
        if (!openNote) return null;
        return this.noteToMidi(openNote);
    }

    getPositionMidi(stringIndex, position) {
        const openMidi = this.getOpenStringMidi(stringIndex);
        if (openMidi === null) return null;
        return openMidi + position;
    }

    getCurrentPlaybackPattern() {
        if (this.currentMode === 'chord') {
            return this.chords[this.currentChord];
        }
        return this.scales[this.currentScale];
    }

    normalizeInterval(interval) {
        return ((Number(interval) % 12) + 12) % 12;
    }

    patternHasInterval(pattern, interval) {
        if (!Array.isArray(pattern)) return false;
        const target = this.normalizeInterval(interval);
        return pattern.some((value) => this.normalizeInterval(value) === target);
    }

    getPatternDegreeIndex(pattern, interval) {
        if (!Array.isArray(pattern)) return -1;
        const target = this.normalizeInterval(interval);
        return pattern.findIndex((value) => this.normalizeInterval(value) === target);
    }

    getCurrentDisplayPattern() {
        if (this.currentMode === 'chord') {
            return this.chords[this.currentChord] || [];
        }
        return this.scales[this.currentScale] || [];
    }

    getKeySignature(rootNote) {
        if (this.keySignatures[rootNote]) return this.keySignatures[rootNote];
        const index = this.noteNameToSemitone(rootNote);
        if (index === -1) return null;
        return this.keySignatures[this.notesSharp[index]] || this.keySignatures[this.notesFlat[index]] || { sharps: 0, flats: 0 };
    }

    getStringNumber(index) {
        const numbers = this.instrumentTunings[this.currentInstrument]?.stringNumbers;
        return numbers?.[index] ?? (index + 1);
    }

    redrawCurrentView() {
        if (this.currentMode === 'chord') {
            if (!this.currentChord) this.currentChord = 'major';
            this.updateChordDisplay();
        } else {
            if (!this.currentScale || !Array.isArray(this.scales[this.currentScale])) {
                this.currentScale = 'major';
            }
            this.updateScaleDisplay();
            this.updateFretboardDisplay();
        }
        this.updateViewTitle();
        this.refreshSequencePreview();
    }

    setupDropdownMenus() {
        const dropdowns = document.querySelectorAll('.major-modes-dropdown, .melodic-minor-dropdown, .harmonic-minor-dropdown, .pentatonic-dropdown, .symmetrical-dropdown, .special-scales-dropdown, .special-chords-dropdown, .overlay-chords-dropdown');
        dropdowns.forEach((dropdown) => {
            const toggle = dropdown.querySelector('.dropdown-toggle, .dropdown-btn');
            if (!toggle) return;
            toggle.addEventListener('click', (event) => {
                event.stopPropagation();
                const willOpen = !dropdown.classList.contains('open');
                dropdowns.forEach((item) => item.classList.remove('open'));
                dropdown.classList.toggle('open', willOpen);
            });
        });
        document.addEventListener('click', () => {
            dropdowns.forEach((item) => item.classList.remove('open'));
        });
    }

    getLowestAvailableRootMidi() {
        const rootSemitone = this.noteNameToSemitone(this.rootNote);
        if (rootSemitone === -1) return null;

        let lowestRootMidi = null;
        const candidatePositions = [];

        if (this.scalePositions && this.scalePositions.size > 0) {
            this.scalePositions.forEach((positionKey) => {
                const [stringStr, positionStr] = positionKey.split(',');
                candidatePositions.push({
                    string: parseInt(stringStr, 10),
                    position: parseInt(positionStr, 10)
                });
            });
        } else {
            for (let string = 0; string < this.strings; string++) {
                for (let position = 0; position <= this.frets; position++) {
                    candidatePositions.push({ string, position });
                }
            }
        }

        const considerRoot = (string, position) => {
            const noteName = this.getNoteAtPosition(string, position);
            if (this.noteNameToSemitone(noteName) !== rootSemitone) return;
            const midi = this.getPositionMidi(string, position);
            if (midi === null) return;
            if (lowestRootMidi === null || midi < lowestRootMidi) {
                lowestRootMidi = midi;
            }
        };

        candidatePositions.forEach(({ string, position }) => {
            if (!this.isFretVisible(position)) return;
            considerRoot(string, position);
        });

        if (lowestRootMidi === null) {
            for (let string = 0; string < this.strings; string++) {
                for (let position = 0; position <= this.frets; position++) {
                    considerRoot(string, position);
                }
            }
        }

        return lowestRootMidi;
    }

    normalizeTuningNote(note) {
        if (typeof note !== 'string') return note;
        return note.replace(/[0-9]/g, '');
    }

    setupChordControls() {
        // Get all chord buttons, including those in the dropdown
        const chordButtons = document.querySelectorAll('.chord-btn:not(.dropdown-btn)');
        const stringToggleButtons = document.querySelectorAll('.string-toggle-btn:not(.all-strings-btn)');
        const allStringsButton = document.querySelector('.string-toggle-btn.all-strings-btn');

        // Add event listener for the "All" button
        if (allStringsButton) {
            allStringsButton.addEventListener('click', () => {
                // Count active strings
                const activeCount = document.querySelectorAll('.string-toggle-btn:not(.all-strings-btn).active').length;
                const totalStrings = document.querySelectorAll('.string-toggle-btn:not(.all-strings-btn):not([style*="display: none"])').length;
                
                // If all visible strings are active, deactivate all
                // If some or none are active, activate all visible strings
                const shouldActivate = activeCount !== totalStrings;
                
                stringToggleButtons.forEach(btn => {
                    // Only toggle visible strings
                    if (btn.style.display !== 'none') {
                        const stringIndex = parseInt(btn.dataset.string) - 1;
                        if (shouldActivate) {
                btn.classList.add('active');
                            this.activeStrings.add(stringIndex);
                        } else {
                            btn.classList.remove('active');
                            this.activeStrings.delete(stringIndex);
                        }
                    }
                });

                // Update the "All" button state
                allStringsButton.classList.toggle('active', shouldActivate);
                
                // Update the display
                this.updateChordDisplay();
                this.refreshSequencePreview();
            });
        }

        // Define the chord patterns including the new extended chords
        this.chords = {
            'major': [0, 4, 7],
            'minor': [0, 3, 7],
            'diminished': [0, 3, 6],
            'augmented': [0, 4, 8],
            'maj7': [0, 4, 7, 11],
            'min7': [0, 3, 7, 10],
            '7': [0, 4, 7, 10],
            'm7b5': [0, 3, 6, 10],
            'dim7': [0, 3, 6, 9],
            // Extended and altered chords
            '9': [0, 4, 7, 10, 14],
            'maj9': [0, 4, 7, 11, 14],
            'min9': [0, 3, 7, 10, 14],
            '7sharp5': [0, 4, 8, 10],
            '7flat5': [0, 4, 6, 10],
            '7sharp9': [0, 4, 7, 10, 15],
            '7flat9': [0, 4, 7, 10, 13],
            'aug7': [0, 4, 8, 11],
            'sus2': [0, 2, 7],
            'sus4': [0, 5, 7],
            '7sus4': [0, 5, 7, 10],
            'N/D': []
        };

        // Setup click handlers for all chord buttons
        const setupChordButtonHandler = (button) => {
            button.addEventListener('click', () => {
                chordButtons.forEach(btn => btn.classList.remove('active'));
                document.querySelectorAll('.special-chords-dropdown .chord-btn').forEach(btn => btn.classList.remove('active'));
                button.classList.add('active');
                this.currentChord = button.dataset.chord;

                // Check if the selected chord is a seventh or extended chord
                const isExtendedChord = ['maj7', 'min7', '7', 'm7b5', 'dim7', '9', 'maj9', 'min9', '7sharp5', '7flat5', '7sharp9', '7flat9', 'aug7', '7sus4'].includes(this.currentChord);

                // (Removed) Do not update string selection here, so user selection persists

                this.updateChordDisplay();
                this.updateViewTitle();
                this.refreshSequencePreview();
            });
        };

        // Apply handlers to regular chord buttons
        chordButtons.forEach(setupChordButtonHandler);

        // Apply handlers to dropdown chord buttons
        document.querySelectorAll('.special-chords-dropdown .chord-btn:not(.dropdown-btn)').forEach(setupChordButtonHandler);

        // Add event listeners for string toggle buttons
        stringToggleButtons.forEach(button => {
            button.addEventListener('click', () => {
                const stringIndex = parseInt(button.dataset.string) - 1; // Convert to 0-based index
                if (button.classList.contains('active')) {
                    button.classList.remove('active');
                    this.activeStrings.delete(stringIndex);
                } else {
                    button.classList.add('active');
                    this.activeStrings.add(stringIndex);
                }
                this.updateChordDisplay();
                this.refreshSequencePreview();
            });
        });

        // Initialize with 4 highest strings selected
        this.activeStrings = new Set([0, 1, 2, 3]);
        stringToggleButtons.forEach(btn => {
            const stringNum = parseInt(btn.dataset.string);
            if (stringNum <= 4) {
                btn.classList.add('active');
            }
        });

        // Initialize with major chord
        const majorChordBtn = document.querySelector('.chord-btn[data-chord="major"]');
        if (majorChordBtn) {
            majorChordBtn.click();
        }

        // Setup More dropdown behavior
        const moreDropdownBtn = document.querySelector('.special-chords-dropdown .dropdown-btn');
        const dropdownContent = document.querySelector('.special-chords-dropdown .dropdown-content');
        
        if (moreDropdownBtn && dropdownContent) {
            // Toggle dropdown on button click
            moreDropdownBtn.addEventListener('click', (e) => {
                e.stopPropagation();
                dropdownContent.classList.toggle('show');
                moreDropdownBtn.classList.toggle('active');
            });

            // Close dropdown when clicking outside
            document.addEventListener('click', (e) => {
                if (!e.target.closest('.special-chords-dropdown')) {
                    dropdownContent.classList.remove('show');
                    moreDropdownBtn.classList.remove('active');
                }
            });

            // Prevent dropdown from closing when clicking inside it
            dropdownContent.addEventListener('click', (e) => {
                e.stopPropagation();
            });
        }
    }

    updateChordDisplay() {
        this.clearPositions();
        if (!this.currentChord) return;

        // Convert activeStrings Set to sorted array
        const activeStringsArray = Array.from(this.activeStrings).sort();
        if (activeStringsArray.length === 0) return;
        
        // Get root note index
        const rootNoteIndex = this.notes.indexOf(this.rootNote);
        if (rootNoteIndex === -1) return;

        // Get the chord pattern
        const pattern = this.chords[this.currentChord];
        if (!pattern) return;

        const chordNoteIndices = pattern.map(interval => (rootNoteIndex + this.normalizeInterval(interval)) % 12);

        // Show all chord notes on each active string
        activeStringsArray.forEach(stringIndex => {
            for (let position = this.fretStart; position <= this.fretEnd; position++) {
                const noteAtPosition = this.getNoteAtPosition(stringIndex, position);
                const noteIndexAtPosition = this.notes.indexOf(noteAtPosition);
                
                // Check if this note is part of the chord
                const chordNoteIndex = chordNoteIndices.indexOf(noteIndexAtPosition);
                if (chordNoteIndex !== -1) {
                    const noteCircle = this.fretboard.querySelector(`[data-string="${stringIndex}"][data-position="${position}"] .note-circle`);
                    if (noteCircle) {
                    noteCircle.classList.add('scale-note');
                    
                        const interval = pattern[chordNoteIndex];
                        const simpleInterval = this.normalizeInterval(interval);
                        if (simpleInterval === 0) {
                            noteCircle.classList.add('root-note');
                        } else if (interval >= 12 || simpleInterval === 1 || simpleInterval === 2) {
                            noteCircle.classList.add('ninth-note');
                        } else if (simpleInterval === 3 || simpleInterval === 4) {
                            noteCircle.classList.add('third-note');
                        } else if (simpleInterval === 6 || simpleInterval === 7 || simpleInterval === 8) {
                            noteCircle.classList.add('fifth-note');
                        } else if (simpleInterval === 9 || simpleInterval === 10 || simpleInterval === 11) {
                            noteCircle.classList.add('seventh-note');
                        }
                        
                        this.scalePositions.add(`${stringIndex},${position}`);
                    }
                }
            }
        });

        this.updateFretboardDisplayText();
        this.updateStringMuteState();
        this.updateViewTitle();
        this.refreshSequencePreview();
    }

    setupExportButton() {
        const exportBtn = document.getElementById('exportBtn');
        if (exportBtn) {
            exportBtn.addEventListener('click', () => this.exportAsPNG());
        }
    }

    async exportAsPNG() {
        try {
            // Show loading state
            const exportBtn = document.getElementById('exportBtn');
            exportBtn.disabled = true;

            // Get the title if it exists
            const title = document.getElementById('viewTitle').value || 'fretboard';

            // Create a temporary container for the export
            const exportContainer = document.createElement('div');
            exportContainer.style.position = 'absolute';
            exportContainer.style.left = '-9999px';
            exportContainer.style.width = '1200px';
            exportContainer.style.backgroundColor = '#ffffff';
            document.body.appendChild(exportContainer);

            // Add title if it exists
            if (title) {
                const titleElement = document.createElement('div');
                titleElement.style.textAlign = 'center';
                titleElement.style.fontSize = '16px';
                titleElement.style.marginBottom = '10px';
                titleElement.style.color = '#333';
                titleElement.textContent = title;
                exportContainer.appendChild(titleElement);
            }

            // Clone the fretboard
            const fretboardClone = this.fretboard.cloneNode(true);
            
            // Set background color for all elements
            fretboardClone.style.backgroundColor = '#ffffff';
            fretboardClone.style.backgroundImage = 'none';
            fretboardClone.querySelectorAll('*').forEach(el => {
                if (['#1a1a1a', '#2a2a2a', '#141414', '#1f1f1f', '#2a221c'].includes(el.style.backgroundColor)) {
                    el.style.backgroundColor = '#ffffff';
                }
            });

            // Update all elements for white background
            fretboardClone.querySelectorAll('.position, .string-header, .string-tuning-controls').forEach(el => {
                el.style.backgroundColor = '#ffffff';
            });
            
            fretboardClone.querySelectorAll('.string-label, .fret-number, .fret-marker').forEach(el => {
                el.style.color = '#333';
                el.style.backgroundColor = '#ffffff';
            });
            
            fretboardClone.querySelectorAll('.string-line').forEach(el => {
                el.style.backgroundColor = '#333';
                el.style.opacity = '1';
            });
            
            fretboardClone.querySelectorAll('.fret-line').forEach(el => {
                el.style.backgroundColor = '#333';
            });
            
            fretboardClone.querySelectorAll('.nut').forEach(el => {
                el.style.backgroundColor = '#666';
            });
            
            fretboardClone.querySelectorAll('.nut::after').forEach(el => {
                el.style.backgroundColor = '#999';
            });

            // Update fret numbers and markers background
            const fretNumbers = fretboardClone.querySelector('.fret-numbers');
            const fretMarkers = fretboardClone.querySelector('.fret-markers');
            if (fretNumbers) fretNumbers.style.backgroundColor = '#ffffff';
            if (fretMarkers) fretMarkers.style.backgroundColor = '#ffffff';

            // Define brighter shades for root notes
            const getBrighterShade = (color) => {
                const colorMap = {
                    '#006400': '#00CC00',  // Less bright green
                    '#FF0000': '#FF4D4D',  // Less bright red
                    '#ff6b1a': '#FF884D',  // Less bright orange
                    '#FF69B4': '#FF99CC',  // Less bright pink
                    '#9400D3': '#B366FF',  // Less bright violet
                    '#008080': '#00B3B3'   // Less bright teal
                };
                return colorMap[color] || color;
            };

            // Update note circle styles for white background
            fretboardClone.querySelectorAll('.note-circle').forEach(el => {
                if (el.classList.contains('selected')) {
                    const isRoot = el.classList.contains('root-note');
                    // Use string and position as the key, just like in your app logic
                    const string = el.getAttribute('data-string');
                    const pos = el.getAttribute('data-position');
                    const key = `${string},${pos}`;
                    const color = this.noteColors.get(key);
                    if (color) {
                        el.style.backgroundColor = color;
                    }
                } else if (el.classList.contains('root-note')) {
                    el.style.backgroundColor = 'rgba(77, 124, 255, 0.88)';
                    el.style.boxShadow = '0 0 0 2px #ffd54f';
                } else if (el.classList.contains('scale-note')) {
                    el.style.backgroundColor = 'rgba(77, 124, 255, 0.88)';
                    if (el.classList.contains('chord-tone')) {
                        el.style.boxShadow = '0 0 0 2px #ff6b1a';
                    }
                } else if (el.classList.contains('overlay-only')) {
                    el.style.backgroundColor = '#ffffff';
                    el.style.color = '#333';
                    el.style.boxShadow = '0 0 0 2px #ff6b1a';
                } else if (el.classList.contains('caged-only')) {
                    el.style.backgroundColor = '#ffffff';
                    el.style.color = '#333';
                    el.style.boxShadow = '0 0 0 2px #f4efe6';
                }
                if (el.classList.contains('caged-tone') && !el.classList.contains('caged-only')) {
                    el.style.boxShadow = '0 0 0 2px #f4efe6';
                }
                if (el.classList.contains('caged-out')) {
                    el.style.opacity = '0.34';
                }
            });

            // Update string tuning buttons
            fretboardClone.querySelectorAll('.string-tune-btn').forEach(el => {
                el.style.backgroundColor = '#ffffff';
                el.style.color = '#333';
                el.style.border = '1px solid #333';
            });

            exportContainer.appendChild(fretboardClone);

            // Calculate height based on number of strings
            const stringCount = this.strings;
            const baseHeight = 300;
            const heightPerString = 40;
            const totalHeight = baseHeight + (stringCount - 6) * heightPerString;

            // Capture the image
            const canvas = await html2canvas(exportContainer, {
                backgroundColor: '#ffffff',
                scale: 2,
                logging: false,
                useCORS: true,
                width: 1200,
                height: title ? totalHeight + 50 : totalHeight
            });

            // Create download link
            const link = document.createElement('a');
            link.download = `${title}.png`;
            link.href = canvas.toDataURL('image/png');
            link.click();

            // Clean up
            document.body.removeChild(exportContainer);

            // Reset button state
            exportBtn.disabled = false;
        } catch (error) {
            console.error('Error exporting PNG:', error);
            alert('Error exporting PNG. Please try again.');
            const exportBtn = document.getElementById('exportBtn');
            exportBtn.disabled = false;
        }
    }

    getNoteName(noteIndex) {
        return this.notes[noteIndex];
    }

    updateFretboardDisplay() {
        // Update all note circles with the new notation
        const noteCircles = this.fretboard.querySelectorAll('.note-circle');
        noteCircles.forEach(circle => {
            const position = circle.closest('.position');
            if (position) {
                const string = parseInt(position.dataset.string);
                const pos = parseInt(position.dataset.position);
                const note = this.getNoteAtPosition(string, pos);
                
                if (this.showDegrees && this.scalePositions.has(`${string},${pos}`)) {
                    // Get the degree for notes in the scale
                    const noteIndex = this.notes.indexOf(note);
                    const rootIndex = this.notes.indexOf(this.rootNote);
                    const interval = (noteIndex - rootIndex + 12) % 12;
                    const pattern = this.getCurrentDisplayPattern();
                    const degreeIndex = this.getPatternDegreeIndex(pattern, interval);
                    if (degreeIndex !== -1) {
                        const currentType = this.currentMode === 'chord' ? this.currentChord + '-chord' : this.currentScale;
                        const degreeName = this.scaleDegrees[currentType]?.[degreeIndex];
                        circle.textContent = degreeName || note;
                    } else {
                        circle.textContent = note;
                    }
                } else if (this.showDegrees && this.overlayPositions.has(`${string},${pos}`)) {
                    circle.textContent = this.getOverlayChordDegree(note) || note;
                } else {
                    circle.textContent = note;
                }
            }
        });

        // Update string labels
        const stringLabels = this.fretboard.querySelectorAll('.string-label');
        stringLabels.forEach((label, index) => {
            label.textContent = `${this.getStringNumber(index)} (${this.openStrings[index]})`;
        });

        // Update scale display if there's an active scale
        if (this.scalePositions.size > 0) {
            this.updateScaleDisplay();
        }

        // Update handedness class
        this.fretboard.classList.toggle('left-handed', this.isLeftHanded);
    }

    updateFretboardDisplayText() {
        // Only update the text content of visible note circles without changing their positions
        const noteCircles = this.fretboard.querySelectorAll('.note-circle');
        noteCircles.forEach(circle => {
            const position = circle.closest('.position');
            if (position) {
                const string = parseInt(position.dataset.string);
                const pos = parseInt(position.dataset.position);
                const note = this.getNoteAtPosition(string, pos);
                
                if (this.showDegrees && this.scalePositions.has(`${string},${pos}`)) {
                    // Get the degree for notes in the scale
                    const noteIndex = this.notes.indexOf(note);
                    const rootIndex = this.notes.indexOf(this.rootNote);
                    const interval = (noteIndex - rootIndex + 12) % 12;
                    const pattern = this.getCurrentDisplayPattern();
                    const degreeIndex = this.getPatternDegreeIndex(pattern, interval);
                    if (degreeIndex !== -1) {
                        const currentType = this.currentMode === 'chord' ? this.currentChord + '-chord' : this.currentScale;
                        const degreeName = this.scaleDegrees[currentType]?.[degreeIndex];
                        circle.textContent = degreeName || note;
                    } else {
                        circle.textContent = note;
                    }
                } else if (this.showDegrees && this.overlayPositions.has(`${string},${pos}`)) {
                    circle.textContent = this.getOverlayChordDegree(note) || note;
                } else {
                    circle.textContent = note;
                }
            }
        });
    }

    adjustTuning(halfSteps) {
        this.tuningOffset += halfSteps;
        this.openStrings = this.standardTuning.map(note => {
            const noteIndex = this.notesSharp.indexOf(note);
            const newIndex = (noteIndex + this.tuningOffset + 12) % 12;
            return this.notes[newIndex];
        });
        
        // Update the tuning display
        const tuningDisplay = document.getElementById('tuningDisplay');
        if (tuningDisplay) {
            if (this.tuningOffset === 0) {
                tuningDisplay.textContent = 'Global Tuning';
            } else {
                const direction = this.tuningOffset > 0 ? 'up' : 'down';
                tuningDisplay.textContent = `${Math.abs(this.tuningOffset)} half step${Math.abs(this.tuningOffset) > 1 ? 's' : ''} ${direction}`;
            }
        }
        
        // Update the fretboard display
        this.updateFretboardDisplay();
        this.restoreRememberedCagedShape();
        this.persistPlaybackParameter('alternateTuning');
    }

    setInstrument(instrument) {
        this.currentInstrument = instrument;
        const instrumentConfig = this.instrumentTunings[instrument];
        
        // Update button text
        const instrumentBtn = document.getElementById('instrumentBtn');
        if (instrumentBtn) {
            instrumentBtn.textContent = instrumentConfig.name;
        }
        
        // Update instrument attribute on container
        this.container.setAttribute('data-instrument', instrument);
        
        // Update number of strings and tuning
        this.strings = instrumentConfig.strings;
        this.standardTuning = instrumentConfig.tuning.map(note => this.normalizeTuningNote(note));
        this.openStrings = [...this.standardTuning];
        
        // Reset tuning offset
        this.tuningOffset = 0;
        
        // Update tuning display
        const tuningDisplay = document.getElementById('tuningDisplay');
        if (tuningDisplay) {
            tuningDisplay.textContent = 'Global Tuning';
        }
        
        // Clear any existing fretboard
        if (this.fretboard) {
            this.fretboard.remove();
        }
        
        // Rebuild the fretboard with the new number of strings
        this.setupFretboard();
        
        // Update the display with new string count
        this.updateFretboardDisplay();
        
        // Keep the current key, scale, and chord after an instrument change
        this.selectedPositions.clear();
        this.noteColors.clear();
        
        // Show/hide string toggle buttons based on instrument
        const stringToggleButtons = document.querySelectorAll('.string-toggle-btn');
        stringToggleButtons.forEach(btn => {
            const stringNum = parseInt(btn.dataset.string);
            const shouldShow = this.shouldShowStringButton(stringNum, instrument);
            btn.style.display = shouldShow ? 'block' : 'none';
            
            // Reset active state
            btn.classList.remove('active');
        });

        // Set default active strings (up to 4 highest strings)
        this.activeStrings.clear();
        const defaultActiveCount = Math.min(4, this.strings);
        for (let i = 1; i <= defaultActiveCount; i++) {
            const btn = document.querySelector(`.string-toggle-btn[data-string="${i}"]`);
            if (btn) {
                btn.classList.add('active');
                this.activeStrings.add(i - 1);
            }
        }
        
        // Reattach event listeners
        this.setupEventListeners();

        // Close the instrument options dropdown
        const instrumentOptions = document.getElementById('instrumentOptions');
        if (instrumentOptions) {
            instrumentOptions.classList.remove('show');
            instrumentOptions.querySelectorAll('.instrument-submenu.open').forEach((submenu) => submenu.classList.remove('open'));
        }

        this.redrawCurrentView();
        this.restoreRememberedCagedShape();
    }

    shouldShowStringButton(stringNum, instrument) {
        const config = this.instrumentTunings[instrument];
        if (!config) return stringNum <= 6;
        return stringNum <= config.strings;
    }

    adjustStringTuning(string, halfSteps) {
        const openStringNote = this.openStrings[string];
        const openStringIndex = this.notes.indexOf(openStringNote);
        const newIndex = (openStringIndex + halfSteps + 12) % 12;
        this.openStrings[string] = this.notes[newIndex];
        this.updateFretboardDisplay();
        this.restoreRememberedCagedShape();
        this.persistPlaybackParameter('alternateTuning');
    }

    updateNotationBasedOnKey() {
        const keySignature = this.getKeySignature(this.rootNote);
        if (!keySignature) return;

        const rootIndex = this.noteNameToSemitone(this.rootNote);
        if (rootIndex === -1) return;

        const pattern = this.getCurrentDisplayPattern();
        if (!Array.isArray(pattern)) return;

        let sharpCount = 0;
        let flatCount = 0;
        pattern.forEach(interval => {
            const noteIndex = (rootIndex + this.normalizeInterval(interval)) % 12;
            if (this.notesSharp[noteIndex].includes('#')) sharpCount++;
            if (this.notesFlat[noteIndex].includes('b')) flatCount++;
        });

        if (keySignature.flats > 0) {
            this.useSharps = false;
        } else if (keySignature.sharps > 0) {
            this.useSharps = true;
        } else {
            this.useSharps = sharpCount >= flatCount;
        }

        this.notes = this.useSharps ? this.notesSharp : this.notesFlat;
        this.rootNote = this.notes[rootIndex];
        
        // Update the notation toggle button
        const notationToggle = document.getElementById('notationToggle');
        if (notationToggle) {
            notationToggle.classList.toggle('active', !this.useSharps);
        }
        
        this.updateKeyButtons();
        this.updateFretboardDisplay();
        this.updateViewTitle();
    }

    setRootNote(note) {
        this.rootNote = note;
        this.updateNotationBasedOnKey();
        this.updateDisplay();
        this.updateViewTitle(); // Add this line to update title when key changes
    }

    setScale(scale) {
        this.currentScale = scale;
        if (scale === 'custom') {
            // Show dialog to input custom scale intervals
            const intervals = prompt('Enter scale intervals separated by spaces (0-11):', '0 2 4 5 7 9 11');
            if (intervals) {
                // Parse the input and update the custom scale
                this.scales.custom = intervals.split(' ')
                    .map(n => parseInt(n))
                    .filter(n => !isNaN(n) && n >= 0 && n <= 11)
                    .sort((a, b) => a - b);
            }
        }
        this.updateScaleDisplay();
        this.updateViewTitle();
    }

    updateViewTitle() {
        const viewTitleInput = document.getElementById('viewTitle');
        if (!viewTitleInput) return;

        let title = this.rootNote || 'C';
        
        // Add the current mode and selection
        if (this.currentMode === 'scale') {
            const selectedScaleBtn = document.querySelector(
                `.scale-selector .scale-btn[data-scale="${this.currentScale}"]:not(.dropdown-toggle):not(.dropdown-btn)`
            );
            if (selectedScaleBtn) {
                const scaleLabel = selectedScaleBtn.textContent.trim().replace(/\s*\((?:Ionian\s*-\s*)?default\)\s*$/i, '');
                title += ' ' + scaleLabel;
            } else {
                title += ' Scale';
            }
        } else if (this.currentMode === 'arpeggio') {
            const activeArpeggio = document.querySelector('.arpeggio-btn.active');
            if (activeArpeggio) {
                title += ' ' + activeArpeggio.textContent;
            } else {
                title += ' Arpeggio';
            }
        } else if (this.currentMode === 'chord') {
            const activeChord = document.querySelector('.chord-btn.active');
            if (activeChord) {
                title += ' ' + activeChord.textContent;
            } else {
                title += ' Chord';
            }
        }

        if (this.currentMode === 'scale' && this.overlayChord) {
            const overlayRootIndex = this.noteNameToSemitone(this.getOverlayChordRoot());
            const overlayRoot = overlayRootIndex === -1 ? this.getOverlayChordRoot() : this.notes[overlayRootIndex];
            const overlayButton = document.querySelector(`.overlay-chord-btn[data-overlay="${this.overlayChord}"]`);
            const overlayLabel = overlayButton ? overlayButton.textContent.trim() : this.overlayChord;
            title += ` + ${overlayRoot} ${overlayLabel}`;
        }

        if (this.currentMode === 'scale' && this.cagedShape) {
            const quality = this.getCagedQuality() === 'minor' ? 'minor ' : '';
            title += this.cagedShape === 'all' ? ` · all ${quality}shapes` : ` · ${quality}${this.cagedShape} shape`;
        }

        viewTitleInput.value = title;
        this.updateCollapsedGroupLabels();
    }

    getControlGroupId(labelText) {
        return String(labelText || '')
            .trim()
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-|-$/g, '');
    }

    getCollapsedGroups() {
        if (!this.settings?.playbackMemory?.collapsedGroups) return [];
        const groups = Array.isArray(this.settings?.collapsedGroups) ? this.settings.collapsedGroups : [];
        let next = groups;
        if ((next.includes('pattern') || next.includes('play')) && !next.includes('pattern-generator')) {
            next = [...next, 'pattern-generator'];
        }
        if (next.includes('changes') && !next.includes('chord-changes')) {
            next = [...next, 'chord-changes'];
        }
        if (next.includes('drums') && !next.includes('beat')) {
            next = [...next, 'beat'];
        }
        return next;
    }

    saveCollapsedGroups() {
        if (!this.settings?.playbackMemory?.collapsedGroups) return;
        const collapsedGroups = [...document.querySelectorAll('.practice-cluster.collapsed')]
            .map((cluster) => cluster.dataset.controlGroup)
            .filter(Boolean);
        this.settings.collapsedGroups = collapsedGroups;
        this.saveSettings();
    }

    setupCollapsibleGroups() {
        const collapsed = new Set(this.getCollapsedGroups());
        document.querySelectorAll('.practice-cluster').forEach((cluster) => {
            const label = cluster.querySelector(':scope > .practice-label');
            if (!label || cluster.dataset.collapseReady === 'true') return;

            const groupName = label.textContent.trim();
            const groupId = this.getControlGroupId(groupName);
            cluster.dataset.controlGroup = groupId;
            cluster.dataset.collapseReady = 'true';

            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'practice-label';
            button.dataset.groupLabel = groupName;
            button.innerHTML = `<span class="practice-label-name">${groupName}</span><span class="practice-label-value"></span>`;
            button.title = `Hide or show ${groupName}`;
            label.replaceWith(button);

            const isCollapsed = collapsed.has(groupId);
            cluster.classList.toggle('collapsed', isCollapsed);
            button.setAttribute('aria-expanded', isCollapsed ? 'false' : 'true');
            button.addEventListener('click', (event) => {
                event.preventDefault();
                this.toggleControlGroup(cluster);
            });
        });

        if (!this.collapseRefreshBound) {
            const refresh = () => this.updateCollapsedGroupLabels();
            document.addEventListener('click', refresh);
            document.addEventListener('change', refresh);
            document.addEventListener('input', refresh);
            this.collapseRefreshBound = true;
        }

        this.updateCollapsedGroupLabels();
    }

    toggleControlGroup(cluster) {
        const collapsed = !cluster.classList.contains('collapsed');
        cluster.classList.toggle('collapsed', collapsed);
        this.closeKeyMenus();
        const button = cluster.querySelector(':scope > .practice-label');
        if (button) button.setAttribute('aria-expanded', collapsed ? 'false' : 'true');
        this.saveCollapsedGroups();
        this.updateCollapsedGroupLabels();
    }

    updateCollapsedGroupLabels() {
        document.querySelectorAll('.practice-cluster[data-control-group]').forEach((cluster) => {
            const value = cluster.querySelector('.practice-label-value');
            if (!value) return;
            const summary = this.getControlGroupSummary(cluster.dataset.controlGroup);
            value.textContent = cluster.classList.contains('collapsed') && summary
                ? `\u00b7 ${summary}`
                : '';
        });
    }

    getControlGroupSummary(groupId) {
        const textOf = (selector) => document.querySelector(selector)?.textContent.trim() || '';

        if (groupId === 'tempo') {
            const tempo = textOf('#metronomeTempoValue') || String(this.metronome?.tempo || 120);
            return this.metronome?.isPlaying ? `${tempo} · on` : tempo;
        }

        if (groupId === 'play' || groupId === 'pattern' || groupId === 'pattern-generator') {
            const parts = [];
            if (this.scalePlayer?.isPlaying) parts.push('Playing');
            if (this.scalePlayer?.countInEnabled) parts.push('Count-in');
            if (this.scalePlayer?.loopEnabled) parts.push('Loop');
            parts.push(
                textOf('#notesPerBeat'),
                textOf('#octaveRange'),
                textOf('#directionBtn'),
                textOf('#patternBtn'),
                textOf('#intervalBtn'),
                textOf('#permDisplay')
            );
            return parts.filter(Boolean).join(' · ') || 'Ready';
        }

        if (groupId === 'scale') {
            const selectedScaleBtn = document.querySelector(
                `.scale-selector .scale-btn[data-scale="${this.currentScale}"]:not(.dropdown-toggle):not(.dropdown-btn)`
            );
            return selectedScaleBtn
                ? selectedScaleBtn.textContent.trim().replace(/\s*\((?:Ionian\s*-\s*)?default\)\s*$/i, '')
                : 'Scale';
        }

        if (groupId === 'chord-tones') {
            if (!this.overlayChord) return 'Off';
            const overlayRootIndex = this.noteNameToSemitone(this.getOverlayChordRoot());
            const overlayRoot = overlayRootIndex === -1 ? this.getOverlayChordRoot() : this.notes[overlayRootIndex];
            const overlayButton = document.querySelector(`.overlay-chord-btn[data-overlay="${this.overlayChord}"]`);
            const overlayLabel = overlayButton ? overlayButton.textContent.trim() : this.overlayChord;
            return `${overlayRoot} ${overlayLabel}`;
        }

        if (groupId === 'caged') {
            if (!this.isCagedTuning()) return 'Unavailable';
            if (!this.cagedShape) return 'Off';
            const quality = this.getCagedQuality() === 'minor' ? 'minor ' : '';
            return this.cagedShape === 'all' ? `All ${quality}shapes` : `${quality}${this.cagedShape}`;
        }

        if (groupId === 'intervals') {
            const active = [...document.querySelectorAll('.interval-btn.active')].map((button) => button.textContent.trim());
            return active.join(' ') || 'None';
        }

        if (groupId === 'chord') {
            return textOf('.chord-selector .chord-btn.active') || 'Major';
        }

        if (groupId === 'strings') {
            const active = [...document.querySelectorAll('.string-toggle-btn:not(.all-strings-btn).active')]
                .filter((button) => button.style.display !== 'none')
                .map((button) => button.dataset.string);
            const visible = [...document.querySelectorAll('.string-toggle-btn:not(.all-strings-btn)')]
                .filter((button) => button.style.display !== 'none');
            if (active.length && active.length === visible.length) return 'All';
            return active.join(' ') || 'None';
        }

        if (groupId === 'instrument') {
            return textOf('#instrumentBtn') || 'Guitar';
        }

        if (groupId === 'tuning') {
            if (!this.tuningOffset) return 'Standard';
            return `${this.tuningOffset > 0 ? '+' : ''}${this.tuningOffset}`;
        }

        if (groupId === 'notation') {
            return typeof this.getCircleMapViewLabel === 'function'
                ? this.getCircleMapViewLabel()
                : `${this.useSharps ? '♯' : '♭'} · ${this.showDegrees ? 'Degrees' : 'Notes'}`;
        }

        if (groupId === 'mark-notes') {
            const activeColor = document.querySelector('.color-btn.active');
            const label = activeColor?.getAttribute('aria-label') || '';
            return label.replace(/^Mark notes\s+/i, '') || 'Green';
        }

        if (groupId === 'key') {
            const noteIndex = this.noteNameToSemitone(this.rootNote);
            return noteIndex === -1 ? (this.rootNote || 'C') : this.notes[noteIndex];
        }

        return '';
    }

    setupMetronomeControls() {
        // Get metronome control elements
        const decreaseTempo = document.getElementById('decreaseTempo');
        const increaseTempo = document.getElementById('increaseTempo');
        const toggleBtn = document.getElementById('toggleMetronome');
        const tempoValue = document.getElementById('metronomeTempoValue');

        // Variables to track double clicks
        let lastClickTime = { decrease: 0, increase: 0 };
        let clickTimeout = { decrease: null, increase: null };
        const doubleClickThreshold = 300; // milliseconds

        // Add event listeners for tempo controls
        if (decreaseTempo) {
            decreaseTempo.addEventListener('click', (e) => {
                const currentTime = new Date().getTime();
                const timeDiff = currentTime - lastClickTime.decrease;
                
                if (timeDiff < doubleClickThreshold) {
                    // Double click: decrease by 1
                    clearTimeout(clickTimeout.decrease);
                    this.adjustTempo(-1);
                    lastClickTime.decrease = 0; // Reset to prevent triple-click detection
                } else {
                    lastClickTime.decrease = currentTime;
                    // Wait to see if this is a double click
                    clickTimeout.decrease = setTimeout(() => {
                        // Single click: decrease by 5
                        this.adjustTempo(-5);
                    }, doubleClickThreshold);
                }
            });
        }

        if (increaseTempo) {
            increaseTempo.addEventListener('click', (e) => {
                const currentTime = new Date().getTime();
                const timeDiff = currentTime - lastClickTime.increase;
                
                if (timeDiff < doubleClickThreshold) {
                    // Double click: increase by 1
                    clearTimeout(clickTimeout.increase);
                    this.adjustTempo(1);
                    lastClickTime.increase = 0; // Reset to prevent triple-click detection
                } else {
                    lastClickTime.increase = currentTime;
                    // Wait to see if this is a double click
                    clickTimeout.increase = setTimeout(() => {
                        // Single click: increase by 5
                        this.adjustTempo(5);
                    }, doubleClickThreshold);
                }
            });
        }

        if (tempoValue) {
            const applyManualTempo = () => {
                const parsedTempo = parseInt(tempoValue.textContent, 10);
                if (Number.isNaN(parsedTempo)) {
                    tempoValue.textContent = this.metronome.tempo;
                    return;
                }

                const clampedTempo = Math.max(40, Math.min(300, parsedTempo));
                if (clampedTempo !== this.metronome.tempo) {
                    this.adjustTempo(clampedTempo - this.metronome.tempo);
                } else {
                    this.updateMetronomeDisplay();
                }
            };

            tempoValue.addEventListener('click', (e) => {
                e.stopPropagation();
            });

            tempoValue.addEventListener('keydown', (e) => {
                if (e.key === 'Enter') {
                    e.preventDefault();
                    applyManualTempo();
                    tempoValue.blur();
                }
            });

            tempoValue.addEventListener('blur', applyManualTempo);
        }

        if (toggleBtn) {
            toggleBtn.addEventListener('click', () => this.toggleMetronome());
        }

        // Initialize display
        this.updateMetronomeDisplay();

        // Handle page visibility change
        document.addEventListener('visibilitychange', () => {
            if (document.hidden && this.metronome.isPlaying) {
                this.stopMetronome();
            }
        });
    }

    adjustTempo(change) {
        const oldTempo = this.metronome.tempo;
        this.metronome.tempo = Math.max(40, Math.min(300, this.metronome.tempo + change));
        this.updateMetronomeDisplay();
        this.persistPlaybackSettingsIfEnabled();
        
        if (this.metronome.isPlaying) {
            this.stopMetronome();
            this.startMetronome();
        }
    }

    toggleMetronome() {
        if (this.metronome.isPlaying) {
            this.stopMetronome();
        } else {
            this.startMetronome();
        }
        this.updateMetronomeDisplay();
    }

    startMetronome() {
        if (!this.metronome.audioContext) {
            this.metronome.audioContext = new (window.AudioContext || window.webkitAudioContext)();
        }

        const scheduleAheadTime = 0.1;  // How far ahead to schedule audio (in seconds)
     
        
        let nextNoteTime = this.metronome.audioContext.currentTime;  // When the next note is due
        
        const scheduleNote = (time) => {
            const osc = this.metronome.audioContext.createOscillator();
            const gainNode = this.metronome.audioContext.createGain();
            
            osc.type = 'sine';
            osc.frequency.value = 880;
            
            gainNode.gain.value = 0;
            gainNode.gain.setValueAtTime(0, time);
            gainNode.gain.linearRampToValueAtTime(this.metronome.clickVolume, time + 0.001);
            gainNode.gain.linearRampToValueAtTime(0, time + 0.05);
            
            osc.connect(gainNode);
            gainNode.connect(this.metronome.audioContext.destination);
            
            osc.start(time);
            osc.stop(time + 0.05);
        };
        
        const scheduler = () => {
            while (nextNoteTime < this.metronome.audioContext.currentTime + scheduleAheadTime) {
                scheduleNote(nextNoteTime);
                nextNoteTime += 60.0 / this.metronome.tempo;  // Add beat length to last beat time
            }
        };
        
        this.metronome.interval = setInterval(scheduler, 25.0);
        this.metronome.isPlaying = true;
        
        // Track metronome session start
        this.metronome.startTime = Date.now();
        this.updateMetronomeDisplay();
    }

    stopMetronome() {
        if (this.metronome.interval) {
            clearInterval(this.metronome.interval);
            this.metronome.interval = null;
        }
        this.metronome.isPlaying = false;
        this.updateMetronomeDisplay();
        
        // Track metronome session duration
        if (this.metronome.startTime) {
            const duration = Math.round((Date.now() - this.metronome.startTime) / 1000); // Duration in seconds
            if (typeof gtag === 'function') {
                gtag('event', 'metronome_session', {
                    'duration_seconds': duration,
                    'tempo': this.metronome.tempo
                });
            }
            delete this.metronome.startTime;
        }
    }

    updateMetronomeDisplay() {
        const toggleBtn = document.getElementById('toggleMetronome');
        const tempoValue = document.getElementById('metronomeTempoValue');
        
        if (tempoValue) {
            tempoValue.textContent = this.metronome.tempo;
        }

        toggleBtn.classList.toggle('active', this.metronome.isPlaying);
    }

    updateDisplay() {
        // ... existing update code ...

        // Update note colors
        this.selectedNotes.forEach(note => {
            const color = this.noteColors.get(note);
            document.querySelectorAll(`.note-circle[data-note="${note}"]`).forEach(circle => {
                circle.style.backgroundColor = color;
            });
        });

        this.refreshSequencePreview();
    }

    showNote(noteIndex, stringIndex, noteType = '') {
        // Find all positions where this note appears on this string
        for (let position = this.fretStart; position <= this.fretEnd; position++) {
            const noteAtPosition = this.getNoteAtPosition(stringIndex, position);
            const noteIndexAtPosition = this.notes.indexOf(noteAtPosition);
            
            if (noteIndexAtPosition === noteIndex) {
                const noteCircle = this.fretboard.querySelector(`[data-string="${stringIndex}"][data-position="${position}"] .note-circle`);
                if (noteCircle) {
                    noteCircle.classList.add('scale-note');
                    if (noteType) {
                        noteCircle.classList.add(`${noteType}-note`);
                    }
                }
                this.scalePositions.add(`${stringIndex},${position}`);
            }
        }
    }

    clearPositions() {
        // Clear all note circles
        const noteCircles = this.fretboard.querySelectorAll('.note-circle');
        noteCircles.forEach(circle => {
            circle.classList.remove('scale-note', 'root-note', 'third-note', 'fifth-note', 'seventh-note', 'ninth-note', 'chord-tone', 'overlay-only', 'caged-tone', 'caged-only', 'caged-out');
        });
        this.scalePositions.clear();
        this.overlayPositions.clear();
        this.cagedTonePositions.clear();
        this.cagedWindows = [];
    }

    setupScalePlayer() {
        const countInButton = document.getElementById('countInToggle');
        const playButton = document.getElementById('playScale');
        const playSelectedButton = document.getElementById('playSelectedNotesBtn');
        const loopButton = document.getElementById('loopPlayback');
        const notesPerBeatButton = document.getElementById('notesPerBeat');
        const octaveRangeButton = document.getElementById('octaveRange'); // Add this line
        
        if (countInButton) {
            countInButton.addEventListener('click', () => this.toggleCountIn());
            this.updateCountInButtonState();
        }

        if (playButton) {
            playButton.addEventListener('click', () => this.toggleScalePlay());
        }
        if (playSelectedButton) {
            playSelectedButton.addEventListener('click', () => this.toggleSelectedNotesPlay());
        }

        if (loopButton) {
            loopButton.addEventListener('click', () => this.toggleScaleLoop());
            this.updateLoopButtonState();
        }

        document.addEventListener('keydown', (e) => {
            if (e.code !== 'Space' || e.repeat) return;
            const target = e.target;
            if (target && (target.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))) {
                return;
            }
            e.preventDefault();
            this.toggleScalePlay();
        });
        
        if (notesPerBeatButton) {
            notesPerBeatButton.addEventListener('click', () => {
                // Cycle through notes per beat options
                const currentIndex = this.notesPerBeatOptions.indexOf(this.notesPerBeat);
                const nextIndex = (currentIndex + 1) % this.notesPerBeatOptions.length;
                this.notesPerBeat = this.notesPerBeatOptions[nextIndex];
                
                // Map the numeric values to the new display text
                const displayMap = {
                    1: '1/4',
                    2: '8th',
                    3: '8/t',
                    4: '16th',
                    6: '16/t'
                };
                
                notesPerBeatButton.textContent = displayMap[this.notesPerBeat];
                this.persistPlaybackSettingsIfEnabled();
                this.refreshSequencePreview();
            });
            const displayMap = {
                1: '1/4',
                2: '8th',
                3: '8/t',
                4: '16th',
                6: '16/t'
            };
            notesPerBeatButton.textContent = displayMap[this.notesPerBeat] || '1/4';
        }
        
        // Add event listener for octave range button
        if (octaveRangeButton) {
            octaveRangeButton.addEventListener('click', () => {
                const currentIndex = this.octaveRangeOptions.indexOf(this.scaleOctaveRange);
                const nextIndex = (currentIndex + 1) % this.octaveRangeOptions.length;
                this.scaleOctaveRange = this.octaveRangeOptions[nextIndex];
                octaveRangeButton.textContent = this.scaleOctaveRange + ' Oct';
                this.refreshSequencePreview();
            });
        }
    }

    toggleScaleLoop() {
        this.scalePlayer.loopEnabled = !this.scalePlayer.loopEnabled;
        this.updateLoopButtonState();
        this.persistPlaybackSettingsIfEnabled();
    }

    updateLoopButtonState() {
        const loopButton = document.getElementById('loopPlayback');
        if (!loopButton) return;

        const isLoopEnabled = this.scalePlayer.loopEnabled;
        loopButton.setAttribute('aria-pressed', isLoopEnabled ? 'true' : 'false');
        loopButton.setAttribute('aria-label', isLoopEnabled ? 'Loop playback on' : 'Loop playback off');
        loopButton.classList.toggle('active', this.scalePlayer.loopEnabled);
    }

    toggleCountIn() {
        this.scalePlayer.countInEnabled = !this.scalePlayer.countInEnabled;
        this.updateCountInButtonState();
        this.persistPlaybackSettingsIfEnabled();
    }

    updateCountInButtonState() {
        const countInButton = document.getElementById('countInToggle');
        if (!countInButton) return;

        const isEnabled = this.scalePlayer.countInEnabled;
        countInButton.setAttribute('aria-pressed', isEnabled ? 'true' : 'false');
        countInButton.setAttribute('aria-label', isEnabled ? 'Count-in on' : 'Count-in off');
        countInButton.classList.toggle('active', isEnabled);
    }

    // Helper: Generate all scale degrees for the current scale and octave range
    getScaleDegreesSequence() {
        if (!this.rootNote) {
            return [];
        }
        
        const pattern = this.getCurrentPlaybackPattern();
        if (!pattern || !pattern.length) {
            return [];
        }

        const lowestRootMidi = this.getLowestAvailableRootMidi();
        if (lowestRootMidi === null) {
            return [];
        }

        return pattern.map(interval => this.midiToSharpNote(lowestRootMidi + interval));
    }

    // Helper: Get permutation array from string (e.g. '4321' -> [3,2,1,0])
    getPermutationArray(permStr) {
        return permStr.split('').map(x => parseInt(x, 10) - 1);
    }

    getDefaultPermutation(length) {
        return Array.from({ length }, (_, i) => (i + 1).toString()).join('');
    }

    isValidPermutation(permStr, length) {
        if (typeof permStr !== 'string' || permStr.length !== length) return false;

        const expected = new Set(Array.from({ length }, (_, i) => (i + 1).toString()));
        const received = new Set(permStr.split(''));
        if (received.size !== length) return false;

        return [...expected].every((digit) => received.has(digit));
    }

    sanitizePermutationInput(rawValue, length) {
        if (length <= 1) return '-';

        const compact = (rawValue || '').replace(/\s+/g, '');
        if (this.isValidPermutation(compact, length)) {
            return compact;
        }

        return this.getDefaultPermutation(length);
    }

    buildPermutations(length) {
        if (length <= 1) return ['-'];

        const digits = Array.from({ length }, (_, i) => (i + 1).toString());
        const result = [];

        const permute = (prefix, remaining) => {
            if (remaining.length === 0) {
                result.push(prefix);
                return;
            }

            for (let i = 0; i < remaining.length; i++) {
                permute(prefix + remaining[i], [...remaining.slice(0, i), ...remaining.slice(i + 1)]);
            }
        };

        permute('', digits);
        return result;
    }

    updatePermutationControls() {
        const patternBtn = document.getElementById('patternBtn');
        const permLeft = document.getElementById('permLeft');
        const permRight = document.getElementById('permRight');
        const permDisplay = document.getElementById('permDisplay');

        const patternLength = parseInt(patternBtn?.dataset.pattern, 10) || 1;

        if (patternLength <= 1) {
            this.permutations = ['-'];
            this.currentPermutationIndex = 0;
            if (permDisplay) permDisplay.textContent = '-';
            if (permDisplay) permDisplay.contentEditable = 'false';
            if (permLeft) permLeft.disabled = true;
            if (permRight) permRight.disabled = true;
            return;
        }

        if (patternLength <= 4) {
            this.permutations = this.buildPermutations(patternLength);

            const displayValue = permDisplay ? permDisplay.textContent.trim() : '';
            const index = this.permutations.indexOf(displayValue);
            this.currentPermutationIndex = index >= 0 ? index : 0;

            if (permDisplay) permDisplay.textContent = this.permutations[this.currentPermutationIndex];
            if (permDisplay) permDisplay.contentEditable = 'false';
            if (permLeft) permLeft.disabled = false;
            if (permRight) permRight.disabled = false;
            return;
        }

        // For 5 and 6 notes, use manual permutation entry.
        this.permutations = [];
        this.currentPermutationIndex = 0;

        const displayValue = permDisplay ? permDisplay.textContent.trim() : '';
        const sanitized = this.sanitizePermutationInput(displayValue, patternLength);

        if (permDisplay) permDisplay.textContent = sanitized;
        if (permDisplay) permDisplay.contentEditable = 'true';
        if (permLeft) permLeft.disabled = true;
        if (permRight) permRight.disabled = true;
    }

    getCurrentPermutationValue(patternLength) {
        if (patternLength <= 1) return '';

        if (patternLength <= 4 && this.permutations.length) {
            const index = Math.max(0, Math.min(this.currentPermutationIndex, this.permutations.length - 1));
            const selected = this.permutations[index];
            const permDisplay = document.getElementById('permDisplay');
            if (permDisplay && permDisplay.textContent.trim() !== selected) {
                permDisplay.textContent = selected;
            }
            return selected;
        }

        const permDisplay = document.getElementById('permDisplay');
        const displayValue = permDisplay ? permDisplay.textContent.trim() : '';
        const sanitized = this.sanitizePermutationInput(displayValue, patternLength);

        if (permDisplay && permDisplay.textContent.trim() !== sanitized) {
            permDisplay.textContent = sanitized;
        }

        return sanitized;
    }

    // Main: Generate the playback sequence based on UI controls
    generateAdvancedScalePlaybackSequence() {
        const scaleNotes = this.getScaleDegreesSequence();
        
        if (!scaleNotes.length) {
            return [];
        }
        
        // Get UI values from buttons and selects
        const directionBtn = document.getElementById('directionBtn');
        const intervalBtn = document.getElementById('intervalBtn');
        const patternBtn = document.getElementById('patternBtn');
        
        // Get direction from button data attribute
        let direction = 'up'; // Default to 'up' if button not found
        if (directionBtn) {
            direction = directionBtn.dataset.direction || 'up';
        } else {
            console.warn('Direction button not found, using default "up"');
        }
        
        // Get interval from button data attribute
        let interval = 1; // Default to 1 if button not found
        if (intervalBtn) {
            interval = parseInt(intervalBtn.dataset.interval) || 1;
        } else {
            console.warn('Interval button not found, using default 1');
        }
        
        // Get pattern length from button data attribute
        let patternLength = 1; // Default to 1 if button not found
        if (patternBtn) {
            patternLength = parseInt(patternBtn.dataset.pattern) || 1;
        } else {
            console.warn('Pattern button not found, using default 1');
        }
        
        const permutation = this.getCurrentPermutationValue(patternLength);
        
        const octaveRange = parseInt(document.getElementById('octaveRange').textContent.split(' ')[0]);
        
        // Generate base sequence based on direction and octave range
        let baseSequence = [];
        
        if (direction === 'up') {
            // For multiple octaves, repeat the scale pattern
            for (let octave = 0; octave < octaveRange; octave++) {
                const octaveNotes = scaleNotes.map(note => {
                    const [noteName, octaveNum] = note.match(/([A-G][#]?)(\d+)/).slice(1);
                    return noteName + (parseInt(octaveNum) + octave);
                });
                baseSequence.push(...octaveNotes);
            }
            // Include the next octave root so a 1-octave range spans root-to-root (e.g. C3..C4).
            if (scaleNotes.length > 0) {
                const tonic = scaleNotes[0];
                const tonicMatch = tonic.match(/([A-G][#]?)(\d+)/);
                if (tonicMatch) {
                    const tonicName = tonicMatch[1];
                    const tonicOctave = parseInt(tonicMatch[2], 10);
                    baseSequence.push(`${tonicName}${tonicOctave + octaveRange}`);
                }
            }
        } else if (direction === 'down') {
            // For multiple octaves, repeat the scale pattern in reverse
            for (let octave = octaveRange - 1; octave >= 0; octave--) {
                const octaveNotes = scaleNotes.map(note => {
                    const [noteName, octaveNum] = note.match(/([A-G][#]?)(\d+)/).slice(1);
                    return noteName + (parseInt(octaveNum) + octave);
                }).reverse();
                baseSequence.push(...octaveNotes);
            }
        } else if (direction === 'updown') {
            // First play up through all octaves
            for (let octave = 0; octave < octaveRange; octave++) {
                const octaveNotes = scaleNotes.map(note => {
                    const [noteName, octaveNum] = note.match(/([A-G][#]?)(\d+)/).slice(1);
                    return noteName + (parseInt(octaveNum) + octave);
                });
                baseSequence.push(...octaveNotes);
            }
            // Then play down through all octaves (excluding the first note to avoid repetition)
            for (let octave = octaveRange - 1; octave >= 0; octave--) {
                const octaveNotes = scaleNotes.map(note => {
                    const [noteName, octaveNum] = note.match(/([A-G][#]?)(\d+)/).slice(1);
                    return noteName + (parseInt(octaveNum) + octave);
                }).reverse();
                
                // Skip the first note of the descending sequence to avoid repetition
                if (octave === octaveRange - 1) {
                    baseSequence.push(...octaveNotes.slice(1));
                } else {
                    baseSequence.push(...octaveNotes);
                }
            }
        } else if (direction === 'downup') {
            // First play down through all octaves
            for (let octave = octaveRange - 1; octave >= 0; octave--) {
                const octaveNotes = scaleNotes.map(note => {
                    const [noteName, octaveNum] = note.match(/([A-G][#]?)(\d+)/).slice(1);
                    return noteName + (parseInt(octaveNum) + octave);
                }).reverse();
                baseSequence.push(...octaveNotes);
            }
            // Then play up through all octaves (excluding the first note to avoid repetition)
            for (let octave = 0; octave < octaveRange; octave++) {
                const octaveNotes = scaleNotes.map(note => {
                    const [noteName, octaveNum] = note.match(/([A-G][#]?)(\d+)/).slice(1);
                    return noteName + (parseInt(octaveNum) + octave);
                });
                
                // Skip the first note of the ascending sequence to avoid repetition
                if (octave === 0) {
                    baseSequence.push(...octaveNotes.slice(1));
                } else {
                    baseSequence.push(...octaveNotes);
                }
            }
        }
        
        // Apply pattern/permutation using interval as the distance between paired pattern starts.
        // For interval > 1, alternate: base start, interval-up start, then next base start, etc.
        // Example with 3rds in C major (pattern length 4): starts 0,2,1,3,2,4...
        const patternedSequence = [];
        const groupedPatternLines = [];
        const effectivePatternLength = Math.max(1, patternLength);
        const startStep = Math.max(1, interval - 1);
        const permArray = effectivePatternLength > 1 ? this.getPermutationArray(permutation) : [0];
        const scaleDegreeCount = Math.max(1, scaleNotes.length);

        const toOrdinal = (n) => {
            const mod100 = n % 100;
            if (mod100 >= 11 && mod100 <= 13) return `${n}th`;
            const mod10 = n % 10;
            if (mod10 === 1) return `${n}st`;
            if (mod10 === 2) return `${n}nd`;
            if (mod10 === 3) return `${n}rd`;
            return `${n}th`;
        };

        const getPatternNoteAt = (absoluteIndex) => {
            if (!baseSequence.length) return null;

            if (absoluteIndex >= 0 && absoluteIndex < baseSequence.length) {
                return baseSequence[absoluteIndex];
            }
            // Do not wrap/transpose beyond the generated sequence:
            // when a pattern hits the instrument boundary, stop there.
            return null;
        };

        const appendPatternAtStart = (startIndex) => {
            if (startIndex < 0) return;

            const pattern = [];
            for (let offset = 0; offset < effectivePatternLength; offset++) {
                const note = getPatternNoteAt(startIndex + offset);
                if (note) pattern.push(note);
            }
            const groupedNotes = [];

            if (permArray.length > 0) {
                permArray.forEach(pi => {
                    if (pi < pattern.length) {
                        const note = pattern[pi];
                        patternedSequence.push(note);
                        groupedNotes.push(note);
                    }
                });
            } else {
                patternedSequence.push(...pattern);
                groupedNotes.push(...pattern);
            }

            if (groupedNotes.length) {
                const degreeNumber = (startIndex % scaleDegreeCount) + 1;
                groupedPatternLines.push(`${groupedNotes.join('-')} (${permutation || '-'} - ${toOrdinal(degreeNumber)})`);
            }
        };

        if (startStep === 1) {
            for (let i = 0; i < baseSequence.length; i++) {
                appendPatternAtStart(i);
            }
        } else {
            // Stop one step earlier to avoid emitting a trailing duplicate base pattern.
            for (let i = 0; i < baseSequence.length - 1; i++) {
                appendPatternAtStart(i);
                appendPatternAtStart(i + startStep);
            }
        }

        baseSequence = patternedSequence;

        return baseSequence;
    }

    // Replace generateScaleNoteSequence with the new advanced version
    generateScaleNoteSequence() {
        return this.generateAdvancedScalePlaybackSequence();
    }

    // Helper: Convert note name (e.g., "C4") to frequency in Hz
    getNoteFrequency(note) {
        const noteNames = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
        const match = note.match(/^([A-G]#?)(\d+)$/);
        if (!match) return 440; // Default to A4 if invalid note
        
        const noteName = match[1];
        const octave = parseInt(match[2], 10);
        
        // Calculate the number of semitones from A4 (440Hz)
        const noteIndex = noteNames.indexOf(noteName);
        const semitones = (octave - 4) * 12 + (noteIndex - 9); // A4 is index 9
        
        // Calculate frequency using the formula: f = 440 * 2^(n/12)
        return 440 * Math.pow(2, semitones / 12);
    }

    getCurrentPlaybackTimbrePreset() {
        const instrument = this.currentInstrument;
        if (instrument === 'bass' || instrument === '5stringbass' || instrument === '6stringbass') {
            return this.instrumentTimbrePresets.bass;
        }
        if (instrument === 'banjo5' || instrument === 'tenor-banjo') {
            return this.instrumentTimbrePresets.banjo;
        }
        if (instrument === 'mandolin' || instrument === 'mandola' || instrument === 'mandocello' || instrument === 'irish-bouzouki') {
            return this.instrumentTimbrePresets.mandolin;
        }
        if (instrument === 'oud-arabic' || instrument === 'oud-turkish') {
            return this.instrumentTimbrePresets.guitar;
        }
        if (instrument === 'ukulele' || instrument === 'baritone-ukulele' || instrument === 'guitalele') {
            return this.instrumentTimbrePresets.ukulele;
        }
        if (instrument === 'dulcimer') {
            return this.instrumentTimbrePresets.dulcimer;
        }
        return this.instrumentTimbrePresets.guitar;
    }

    playNote(frequency, time) {
        if (!this.scalePlayer.audioContext) {
            this.scalePlayer.audioContext = new (window.AudioContext || window.webkitAudioContext)();
        }

        const preset = this.getCurrentPlaybackTimbrePreset() || this.instrumentTimbrePresets.default;
        const noteHz = this.getNoteFrequency(frequency);
        const osc = this.scalePlayer.audioContext.createOscillator();
        const filterNode = this.scalePlayer.audioContext.createBiquadFilter();
        const gainNode = this.scalePlayer.audioContext.createGain();
        
        osc.type = preset.waveform;
        osc.frequency.value = noteHz;
        filterNode.type = 'lowpass';
        filterNode.frequency.value = preset.cutoff;
        filterNode.Q.value = preset.q;
        
        // Connect oscillator -> filter -> gain -> destination
        osc.connect(filterNode);
        filterNode.connect(gainNode);
        gainNode.connect(this.scalePlayer.audioContext.destination);
        
        // ADSR-like envelope tuned per active instrument
        const attackEnd = time + preset.attack;
        const decayEnd = attackEnd + preset.decay;
        const noteEnd = time + preset.duration;
        const safeDecayEnd = Math.min(decayEnd, noteEnd - 0.01);

        gainNode.gain.setValueAtTime(0, time);
        gainNode.gain.linearRampToValueAtTime(preset.peak, attackEnd);
        gainNode.gain.linearRampToValueAtTime(preset.sustain, safeDecayEnd);
        gainNode.gain.linearRampToValueAtTime(0, noteEnd);
        
        osc.start(time);
        osc.stop(noteEnd + 0.02);
    }

    getPitchClassIndex(noteName) {
        const sharpIndex = this.notesSharp.indexOf(noteName);
        if (sharpIndex !== -1) return sharpIndex;
        return this.notesFlat.indexOf(noteName);
    }

    highlightPlayedNote(noteWithOctave, scheduledTime) {
        if (!noteWithOctave || !this.fretboard) return;
        const playedMidi = this.noteToMidi(noteWithOctave);
        if (playedMidi === null) return;

        const candidateCircles = this.fretboard.querySelectorAll('.note-circle.scale-note, .note-circle.selected');
        if (!candidateCircles.length) return;

        const circlesToHighlight = [];
        const fallbackCircles = [];
        candidateCircles.forEach((circle) => {
            const position = circle.closest('.position');
            if (!position) return;
            const string = parseInt(position.dataset.string, 10);
            const fret = parseInt(position.dataset.position, 10);
            if (this.excludeOpenStringsFromFlashing && fret === 0) return;
            const boardMidi = this.getPositionMidi(string, fret);
            if (boardMidi === null) return;

            if (boardMidi === playedMidi) {
                fallbackCircles.push(circle);
                if (this.isInCagedPosition(fret)) circlesToHighlight.push(circle);
            }
        });

        if (!circlesToHighlight.length) {
            circlesToHighlight.push(...fallbackCircles);
        }
        if (!circlesToHighlight.length) return;

        const delayMs = Math.max(0, Math.round((scheduledTime - this.scalePlayer.audioContext.currentTime) * 1000));
        const startTimer = setTimeout(() => {
            circlesToHighlight.forEach((circle) => circle.classList.add('playback-note'));
            const endTimer = setTimeout(() => {
                circlesToHighlight.forEach((circle) => circle.classList.remove('playback-note'));
                this.playbackHighlightTimeouts.delete(endTimer);
            }, this.playbackHighlightDurationMs);
            this.playbackHighlightTimeouts.add(endTimer);
            this.playbackHighlightTimeouts.delete(startTimer);
        }, delayMs);
        this.playbackHighlightTimeouts.add(startTimer);
    }

    clearPlaybackHighlights() {
        this.playbackHighlightTimeouts.forEach((timer) => clearTimeout(timer));
        this.playbackHighlightTimeouts.clear();
        if (!this.fretboard) return;
        this.fretboard.querySelectorAll('.note-circle.playback-note').forEach((circle) => {
            circle.classList.remove('playback-note');
        });
    }

    renderNoteSequence(sequence) {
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

        sequence.forEach((note, index) => {
            const token = document.createElement('span');
            token.className = 'sequence-note';
            token.dataset.index = index.toString();
            token.textContent = this.formatNoteForDisplay(note);
            track.appendChild(token);
        });

        this.shiftSequenceRibbon(0, false);
    }

    refreshSequencePreview() {
        if (!this.scalePlayer || this.scalePlayer.isPlaying) return;
        if (this.sequencePreviewRestoreTimeout) {
            clearTimeout(this.sequencePreviewRestoreTimeout);
            this.sequencePreviewRestoreTimeout = null;
        }
        this.renderNoteSequence(this.generateScaleNoteSequence());
    }

    showTemporaryNoNotesMessage(durationMs = 4000) {
        this.renderNoteSequence([]);
        if (this.sequencePreviewRestoreTimeout) {
            clearTimeout(this.sequencePreviewRestoreTimeout);
        }
        this.sequencePreviewRestoreTimeout = setTimeout(() => {
            this.sequencePreviewRestoreTimeout = null;
            if (!this.scalePlayer.isPlaying) {
                this.refreshSequencePreview();
            }
        }, durationMs);
    }

    highlightSequenceNote(noteIndex, scheduledTime) {
        const sequenceContainer = document.getElementById('noteSequenceDisplay');
        if (!sequenceContainer || !this.scalePlayer.audioContext) return;
        const token = sequenceContainer.querySelector(`.sequence-note[data-index="${noteIndex}"]`);
        if (!token) return;

        const delayMs = Math.max(0, Math.round((scheduledTime - this.scalePlayer.audioContext.currentTime) * 1000));
        const startTimer = setTimeout(() => {
            sequenceContainer.querySelectorAll('.sequence-note.current').forEach((activeToken) => {
                activeToken.classList.remove('current');
            });
            token.classList.add('current');
            this.shiftSequenceRibbon(noteIndex, true);
            this.sequenceHighlightTimeouts.delete(startTimer);
        }, delayMs);
        this.sequenceHighlightTimeouts.add(startTimer);
    }

    shiftSequenceRibbon(noteIndex, smooth = true) {
        const sequenceContainer = document.getElementById('noteSequenceDisplay');
        if (!sequenceContainer) return;
        const track = sequenceContainer.querySelector('.sequence-ribbon-track');
        const token = sequenceContainer.querySelector(`.sequence-note[data-index="${noteIndex}"]`);
        if (!track || !token) return;

        track.style.transition = smooth ? 'transform 120ms linear' : 'none';
        track.style.transform = `translateX(${-token.offsetLeft}px)`;
    }

    clearSequenceHighlights() {
        this.sequenceHighlightTimeouts.forEach((timer) => clearTimeout(timer));
        this.sequenceHighlightTimeouts.clear();
        const sequenceContainer = document.getElementById('noteSequenceDisplay');
        if (!sequenceContainer) return;
        sequenceContainer.querySelectorAll('.sequence-note.current').forEach((token) => {
            token.classList.remove('current');
        });
        this.shiftSequenceRibbon(0, false);
    }

    toggleScalePlay() {
        if (this.scalePlayer.isPlaying) {
            if (this.scalePlayer.playbackSource === 'scale') {
                this.stopScalePlay();
            } else {
                this.stopScalePlay();
                this.scalePlayer.currentNoteIndex = 0;
                this.startScalePlay();
            }
        } else {
            // Reset the note index before starting
            this.scalePlayer.currentNoteIndex = 0;
            this.startScalePlay();
        }
    }

    toggleSelectedNotesPlay() {
        if (this.scalePlayer.isPlaying) {
            if (this.scalePlayer.playbackSource === 'selected') {
                this.stopScalePlay();
            } else {
                this.stopScalePlay();
                this.scalePlayer.currentNoteIndex = 0;
                const selectedSequence = this.generateSelectedColorNoteSequence();
                this.startScalePlay(selectedSequence, 'selected');
            }
            return;
        }

        this.scalePlayer.currentNoteIndex = 0;
        const selectedSequence = this.generateSelectedColorNoteSequence();
        this.startScalePlay(selectedSequence, 'selected');
    }

    generateSelectedColorNoteSequence() {
        if (!this.fretboard) return [];

        const activeColor = (this.selectedColor || '').toLowerCase();
        const noteEntries = [];

        this.selectedPositions.forEach((positionKey) => {
            if (typeof positionKey !== 'string' || !positionKey.includes(',')) return;

            const selectionColor = (this.noteColors.get(positionKey) || '').toLowerCase();
            if (!selectionColor || selectionColor !== activeColor) return;

            const [stringRaw, fretRaw] = positionKey.split(',');
            const stringIndex = parseInt(stringRaw, 10);
            const fret = parseInt(fretRaw, 10);
            if (Number.isNaN(stringIndex) || Number.isNaN(fret) || !this.isFretVisible(fret)) return;

            const midi = this.getPositionMidi(stringIndex, fret);
            if (midi === null) return;

            noteEntries.push({ midi, note: this.midiToSharpNote(midi) });
        });

        if (!noteEntries.length) return [];

        const baseSequence = noteEntries.map((entry) => entry.note);
        const direction = document.getElementById('directionBtn')?.dataset.direction || 'up';

        if (direction === 'down') {
            return [...baseSequence].reverse();
        }
        if (direction === 'updown' && baseSequence.length > 1) {
            return [...baseSequence, ...baseSequence.slice(0, -1).reverse()];
        }
        if (direction === 'downup' && baseSequence.length > 1) {
            const descending = [...baseSequence].reverse();
            return [...descending, ...descending.slice(0, -1).reverse()];
        }

        return baseSequence;
    }

    startScalePlay(sequenceOverride = null, playbackSource = 'scale') {
        if (!this.scalePlayer.audioContext) {
            this.scalePlayer.audioContext = new (window.AudioContext || window.webkitAudioContext)();
        }

        // Reset the note sequence and index
        this.scalePlayer.currentNoteIndex = 0;
        this.clearSequenceHighlights();
        this.scalePlayer.noteSequence = Array.isArray(sequenceOverride) ? sequenceOverride : this.generateScaleNoteSequence();
        this.scalePlayer.playbackSource = playbackSource;
        this.renderNoteSequence(this.scalePlayer.noteSequence);
        
        if (this.scalePlayer.noteSequence.some(n => typeof n !== 'string' || !/^([A-G]#?\d+)$/.test(n))) {
            console.warn('Some notes in the playback sequence are invalid:', this.scalePlayer.noteSequence);
        }
        
        // Don't start if we have no notes to play
        if (this.scalePlayer.noteSequence.length === 0) {
            console.warn('No notes to play!');
            if (playbackSource === 'selected') {
                this.showTemporaryNoNotesMessage(4000);
            }
            return;
        }

        // Stop the metronome if it's running, but remember its state
        const wasMetronomePlaying = this.metronome.isPlaying;
        if (wasMetronomePlaying) {
            this.stopMetronome();
        }

        this.scalePlayer.isPlaying = true;
        this.scalePlayer.pendingStop = false;
        const playButton = document.getElementById('playScale');
        const playSelectedButton = document.getElementById('playSelectedNotesBtn');
        if (playButton) {
            playButton.textContent = playbackSource === 'scale' ? '⏹' : '▶';
        }
        if (playSelectedButton) {
            playSelectedButton.textContent = playbackSource === 'selected' ? '⏹' : '▶';
        }

        const scheduleAheadTime = 0.1;
        const lookAheadInterval = 25.0;
        let countInBeatsRemaining = this.scalePlayer.countInEnabled ? this.scalePlayer.countInBeats : 0;
        let nextCountInTime = this.scalePlayer.audioContext.currentTime;
        let nextNoteTime = nextCountInTime + (countInBeatsRemaining * (60.0 / this.metronome.tempo));
        let lastRenderedSequenceSignature = this.scalePlayer.noteSequence.join('|');

        const syncLivePlaybackSequence = () => {
            const liveSequence = this.scalePlayer.playbackSource === 'selected'
                ? this.generateSelectedColorNoteSequence()
                : this.generateScaleNoteSequence();

            if (!Array.isArray(liveSequence) || liveSequence.length === 0) {
                return false;
            }

            const previousLength = this.scalePlayer.noteSequence.length;
            this.scalePlayer.noteSequence = liveSequence;

            if (previousLength > 0 && this.scalePlayer.currentNoteIndex > 0) {
                this.scalePlayer.currentNoteIndex = this.scalePlayer.currentNoteIndex % liveSequence.length;
            }

            const sequenceSignature = liveSequence.join('|');
            if (sequenceSignature !== lastRenderedSequenceSignature) {
                this.renderNoteSequence(liveSequence);
                lastRenderedSequenceSignature = sequenceSignature;
            }

            return true;
        };
        
        const scheduleMetronomeClick = (time) => {
            const osc = this.scalePlayer.audioContext.createOscillator();
            const gainNode = this.scalePlayer.audioContext.createGain();
            
            osc.type = 'sine';
            osc.frequency.value = 880;
            
            osc.connect(gainNode);
            gainNode.connect(this.scalePlayer.audioContext.destination);
            
            gainNode.gain.setValueAtTime(0, time);
            gainNode.gain.linearRampToValueAtTime(this.metronome.clickVolume, time + 0.001);
            gainNode.gain.linearRampToValueAtTime(0, time + 0.05);
            
            osc.start(time);
            osc.stop(time + 0.05);
        };
        
        const scheduler = () => {
            if (this.scalePlayer.pendingStop) {
                return;
            }
            const currentTime = this.scalePlayer.audioContext.currentTime;
            const liveBeatDuration = 60.0 / this.metronome.tempo;
            const liveNotesPerBeat = Math.max(1, this.notesPerBeat || 1);
            const liveNoteDuration = liveBeatDuration / liveNotesPerBeat;

            if (!syncLivePlaybackSequence()) {
                this.scalePlayer.pendingStop = true;
                const activePlaybackSource = this.scalePlayer.playbackSource;
                setTimeout(() => {
                    this.stopScalePlay();
                    if (activePlaybackSource === 'selected') {
                        this.showTemporaryNoNotesMessage(4000);
                    }
                    if (wasMetronomePlaying) {
                        this.startMetronome();
                    }
                }, 0);
                return;
            }

            while (countInBeatsRemaining > 0 && nextCountInTime < currentTime + scheduleAheadTime) {
                scheduleMetronomeClick(nextCountInTime);
                countInBeatsRemaining--;
                nextCountInTime += liveBeatDuration;
            }
            
            while (nextNoteTime < currentTime + scheduleAheadTime) {
                // Get and play the current note
                const currentNote = this.scalePlayer.noteSequence[this.scalePlayer.currentNoteIndex];
                const currentNoteIndex = this.scalePlayer.currentNoteIndex;
                if (currentNote) {
                    this.playNote(currentNote, nextNoteTime);
                    this.highlightPlayedNote(currentNote, nextNoteTime);
                    this.highlightSequenceNote(currentNoteIndex, nextNoteTime);
                    // Only play metronome click on the beat
                    if (currentNoteIndex % liveNotesPerBeat === 0) {
                        scheduleMetronomeClick(nextNoteTime);
                    }
                }
                
                // Move to next note
                this.scalePlayer.currentNoteIndex++;
                
                // Stop if we've played all notes
                if (this.scalePlayer.currentNoteIndex >= this.scalePlayer.noteSequence.length) {
                    if (this.scalePlayer.loopEnabled) {
                        this.scalePlayer.currentNoteIndex = 0;
                    } else {
                    this.scalePlayer.pendingStop = true;
                    const remainingMs = Math.max(
                        0,
                        Math.round((nextNoteTime - this.scalePlayer.audioContext.currentTime) * 1000)
                    );
                    const stopDelayMs = remainingMs + this.playbackHighlightDurationMs;
                    setTimeout(() => {
                        this.stopScalePlay();
                        // Restart metronome if it was playing before
                        if (wasMetronomePlaying) {
                            this.startMetronome();
                        }
                    }, stopDelayMs);
                    return;
                    }
                }
                
                // Schedule next note based on notes per beat
                nextNoteTime += liveNoteDuration;
            }
        };
        
        this.scalePlayer.interval = setInterval(scheduler, lookAheadInterval);
    }

    stopScalePlay() {
        if (this.scalePlayer.interval) {
            clearInterval(this.scalePlayer.interval);
            this.scalePlayer.interval = null;
        }
        this.clearPlaybackHighlights();
        this.clearSequenceHighlights();
        this.scalePlayer.isPlaying = false;
        this.scalePlayer.pendingStop = false;
        this.scalePlayer.currentNoteIndex = 0;
        this.scalePlayer.noteSequence = [];
        this.scalePlayer.playbackSource = null;
        
        // Update button appearance
        const playButton = document.getElementById('playScale');
        const playSelectedButton = document.getElementById('playSelectedNotesBtn');
        if (playButton) {
            playButton.textContent = '▶';
        }
        if (playSelectedButton) {
            playSelectedButton.textContent = '▶';
        }
    }

    // Helper: Compare two note+octave strings, return true if noteA is lower than noteB
    isNoteLower(noteA, noteB) {
        // noteA and noteB are strings like "C3", "F#2", etc.
        const noteOrder = this.notesSharp; // Use sharp notation for comparison
        const parse = (note) => {
            const match = note.match(/^([A-G]#?)(\d+)$/);
            if (!match) return null;
            return {
                note: match[1],
                octave: parseInt(match[2], 10)
            };
        };
        const a = parse(noteA);
        const b = parse(noteB);
        if (!a || !b) return false;
        if (a.octave !== b.octave) {
            return a.octave < b.octave;
        }
        return noteOrder.indexOf(a.note) < noteOrder.indexOf(b.note);
    }
}

// Visual styles live in styles.css.


// Initialize the app when the DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    const container = document.getElementById('fretboard');
    const app = new FretboardVisualizer(container);
    // Set the configured default instrument.
    app.setInstrument(app.settings.defaultInstrument || '6string');
    app.applyDefaultScaleOnLoad();
    app.applyRememberedPlaybackSettings();
    app.applyRememberedOverlaySettings();
    app.refreshSequencePreview();

    // Version history popup toggle
    const titleContainer = document.querySelector('.title-container');
    const versionHistoryPopup = document.querySelector('.version-history-popup');
    
    titleContainer.addEventListener('click', (e) => {
        if (e.target.closest('.version-history-popup')) return;
        versionHistoryPopup.classList.toggle('show');
        e.stopPropagation();
    });

    versionHistoryPopup.addEventListener('click', (e) => {
        e.stopPropagation();
    });

    const versionHistoryClose = document.querySelector('.version-history-close');
    if (versionHistoryClose) {
        versionHistoryClose.addEventListener('click', (e) => {
            e.stopPropagation();
            versionHistoryPopup.classList.remove('show');
        });
    }

    // Close popup when clicking outside
    document.addEventListener('click', (e) => {
        if (!versionHistoryPopup.contains(e.target)) {
            versionHistoryPopup.classList.remove('show');
        }
    });
}); 