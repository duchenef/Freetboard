class FretboardVisualizer {
    constructor(container) {
        this.container = container;
        this.strings = 6;
        this.frets = 25;
        this.selectedPositions = new Set();
        this.scalePositions = new Set();
        this.rootNote = 'C';
        this.currentScale = 'major';
        this.currentMode = 'scale';
        this.currentChord = 'major';
        this.currentStringGroup = '123';
        this.useSharps = true; // Default to sharp notation
        this.showDegrees = false; // Default to note names
        this.tuningOffset = 0; // Number of half steps from standard tuning
        this.currentInstrument = '6string';
        this.selectedColor = '#006400'; // Default color for selected notes
        this.noteColors = new Map(); // Store colors for individual notes
        this.isLeftHanded = localStorage.getItem('isLeftHanded') === 'true'; // Add property for handedness
        this.handednessToggle = document.getElementById('handednessToggle');
        
        // Add notes per beat property
        this.notesPerBeat = 1;
        this.notesPerBeatOptions = [1, 2, 3, 4, 6];
        
        // Add octave range property
        this.scaleOctaveRange = 1;
        this.octaveRangeOptions = [1, 2, 3];
        
        // Define tunings for different instruments
        this.instrumentTunings = {
            '6string': {
                name: '6 String Guitar',
                strings: 6,
                tuning: ['E', 'B', 'G', 'D', 'A', 'E'],  // High to low
                stringGroups: {
                    '123': [0, 1, 2],  // EBG
                    '234': [1, 2, 3],  // BGD
                    '345': [2, 3, 4],  // GDA
                    '456': [3, 4, 5]   // DAE
                }
            },
            'bass': {
                name: '4 String Bass Guitar',
                strings: 4,
                tuning: ['G', 'D', 'A', 'E'],  // High to low
                stringGroups: {
                    '123': [0, 1, 2],  // GDA
                    '234': [1, 2, 3]   // DAE
                }
            },
            '5stringbass': {
                name: '5 String Bass Guitar',
                strings: 5,
                tuning: ['G', 'D', 'A', 'E', 'B'],  // High to low
                stringGroups: {
                    '123': [0, 1, 2],  // GDA
                    '234': [1, 2, 3],  // DAE
                    '345': [2, 3, 4]   // AEB
                }
            },
            '7string': {
                name: '7 String Guitar',
                strings: 7,
                tuning: ['E', 'B', 'G', 'D', 'A', 'E', 'B'],  // High to low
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
                tuning: ['E', 'B', 'G', 'D', 'A', 'E', 'B', 'F#'],  // High to low
                stringGroups: {
                    '123': [0, 1, 2],  // EBG
                    '234': [1, 2, 3],  // BGD
                    '345': [2, 3, 4],  // GDA
                    '456': [3, 4, 5],  // DAE
                    '567': [4, 5, 6],  // AEB
                    '678': [5, 6, 7]   // EBF#
                }
            }
        };
        
        // Set initial tuning
        this.standardTuning = this.instrumentTunings[this.currentInstrument].tuning;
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
            'neapolitan': [0, 1, 3, 5, 7, 8, 11], // 1 b2 b3 4 b5 b6 7
            'arabian': [0, 2, 4, 5, 5, 6, 8, 10], // 1 2 3 4 4 b5 b6 b7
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
            'arabian': ['P1', 'M2', 'M3', 'P4', 'P4', 'd5', 'm6', 'm7'],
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
        
        this.setupFretboard();
        this.setupEventListeners();
        this.setupResetButton();
        this.setupScaleControls();
        this.setupModeControls();
        this.setupChordControls();
        this.setupExportButton();
        
        // Metronome properties
        this.metronome = {
            tempo: 120,
            isPlaying: false,
            audio: null,
            interval: null,
            audioContext: null,
            oscillator: null,
            gainNode: null
        };
        
        // Setup metronome controls
        this.setupMetronomeControls();
        
        // Scale player properties
        this.scalePlayer = {
            isPlaying: false,
            currentNoteIndex: 0,
            noteSequence: [],
            audioContext: null,
            interval: null
        };
        
        // Setup scale player controls
        this.setupScalePlayer();
    }

    setupFretboard() {
        // Create the main grid container
        this.fretboard = document.createElement('div');
        this.fretboard.className = 'fretboard';
        this.fretboard.classList.toggle('left-handed', this.isLeftHanded);
        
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
            stringLabel.textContent = `${string + 1} (${this.openStrings[string]})`;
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
        
        // Add empty cell for the first position (before fret 0)
        const firstEmptyCell = document.createElement('div');
        firstEmptyCell.className = 'fret-number';
        fretNumbers.appendChild(firstEmptyCell);
        
        // Add fret numbers (0 to 24)
        for (let i = 0; i <= 24; i++) {
            const fretNumber = document.createElement('div');
            fretNumber.className = 'fret-number';
            fretNumber.textContent = i;
            fretNumbers.appendChild(fretNumber);
        }
        
        // Create fret markers row
        const fretMarkers = document.createElement('div');
        fretMarkers.className = 'fret-markers';
        
        // Add empty cell for string labels column
        const emptyMarkerCell = document.createElement('div');
        emptyMarkerCell.className = 'fret-marker';
        fretMarkers.appendChild(emptyMarkerCell);
        
        // Add empty cell for the first position
        const firstEmptyMarker = document.createElement('div');
        firstEmptyMarker.className = 'fret-marker';
        fretMarkers.appendChild(firstEmptyMarker);
        
        // Add fret markers
        for (let i = 0; i <= 24; i++) {
            const markerCell = document.createElement('div');
            markerCell.className = 'fret-marker';
            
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
        this.fretboard.appendChild(fretMarkers);
        
        // Add the fretboard to the container
        this.container.appendChild(this.fretboard);
    }

    setupModeControls() {
        const modeButtons = document.querySelectorAll('.mode-btn');
        modeButtons.forEach(btn => {
            btn.addEventListener('click', () => {
                // Remove active class from all mode buttons
                modeButtons.forEach(b => b.classList.remove('active'));
                // Add active class to clicked button
                btn.classList.add('active');
                
                // Update current mode
                this.currentMode = btn.dataset.mode;
                
                // Reset scale display
                this.resetScale();
                
                // Update UI based on mode
                this.updateModeUI();
                
                // Update view title for new mode
                this.updateViewTitle();

                // Dispatch mode change event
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
        
        // First, clear all scale and root note classes from all note circles
        const noteCircles = this.fretboard.querySelectorAll('.note-circle');
        noteCircles.forEach(circle => {
            circle.classList.remove('scale-note', 'root-note', 'third-note', 'fifth-note', 'seventh-note');
        });
        
        // Get root note index
        const rootIndex = this.notes.indexOf(this.rootNote);
        
        // Find all positions that match the scale/arpeggio
        for (let string = 0; string < this.strings; string++) {
            for (let position = 0; position < this.frets; position++) {
                const note = this.getNoteAtPosition(string, position);
                const noteIndex = this.notes.indexOf(note);
                const interval = (noteIndex - rootIndex + 12) % 12;
                
                // Use appropriate pattern based on mode
                const pattern = this.currentMode === 'scale' ? this.scales[this.currentScale] : 
                              this.currentMode === 'arpeggio' ? this.arpeggios[this.currentScale] :
                              this.chords[this.currentScale];
                
                if (pattern.includes(interval)) {
                    this.scalePositions.add(`${string},${position}`);
                    const noteCircle = this.fretboard.querySelector(`[data-string="${string}"][data-position="${position}"] .note-circle`);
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
    }

    setupScaleControls() {
        // Key selector
        const keyButtons = document.querySelectorAll('.key-btn');
        // Set C button as active by default
        const cButton = document.querySelector('.key-btn[data-key="C"]');
        if (cButton) {
            cButton.classList.add('active');
        }
        keyButtons.forEach(btn => {
            btn.addEventListener('click', () => {
                // Remove active class from all key buttons
                keyButtons.forEach(b => b.classList.remove('active'));
                // Add active class to clicked button
                btn.classList.add('active');
                this.rootNote = btn.dataset.key;
                this.updateNotationBasedOnKey();
                // Use appropriate update method based on current mode
                if (this.currentMode === 'chord') {
                    this.updateChordDisplay();
                } else {
                    this.updateScaleDisplay();
                }
                // Update view title
                this.updateViewTitle();
            });
        });

        // Scale/Arpeggio selector
        const scaleButtons = document.querySelectorAll('.scale-btn, .arpeggio-btn');
        const customIntervals = document.querySelector('.custom-intervals');
        
        scaleButtons.forEach(btn => {
            btn.addEventListener('click', () => {
                // Remove active class from all buttons in current mode
                const currentModeButtons = document.querySelectorAll(`.${this.currentMode}-selector .${this.currentMode}-btn`);
                currentModeButtons.forEach(b => b.classList.remove('active'));
                // Add active class to clicked button
                btn.classList.add('active');
                this.currentScale = btn.dataset[this.currentMode];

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

    setupEventListeners() {
        // Remove any existing event listeners from the fretboard
        if (this.fretboard) {
            const newFretboard = this.fretboard.cloneNode(true);
            this.fretboard.parentNode.replaceChild(newFretboard, this.fretboard);
            this.fretboard = newFretboard;
        }

        // Add color button event listeners
        const colorButtons = document.querySelectorAll('.color-btn');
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

        // Set default color button as active
        const defaultColorBtn = document.querySelector('.color-btn[data-color="#006400"]');
        if (defaultColorBtn) {
            defaultColorBtn.classList.add('active');
        }

        // Add click event listener to the fretboard
        this.fretboard.addEventListener('click', (e) => {
            const position = e.target.closest('.position');
            if (position) {
                const string = parseInt(position.dataset.string);
                const pos = parseInt(position.dataset.position);
                // Prevent highlighting the last position
                if (pos === this.frets) return;
                
                const positionKey = `${string},${pos}`;
                const noteCircle = position.querySelector('.note-circle');
                
                // If the position is already selected, handle removal
                if (this.selectedPositions.has(positionKey)) {
                    this.selectedPositions.delete(positionKey);
                    noteCircle.classList.remove('selected');
                    noteCircle.style.backgroundColor = '';
                    
                    // Restore the appropriate chord note color if it's part of the chord
                    if (noteCircle.classList.contains('root-note')) {
                        noteCircle.style.backgroundColor = 'rgba(66, 135, 245, 0.9)';
                    } else if (noteCircle.classList.contains('third-note')) {
                        noteCircle.style.backgroundColor = 'rgba(0, 64, 197, 0.7)';
                    } else if (noteCircle.classList.contains('fifth-note')) {
                        noteCircle.style.backgroundColor = 'rgba(0, 123, 255, 0.35)';
                    } else if (noteCircle.classList.contains('seventh-note')) {
                        noteCircle.style.backgroundColor = 'rgba(0, 123, 255, 0.2)';
                    } else if (noteCircle.classList.contains('scale-note')) {
                        noteCircle.style.backgroundColor = 'rgba(0, 123, 255, 0.3)';
                    }
                } else {
                    // Add new selection
                    this.selectedPositions.add(positionKey);
                    noteCircle.classList.add('selected');

                    // Get the base color (either selected color or its brighter shade for root notes)
                    let baseColor = this.selectedColor;
                    if (noteCircle.classList.contains('root-note')) {
                        baseColor = this.getBrighterShade(this.selectedColor);
                    }

                    // Convert hex to rgba and adjust opacity based on note type
                    let opacity = 1;
                    if (noteCircle.classList.contains('root-note')) {
                        opacity = 0.9;
                    } else if (noteCircle.classList.contains('third-note')) {
                        opacity = 0.7;
                    } else if (noteCircle.classList.contains('fifth-note')) {
                        opacity = 0.35;
                    } else if (noteCircle.classList.contains('seventh-note')) {
                        opacity = 0.2;
                    }

                    // Convert hex to rgb
                    const hex = baseColor.replace('#', '');
                    const r = parseInt(hex.substring(0, 2), 16);
                    const g = parseInt(hex.substring(2, 4), 16);
                    const b = parseInt(hex.substring(4, 6), 16);

                    // Apply the color with appropriate opacity
                    noteCircle.style.backgroundColor = `rgba(${r}, ${g}, ${b}, ${opacity})`;
                }
            }
        });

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
                if (this.currentMode === 'chord') {
                    // In chord mode, only update the display text without recalculating positions
                    this.updateFretboardDisplayText();
                } else {
                    // For other modes, perform full update
                this.updateKeyButtons();
                this.updateFretboardDisplay();
                }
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

        // Add per-string tuning listeners
        const stringTuneButtons = this.fretboard.querySelectorAll('.string-tune-btn');
        stringTuneButtons.forEach(button => {
            button.addEventListener('click', () => {
                const string = parseInt(button.dataset.string);
                const isUp = button.textContent === '+';
                this.adjustStringTuning(string, isUp ? 1 : -1);
            });
        });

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
                }
            });

            // Handle instrument selection
            newInstrumentOptions.querySelectorAll('.instrument-option').forEach(option => {
                option.addEventListener('click', (e) => {
                    e.stopPropagation();
                    const instrument = option.getAttribute('data-instrument');
                    this.setInstrument(instrument);
                });
            });
        }

        // Update note click handler to use selected color
        this.fretboard.addEventListener('click', (e) => {
            const noteCircle = e.target.closest('.note-circle');
            if (noteCircle) {
                const note = noteCircle.getAttribute('data-note');
                const string = parseInt(noteCircle.getAttribute('data-string'));
                const fret = parseInt(noteCircle.getAttribute('data-fret'));
                
                if (this.selectedPositions.has(note)) {
                    this.selectedPositions.delete(note);
                    this.noteColors.delete(note);
                } else {
                    this.selectedPositions.add(note);
                    this.noteColors.set(note, this.selectedColor);
                }
                
                this.updateDisplay();
            }
        });

        // Add handedness toggle listener
        const handednessToggle = document.getElementById('handednessToggle');
        if (handednessToggle) {
            // Remove any existing listeners by cloning and replacing the button
            const newHandednessToggle = handednessToggle.cloneNode(true);
            handednessToggle.parentNode.replaceChild(newHandednessToggle, handednessToggle);
            
            // Initialize text based on localStorage or default to right-handed
            this.isLeftHanded = localStorage.getItem('isLeftHanded') === 'true';
            newHandednessToggle.textContent = this.isLeftHanded ? 'Righties' : 'Lefties';
            this.fretboard.classList.toggle('left-handed', this.isLeftHanded);
            
            newHandednessToggle.addEventListener('click', () => {
                this.isLeftHanded = !this.isLeftHanded;
                newHandednessToggle.textContent = this.isLeftHanded ? 'Righties' : 'Lefties';
                this.fretboard.classList.toggle('left-handed', this.isLeftHanded);
                localStorage.setItem('isLeftHanded', this.isLeftHanded);
            });
        }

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
                console.log('Current direction:', current);
                
                // Direction cycling map
                let newDirection;
                let newText;
                
                // Explicit state machine approach
                if (current === 'up') {
                    newDirection = 'down';
                    newText = 'Down';
                } else if (current === 'down') {
                    newDirection = 'updown';
                    newText = 'Up→Down';
                } else if (current === 'updown') {
                    newDirection = 'downup';
                    newText = 'Down→Up';
                } else {
                    newDirection = 'up';
                    newText = 'Up';
                }
                
                // Update button state
                newDirectionBtn.dataset.direction = newDirection;
                newDirectionBtn.textContent = newText;
                
                console.log(`Direction changed from ${current} to ${newDirection}`);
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
                console.log('Current interval:', current);
                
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
                
                console.log(`Interval changed from ${current} to ${newInterval}`);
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
                const current = parseInt(newPatternBtn.dataset.pattern) || 1;
                console.log('Current pattern length:', current);
                
                // Cycle through pattern lengths 1-4
                let newPattern = current + 1;
                if (newPattern > 4) newPattern = 1;
                
                // Update button state
                newPatternBtn.dataset.pattern = newPattern.toString();
                newPatternBtn.textContent = newPattern.toString();
                
                console.log(`Pattern length changed from ${current} to ${newPattern}`);
            });
        } else {
            console.error('Pattern button not found in DOM');
        }

        // Permutation cycling logic
        this.permutations = [
            '1234','1243','1324','1342','1423','1432',
            '2134','2143','2314','2341','2413','2431',
            '3124','3142','3214','3241','3412','3421',
            '4123','4132','4213','4231','4312','4321'
        ];
        this.currentPermutationIndex = 0;
        
        const permLeft = document.getElementById('permLeft');
        const permRight = document.getElementById('permRight');
        const permDisplay = document.getElementById('permDisplay');
        
        if (permDisplay) {
            permDisplay.textContent = this.permutations[this.currentPermutationIndex];
        }
        if (permLeft) {
            const newPermLeft = permLeft.cloneNode(true);
            permLeft.parentNode.replaceChild(newPermLeft, permLeft);
            newPermLeft.addEventListener('click', () => {
                this.currentPermutationIndex = (this.currentPermutationIndex - 1 + this.permutations.length) % this.permutations.length;
                if (permDisplay) permDisplay.textContent = this.permutations[this.currentPermutationIndex];
            });
        }
        if (permRight) {
            const newPermRight = permRight.cloneNode(true);
            permRight.parentNode.replaceChild(newPermRight, permRight);
            newPermRight.addEventListener('click', () => {
                this.currentPermutationIndex = (this.currentPermutationIndex + 1) % this.permutations.length;
                if (permDisplay) permDisplay.textContent = this.permutations[this.currentPermutationIndex];
            });
        }
    }

    updateKeyButtons() {
        const keyButtons = document.querySelectorAll('.key-btn');
        keyButtons.forEach(button => {
            const currentKey = button.getAttribute('data-key');
            // Find the index in both notations
            const sharpIndex = this.notesSharp.indexOf(currentKey);
                const flatIndex = this.notesFlat.indexOf(currentKey);
            
            // Use whichever index is valid
            const noteIndex = sharpIndex !== -1 ? sharpIndex : flatIndex;
            
            if (noteIndex !== -1) {
                // Update the display text
                button.textContent = this.notes[noteIndex];
                
                // Update the data-key attribute to match the current notation
                // but only if this is the active key button
                if (button.classList.contains('active')) {
                    button.setAttribute('data-key', this.notes[noteIndex]);
                }
            }
        });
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
                if (circle.classList.contains('root-note')) {
                    circle.style.backgroundColor = 'rgba(66, 135, 245, 0.9)'; // Dark blue for root
                } else {
                    circle.style.backgroundColor = 'rgba(0, 123, 255, 0.3)'; // Light blue for scale notes
                }
            }
        });
    }

    resetScale() {
        // Clear scale positions
        this.scalePositions.clear();
        
        // Remove scale-related classes and clear background colors from all note circles
        const noteCircles = this.fretboard.querySelectorAll('.note-circle');
        noteCircles.forEach(circle => {
            circle.classList.remove('scale-note', 'root-note', 'third-note', 'fifth-note', 'seventh-note');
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
            // First remove active class from all key buttons
            const keyButtons = document.querySelectorAll('.key-btn');
            keyButtons.forEach(b => b.classList.remove('active'));
            
            // Then add active class only to the C button
            const cButton = document.querySelector('.key-btn[data-key="C"]');
            if (cButton) {
                cButton.classList.add('active');
            }
            this.rootNote = 'C';  // Reset root note to C
            
            // Update view title after resetting to C
            this.updateViewTitle();
        }
        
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

        // Calculate all chord note indices
        const chordNoteIndices = pattern.map(interval => (rootNoteIndex + interval) % 12);

        // Show all chord notes on each active string
        activeStringsArray.forEach(stringIndex => {
            for (let position = 0; position <= this.frets; position++) {
                const noteAtPosition = this.getNoteAtPosition(stringIndex, position);
                const noteIndexAtPosition = this.notes.indexOf(noteAtPosition);
                
                // Check if this note is part of the chord
                const chordNoteIndex = chordNoteIndices.indexOf(noteIndexAtPosition);
                if (chordNoteIndex !== -1) {
                    const noteCircle = this.fretboard.querySelector(`[data-string="${stringIndex}"][data-position="${position}"] .note-circle`);
                    if (noteCircle) {
                    noteCircle.classList.add('scale-note');
                    
                        // Determine note type based on its role in the chord
                        const interval = pattern[chordNoteIndex];
                        if (interval === 0) {
                            noteCircle.classList.add('root-note');
                        } else if (interval === 3 || interval === 4) {
                            noteCircle.classList.add('third-note');
                        } else if (interval === 6 || interval === 7 || interval === 8) {
                            noteCircle.classList.add('fifth-note');
                        } else if (interval === 10 || interval === 11) {
                            noteCircle.classList.add('seventh-note');
                        } else if (interval === 2) {
                            // Special handling for 9th
                            noteCircle.classList.add('ninth-note');
                        }
                        
                        this.scalePositions.add(`${stringIndex},${position}`);
                    }
                }
            }
        });

        this.updateViewTitle();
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
            fretboardClone.querySelectorAll('*').forEach(el => {
                if (el.style.backgroundColor === '#1a1a1a' || el.style.backgroundColor === '#2a2a2a') {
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
                        el.style.backgroundColor = isRoot ? getBrighterShade(color) : color;
                    }
                } else if (el.classList.contains('root-note')) {
                    el.style.backgroundColor = 'rgba(66, 135, 245, 0.9)';
                    el.style.border = '2px solid rgba(66, 135, 245, 0.9)';
                } else if (el.classList.contains('scale-note')) {
                    el.style.backgroundColor = 'rgba(0, 123, 255, 0.3)';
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
                    
                    // Get the current scale/chord pattern
                    const pattern = this.currentMode === 'scale' ? this.scales[this.currentScale] : 
                                  this.currentMode === 'arpeggio' ? this.arpeggios[this.currentScale] :
                                  this.chords[this.currentScale];
                    
                    // Get the degree name from the mapping
                    const degreeIndex = pattern.indexOf(interval);
                    if (degreeIndex !== -1) {
                        const currentType = this.currentMode === 'scale' ? this.currentScale :
                                         this.currentMode === 'arpeggio' ? this.currentScale :
                                         this.currentChord + '-chord';  // Add '-chord' suffix for chord types
                        const degreeName = this.scaleDegrees[currentType]?.[degreeIndex];
                        circle.textContent = degreeName || note;
                    } else {
                        circle.textContent = note;
                    }
                } else {
                    circle.textContent = note;
                }
            }
        });

        // Update string labels
        const stringLabels = this.fretboard.querySelectorAll('.string-label');
        stringLabels.forEach((label, index) => {
            label.textContent = `${index + 1} (${this.openStrings[index]})`;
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
        const noteCircles = this.fretboard.querySelectorAll('.note-circle.scale-note');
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
                    
                    // Get the current scale/chord pattern
                    const pattern = this.currentMode === 'scale' ? this.scales[this.currentScale] : 
                                  this.currentMode === 'arpeggio' ? this.arpeggios[this.currentScale] :
                                  this.chords[this.currentChord];
                    
                    // Get the degree name from the mapping
                    const degreeIndex = pattern.indexOf(interval);
                    if (degreeIndex !== -1) {
                        const currentType = this.currentMode === 'scale' ? this.currentScale :
                                         this.currentMode === 'arpeggio' ? this.currentScale :
                                         this.currentChord + '-chord';
                        
                        // Special handling for 9th in chord mode
                        if (circle.classList.contains('ninth-note')) {
                            circle.textContent = 'M9';
                        } else {
                            const degreeName = this.scaleDegrees[currentType]?.[degreeIndex];
                            circle.textContent = degreeName || note;
                        }
                    } else {
                        circle.textContent = note;
                    }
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
        this.standardTuning = instrumentConfig.tuning;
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
        
        // Reset any active scales or chords
        this.resetScale();
        
        // Clear selected positions
        this.selectedPositions.clear();
        
        // Show/hide string toggle buttons based on instrument
        const stringToggleButtons = document.querySelectorAll('.string-toggle-btn');
        stringToggleButtons.forEach(btn => {
            const stringNum = parseInt(btn.dataset.string);
            const shouldShow = this.shouldShowStringButton(stringNum, instrument);
            btn.style.display = shouldShow ? 'block' : 'none';
            
            // Reset active state
            btn.classList.remove('active');
        });

        // Set default active strings (4 highest strings)
        this.activeStrings.clear();
        // Select the 4 highest strings (indices 0, 1, 2, 3)
        [1, 2, 3, 4].forEach(i => {
            const btn = document.querySelector(`.string-toggle-btn[data-string="${i}"]`);
            if (btn) {
                btn.classList.add('active');
                this.activeStrings.add(i - 1);
            }
        });
        
        // Reattach event listeners
        this.setupEventListeners();

        // Close the instrument options dropdown
        const instrumentOptions = document.getElementById('instrumentOptions');
        if (instrumentOptions) {
            instrumentOptions.classList.remove('show');
        }

        // Update chord display if in chord mode
        if (this.currentMode === 'chord' && this.currentChord) {
            this.updateChordDisplay();
        }
    }

    shouldShowStringButton(stringNum, instrument) {
        switch (instrument) {
            case 'bass':
                return stringNum <= 4;  // Show strings 1-4 (GDAE)
            case '5stringbass':
                return stringNum <= 5;  // Show strings 1-5 (GDAEB)
            case '7string':
                return stringNum <= 7;  // Show strings 1-7 (EBGDAEB)
            case '8string':
                return stringNum <= 8;  // Show strings 1-8 (EBGDAEBF#)
            default:  // 6-string guitar
                return stringNum <= 6;  // Show strings 1-6 (EBGDAE)
        }
    }

    adjustStringTuning(string, halfSteps) {
        const openStringNote = this.openStrings[string];
        const openStringIndex = this.notes.indexOf(openStringNote);
        const newIndex = (openStringIndex + halfSteps + 12) % 12;
        this.openStrings[string] = this.notes[newIndex];
        this.updateFretboardDisplay();
    }

    updateNotationBasedOnKey() {
        const keySignature = this.keySignatures[this.rootNote];
        if (!keySignature) return;

        // Store the current root note's chromatic index
        const rootIndex = Math.max(this.notesSharp.indexOf(this.rootNote), this.notesFlat.indexOf(this.rootNote));

        // Get the scale pattern
        const pattern = this.currentMode === 'scale' ? this.scales[this.currentScale] : 
                       this.currentMode === 'arpeggio' ? this.arpeggios[this.currentScale] :
                       this.chords[this.currentScale];

        // Count accidentals in the scale
        let sharpCount = 0;
        let flatCount = 0;
        
        // Count accidentals in the scale
        pattern.forEach(interval => {
            const noteIndex = (rootIndex + interval) % 12;
            const note = this.notesSharp[noteIndex];
            
            // Count sharps and flats
            if (note.includes('#')) sharpCount++;
            if (note.includes('b')) flatCount++;
        });

        // For major scales, use the key signature
        if (this.currentScale === 'major') {
            this.useSharps = keySignature.sharps >= keySignature.flats;
        } else {
            // For other scales, use the actual note count
            this.useSharps = sharpCount >= flatCount;
        }
        
        this.notes = this.useSharps ? this.notesSharp : this.notesFlat;
        
        // Update the notation toggle button
        const notationToggle = document.getElementById('notationToggle');
        if (notationToggle) {
            notationToggle.classList.toggle('active', !this.useSharps);
        }
        
        // Update the fretboard display
        this.updateFretboardDisplay();
        
        // Update view title when notation changes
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
            const activeScale = document.querySelector('.scale-btn.active');
            if (activeScale) {
                title += ' ' + activeScale.textContent;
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

        viewTitleInput.value = title;
    }

    setupMetronomeControls() {
        // Get metronome control elements
        const decreaseTempo = document.getElementById('decreaseTempo');
        const increaseTempo = document.getElementById('increaseTempo');
        const toggleBtn = document.getElementById('toggleMetronome');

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
                        // Single click: decrease by 4
                        this.adjustTempo(-4);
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
                        // Single click: increase by 4
                        this.adjustTempo(4);
                    }, doubleClickThreshold);
                }
            });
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
            gainNode.gain.linearRampToValueAtTime(0.35, time + 0.001);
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
    }

    stopMetronome() {
        if (this.metronome.interval) {
            clearInterval(this.metronome.interval);
            this.metronome.interval = null;
        }
        this.metronome.isPlaying = false;
        
        // Track metronome session duration
        if (this.metronome.startTime) {
            const duration = Math.round((Date.now() - this.metronome.startTime) / 1000); // Duration in seconds
            gtag('event', 'metronome_session', {
                'duration_seconds': duration,
                'tempo': this.metronome.tempo
            });
            delete this.metronome.startTime;
        }
    }

    updateMetronomeDisplay() {
        const toggleBtn = document.getElementById('toggleMetronome');
        
        // Create a container for the tempo and icon
        toggleBtn.innerHTML = `${this.metronome.tempo} <img src="icons/metronome.svg" alt="BPM" class="button-icon" style="width:20px;height:20px;display:inline;vertical-align:middle;">`;
        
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
    }

    showNote(noteIndex, stringIndex, noteType = '') {
        // Find all positions where this note appears on this string
        for (let position = 0; position < this.frets; position++) {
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
            circle.classList.remove('scale-note', 'root-note', 'third-note', 'fifth-note', 'seventh-note');
        });
        this.scalePositions.clear();
    }

    setupScalePlayer() {
        const playButton = document.getElementById('playScale');
        const notesPerBeatButton = document.getElementById('notesPerBeat');
        const octaveRangeButton = document.getElementById('octaveRange'); // Add this line
        
        if (playButton) {
            playButton.addEventListener('click', () => this.toggleScalePlay());
        }
        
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
            });
        }
        
        // Add event listener for octave range button
        if (octaveRangeButton) {
            octaveRangeButton.addEventListener('click', () => {
                const currentIndex = this.octaveRangeOptions.indexOf(this.scaleOctaveRange);
                const nextIndex = (currentIndex + 1) % this.octaveRangeOptions.length;
                this.scaleOctaveRange = this.octaveRangeOptions[nextIndex];
                octaveRangeButton.textContent = this.scaleOctaveRange + ' Oct';
            });
        }
    }

    // Helper: Generate all scale degrees for the current scale and octave range
    getScaleDegreesSequence() {
        console.log('Current scale:', this.currentScale);
        console.log('Current root note:', this.rootNote);
        
        if (!this.currentScale || !this.rootNote) {
            console.log('No scale or root note selected');
            return [];
        }
        
        const scale = this.scales[this.currentScale];
        if (!scale) {
            console.log('Scale not found:', this.currentScale);
            return [];
        }
        
        const keyIndex = this.notes.indexOf(this.rootNote);
        if (keyIndex === -1) {
            console.log('Root note not found:', this.rootNote);
            return [];
        }
        
        const sequence = [];
        const baseOctave = 4; // Start from octave 4
        
        // Generate the sequence based on the selected interval
        for (let i = 0; i < scale.length; i++) {
            const interval = scale[i];
            const noteIndex = (keyIndex + interval) % 12;
            const note = this.notes[noteIndex];
            
            // Calculate octave based on the interval
            // For each note, determine if it should be in the next octave
            const octave = baseOctave + Math.floor((keyIndex + interval) / 12);
            sequence.push(note + octave);
        }
        
        console.log('Generated note sequence:', sequence);
        return sequence;
    }

    // Helper: Get permutation array from string (e.g. '4321' -> [3,2,1,0])
    getPermutationArray(permStr) {
        return permStr.split('').map(x => parseInt(x, 10) - 1);
    }

    // Main: Generate the playback sequence based on UI controls
    generateAdvancedScalePlaybackSequence() {
        const scaleNotes = this.getScaleDegreesSequence();
        
        if (!scaleNotes.length) {
            console.log('No scale notes available');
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
            console.log('Current direction button state:', direction);
        } else {
            console.warn('Direction button not found, using default "up"');
        }
        
        // Get interval from button data attribute
        let interval = 1; // Default to 1 if button not found
        if (intervalBtn) {
            interval = parseInt(intervalBtn.dataset.interval) || 1;
            console.log('Current interval button state:', interval);
        } else {
            console.warn('Interval button not found, using default 1');
        }
        
        // Get pattern length from button data attribute
        let patternLength = 1; // Default to 1 if button not found
        if (patternBtn) {
            patternLength = parseInt(patternBtn.dataset.pattern) || 1;
            console.log('Current pattern button state:', patternLength);
        } else {
            console.warn('Pattern button not found, using default 1');
        }
        
        let permutation = '1234';
        if (this.permutations && typeof this.currentPermutationIndex === 'number') {
            permutation = this.permutations[this.currentPermutationIndex];
        }
        
        const octaveRange = parseInt(document.getElementById('octaveRange').textContent.split(' ')[0]);
        
        console.log('Playback settings:', {
            direction,
            interval,
            patternLength,
            permutation,
            octaveRange,
            scaleNotes
        });
        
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
        
        // Apply interval by playing pairs of notes that are the specified interval apart
        if (interval > 1) {
            const intervalSequence = [];
            for (let i = 0; i < baseSequence.length - (interval - 1); i++) {
                // Add the current note and the note that is 'interval' steps ahead
                intervalSequence.push(baseSequence[i]);
                intervalSequence.push(baseSequence[i + interval - 1]);
            }
            baseSequence = intervalSequence;
        }
        
        // Apply pattern length and permutation
        if (patternLength > 1) {
            const patternSequence = [];
            const permArray = this.getPermutationArray(permutation);
            
            // For each starting position in the sequence
            for (let i = 0; i < baseSequence.length - (patternLength - 1); i++) {
                // Get the pattern of notes starting at this position
                const pattern = baseSequence.slice(i, i + patternLength);
                
                // Apply permutation to the pattern
                if (permArray.length > 0) {
                    permArray.forEach(pi => {
                        if (pi < pattern.length) {
                            patternSequence.push(pattern[pi]);
                        }
                    });
                } else {
                    patternSequence.push(...pattern);
                }
            }
            baseSequence = patternSequence;
        }
        
        console.log('Generated playback sequence:', baseSequence);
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

    playNote(frequency, time) {
        if (!this.scalePlayer.audioContext) {
            this.scalePlayer.audioContext = new (window.AudioContext || window.webkitAudioContext)();
        }

        const osc = this.scalePlayer.audioContext.createOscillator();
        const gainNode = this.scalePlayer.audioContext.createGain();
        
        osc.type = 'square';
        osc.frequency.value = this.getNoteFrequency(frequency);
        
        // Connect oscillator to gain node first, then gain node to destination
        osc.connect(gainNode);
        gainNode.connect(this.scalePlayer.audioContext.destination);
        
        // Set up gain envelope
        gainNode.gain.setValueAtTime(0, time);
        gainNode.gain.linearRampToValueAtTime(0.8, time + 0.001);
        gainNode.gain.linearRampToValueAtTime(0, time + 0.15);
        
        // Log the note pitch to console
        console.log(`Playing note: ${frequency} (${this.getNoteFrequency(frequency).toFixed(2)} Hz)`);
        
        osc.start(time);
        osc.stop(time + 0.15);
    }

    toggleScalePlay() {
        if (this.scalePlayer.isPlaying) {
            this.stopScalePlay();
        } else {
            // Reset the note index before starting
            this.scalePlayer.currentNoteIndex = 0;
            this.startScalePlay();
        }
    }

    startScalePlay() {
        if (!this.scalePlayer.audioContext) {
            this.scalePlayer.audioContext = new (window.AudioContext || window.webkitAudioContext)();
        }

        // Reset the note sequence and index
        this.scalePlayer.currentNoteIndex = 0;
        this.scalePlayer.noteSequence = this.generateScaleNoteSequence();
        
        // Debug: Log the generated playback sequence
        console.log('Playback sequence:', this.scalePlayer.noteSequence);
        if (this.scalePlayer.noteSequence.some(n => typeof n !== 'string' || !/^([A-G]#?\d+)$/.test(n))) {
            console.warn('Some notes in the playback sequence are invalid:', this.scalePlayer.noteSequence);
        }
        
        // Don't start if we have no notes to play
        if (this.scalePlayer.noteSequence.length === 0) {
            console.warn('No notes to play!');
            return;
        }

        // Stop the metronome if it's running, but remember its state
        const wasMetronomePlaying = this.metronome.isPlaying;
        if (wasMetronomePlaying) {
            this.stopMetronome();
        }

        this.scalePlayer.isPlaying = true;
        const playButton = document.getElementById('playScale');
        if (playButton) {
            playButton.textContent = '⏹';
        }

        const scheduleAheadTime = 0.1;
        const lookAheadInterval = 25.0;
        let nextNoteTime = this.scalePlayer.audioContext.currentTime;
        
        const scheduleMetronomeClick = (time) => {
            const osc = this.scalePlayer.audioContext.createOscillator();
            const gainNode = this.scalePlayer.audioContext.createGain();
            
            osc.type = 'sine';
            osc.frequency.value = 880;
            
            osc.connect(gainNode);
            gainNode.connect(this.scalePlayer.audioContext.destination);
            
            gainNode.gain.setValueAtTime(0, time);
            gainNode.gain.linearRampToValueAtTime(0.35, time + 0.001);
            gainNode.gain.linearRampToValueAtTime(0, time + 0.05);
            
            osc.start(time);
            osc.stop(time + 0.05);
        };
        
        const scheduler = () => {
            const currentTime = this.scalePlayer.audioContext.currentTime;
            const beatDuration = 60.0 / this.metronome.tempo;
            const noteDuration = beatDuration / this.notesPerBeat;
            
            while (nextNoteTime < currentTime + scheduleAheadTime) {
                // Get and play the current note
                const currentNote = this.scalePlayer.noteSequence[this.scalePlayer.currentNoteIndex];
                if (currentNote) {
                    this.playNote(currentNote, nextNoteTime);
                    // Only play metronome click on the beat
                    if (this.scalePlayer.currentNoteIndex % this.notesPerBeat === 0) {
                        scheduleMetronomeClick(nextNoteTime);
                    }
                }
                
                // Move to next note
                this.scalePlayer.currentNoteIndex++;
                
                // Stop if we've played all notes
                if (this.scalePlayer.currentNoteIndex >= this.scalePlayer.noteSequence.length) {
                    this.stopScalePlay();
                    // Restart metronome if it was playing before
                    if (wasMetronomePlaying) {
                        this.startMetronome();
                    }
                    return;
                }
                
                // Schedule next note based on notes per beat
                nextNoteTime += noteDuration;
            }
        };
        
        this.scalePlayer.interval = setInterval(scheduler, lookAheadInterval);
    }

    stopScalePlay() {
        if (this.scalePlayer.interval) {
            clearInterval(this.scalePlayer.interval);
            this.scalePlayer.interval = null;
        }
        this.scalePlayer.isPlaying = false;
        this.scalePlayer.currentNoteIndex = 0;
        this.scalePlayer.noteSequence = [];
        
        // Update button appearance
        const playButton = document.getElementById('playScale');
        if (playButton) {
            playButton.textContent = '▶';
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

// Add styles
const style = document.createElement('style');
style.textContent = `
    .fretboard {
        width: 100%;
        height: 80px;
        margin: 20px auto;
        max-width: 1200px;
        display: grid;
        grid-template-columns: auto repeat(26, 1fr);
        grid-template-rows: repeat(6, 1fr) auto;
        gap: 0;
        position: relative;
        background-color: #1a1a1a;
        padding: 0;
        border-radius: 8px;
    }

    .position {
        position: relative;
        aspect-ratio: 1;
        display: flex;
        align-items: center;
        justify-content: center;
        background-color: #1a1a1a;
        padding: 0;
        width: 100%;
        cursor: pointer;
    }

    .fret-line {
        position: absolute;
        left: 0;
        top: 0;
        bottom: 0;
        width: 1px;
        background-color: #666;
        height: 100%;
    }

    .nut {
        width: 6px;
        background-color: #444;
        height: 100%;
        position: absolute;
        left: -3px;
        top: 0;
        bottom: 0;
    }

    .nut::after {
        content: '';
        position: absolute;
        left: 0;
        top: 0;
        bottom: 0;
        width: 3px;
        background-color: #888;
        height: 100%;
    }

    .string-line {
        position: absolute;
        top: 50%;
        left: 0;
        right: 0;
        height: 1px;
        background-color: #888;
        transform: translateY(-50%);
        opacity: 0.8;
        pointer-events: none;
    }

    /* Add string thickness variations */
    [data-string="0"] .string-line { height: 1px; }  /* High E */
    [data-string="1"] .string-line { height: 1.2px; }  /* B */
    [data-string="2"] .string-line { height: 1.4px; }  /* G */
    [data-string="3"] .string-line { height: 1.6px; }  /* D */
    [data-string="4"] .string-line { height: 1.8px; }  /* A */
    [data-string="5"] .string-line { height: 2px; }  /* Low E */
    [data-string="6"] .string-line { height: 2.2px; }  /* Low B (7-string) */
    [data-string="7"] .string-line { height: 2.4px; }  /* Low F# (8-string) */

    .note-circle {
        display: none;
        width: 30px;
        height: 30px;
        border-radius: 50%;
        background-color: #4CAF50;
        color: white;
        align-items: center;
        justify-content: center;
        font-size: 12px;
        cursor: pointer;
        z-index: 1;
        position: relative;
        pointer-events: auto;
    }

    .note-circle.selected {
        display: flex;
        background-color: #006400;
    }

    .note-circle.scale-note {
        display: flex;
        background-color: rgba(0, 123, 255, 0.3);  /* Light blue for regular notes */
    }

    .note-circle.root-note {
        background-color: rgba(66, 135, 245, 0.9);  /* Bright blue for root notes */
    }

    .note-circle.third-note {
        background-color: rgba(0, 64, 197, 0.7);  /* Mid-blue for third notes */
    }

    .note-circle.fifth-note {
        background-color: rgba(0, 123, 255, 0.35);  /* Light blue for fifth notes */
    }

    .note-circle.seventh-note {
        background-color: rgba(0, 123, 255, 0.2);  /* Lighter blue for seventh notes */
    }

    .note-circle.selected.root-note {
        background-color: inherit;
    }

    .note-circle.selected.scale-note:not(.root-note) {
        background-color: inherit;
    }

    .note-circle.selected.third-note {
        background-color: inherit;
    }

    .note-circle.selected.fifth-note {
        background-color: inherit;
    }

    .note-circle.selected.seventh-note {
        background-color: inherit;
    }

    .string-label {
        display: flex;
        align-items: center;
        justify-content: center;
        color: #888;
        font-weight: bold;
        padding: 0 10px;
        background-color: #1a1a1a;
    }

    .string-header {
        display: flex;
        align-items: center;
        gap: 4px;
        padding: 0 4px;
        background-color: #1a1a1a;
    }

    .string-tuning-controls {
        display: flex;
        flex-direction: row;
        gap: 2px;
        align-items: center;
        justify-content: center;
    }

    .string-tune-btn {
        background-color: #2a2a2a;
        color: #fff;
        border: 1px solid #444;
        width: 16px;
        height: 16px;
        border-radius: 4px;
        cursor: pointer;
        font-size: 12px;
        display: flex;
        align-items: center;
        justify-content: center;
        transition: all 0.2s ease;
        padding: 0;
        margin: 0;
    }

    .string-tune-btn:hover {
        background-color: #3a3a3a;
    }

    .string-label {
        display: flex;
        align-items: center;
        justify-content: center;
        color: #888;
        font-weight: bold;
        min-width: 20px;
        background-color: #1a1a1a;
    }

    .fret-numbers {
        display: grid;
        grid-template-columns: auto repeat(28, 1fr);
        gap: 0;
        padding: 5px 0;
        grid-column: 1 / -1;
        background-color: #1a1a1a;
        height: 30px;
    }

    .fret-markers {
        display: grid;
        grid-template-columns: auto repeat(28, 1fr);
        gap: 0;
        padding: 5px 0;
        grid-column: 1 / -1;
        background-color: #1a1a1a;
        height: 20px;
    }

    .fret-marker {
        text-align: center;
        display: flex;
        align-items: center;
        justify-content: center;
        position: relative;
        left: 50%;
        transform: translateX(50%);
    }

    .dot {
        width: 8px;
        height: 8px;
        background-color: #888;
        border-radius: 50%;
    }

    .double-dot {
        display: flex;
        gap: 4px;
    }

    .double-dot::before,
    .double-dot::after {
        content: '';
        width: 8px;
        height: 8px;
        background-color: #888;
        border-radius: 50%;
    }

    .fret-number {
        text-align: left;
        color: #888;
        padding: 5px;
        display: flex;
        align-items: center;
        justify-content: center;
        position: relative;
        left: +75%;
        transform: translateX(50%);
    }

    /* Row styles */
    .scale-row,
    .arpeggio-row,
    .chord-row,
    .string-group-row {
        display: flex;
        justify-content: space-between;
        margin: 8px 0;  /* Increase space between scale chords string selectors rows */
        gap: 4px;
    }

    /* Add visual grouping for mode buttons */
    .mode-buttons-container {
        position: relative;
        display: inline-flex;
        padding: 2px;
        border: 1px solid #666;
        border-radius: 4px;
        margin-left: 8px;
        height: fit-content;
    }

    .mode-selector {
        display: flex;
        gap: 2px;
    }

    .mode-content {
        display: none;
    }

    .mode-content.active {
        display: block;
    }

    .arpeggio-btn {
        background-color: #333;
        color: white;
        border: none;
        padding: 8px 16px;
        margin: 4px;
        cursor: pointer;
        border-radius: 4px;
        transition: background-color 0.3s;
    }

    .arpeggio-btn.active {
        background-color: #FF6B00;
    }

    .third-note {
        background-color: rgba(255, 165, 0, 0.3);
    }

    .fifth-note {
        background-color: rgba(255, 69, 0, 0.3);
    }

    .note-circle.selected.third-note {
        background-color: #FFA500;
    }

    .note-circle.selected.fifth-note {
        background-color: #FF4500;
    }

        /* Update fretboard grid for different string counts */
    [data-instrument="bass"] .fretboard {
        grid-template-rows: repeat(4, 1fr) auto;
    }

    [data-instrument="5stringbass"] .fretboard {
        grid-template-rows: repeat(5, 1fr) auto;
    }

    [data-instrument="7string"] .fretboard {
        grid-template-rows: repeat(7, 1fr) auto;
    }

    [data-instrument="8string"] .fretboard {
        grid-template-rows: repeat(8, 1fr) auto;
    }


     .note-circle.ninth-note {
        background-color: rgba(0, 123, 255, 0.2);  /* Light blue for ninth notes */
    }

    /* Add styles for the viewTitle input */
    #viewTitle {
        max-width: 140px;
        width: 100%;
    }
`;
document.head.appendChild(style);

// Initialize the app when the DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    const container = document.getElementById('fretboard');
    const app = new FretboardVisualizer(container);
    // Set the default instrument to properly initialize string groups
    app.setInstrument('6string');

    // Version history popup toggle
    const titleContainer = document.querySelector('.title-container');
    const versionHistoryPopup = document.querySelector('.version-history-popup');
    
    titleContainer.addEventListener('click', (e) => {
        versionHistoryPopup.classList.toggle('show');
        e.stopPropagation();
    });

    // Close popup when clicking outside
    document.addEventListener('click', (e) => {
        if (!versionHistoryPopup.contains(e.target)) {
            versionHistoryPopup.classList.remove('show');
        }
    });
}); 