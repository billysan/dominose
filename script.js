class Domino {
    constructor(left, right) {
        this.left = left;
        this.right = right;
        this.rotation = 0; // 0 = horizontal (left|right), 1 = vertical (left on top), 2 = horizontal (right|left), 3 = vertical (right on top)
    }

    rotate() {
        this.rotation = (this.rotation + 1) % 4;
        this.hasBeenRotated = true;
    }

    getValues() {
        // Return [first, second] based on rotation
        switch (this.rotation) {
            case 0: return [this.left, this.right];   // horizontal: left|right
            case 1: return [this.left, this.right];   // vertical: left on top, right on bottom
            case 2: return [this.right, this.left];   // horizontal: right|left (flipped)
            case 3: return [this.right, this.left];   // vertical: right on top, left on bottom
            default: return [this.left, this.right];
        }
    }

    getOrientation() {
        // Return whether this domino should be placed horizontally or vertically
        return (this.rotation === 0 || this.rotation === 2) ? 'horizontal' : 'vertical';
    }

    clone() {
        const cloned = new Domino(this.left, this.right);
        cloned.rotation = this.rotation;
        return cloned;
    }
}

class PipsGame {
    constructor() {
        this.dominoes = [];
        this.board = {
            slots: [],
            regions: {},
            gridWidth: 0,
            gridHeight: 0
        };
        this.selectedDomino = null;
        this.selectedSlot = null;
        this.draggedDomino = null;
        this.isDragging = false;
        this.dragClone = null;

        this.generateNewPuzzle();
        this.init();
    }

    generateNewPuzzle() {
        let attempts = 0;
        const maxAttempts = 50;

        while (attempts < maxAttempts) {
            attempts++;

            // Generate random dominoes (4-6 dominoes)
            const numDominoes = 4 + Math.floor(Math.random() * 3);
            this.dominoes = [];
            for (let i = 0; i < numDominoes; i++) {
                const left = Math.floor(Math.random() * 6) + 1;
                const right = Math.floor(Math.random() * 6) + 1;
                const domino = new Domino(left, right);
                // Start all dominoes at rotation 0
                domino.rotation = 0;
                // Track if this is the initial state for display purposes
                domino.hasBeenRotated = false;
                this.dominoes.push(domino);
            }

            // Generate random board layout
            this.generateRandomBoard(numDominoes);

            // Assign regions to domino halves
            this.generateRegions();

            // Check if puzzle is solvable
            if (this.isPuzzleSolvable()) {
                console.log(`Generated solvable puzzle after ${attempts} attempts`);
                return;
            }
        }

        // Fallback: create a simple solvable puzzle if we can't generate one
        console.log('Failed to generate solvable puzzle, using fallback');
        this.createFallbackPuzzle();
    }

    generateRandomBoard(numSlots) {
        this.board.slots = [];

        // Different possible layouts based on number of dominoes
        const layouts = {
            4: [
                // Cross pattern
                () => [
                    { x: 1, y: 0, orientation: 'vertical' },
                    { x: 0, y: 1, orientation: 'horizontal' },
                    { x: 1, y: 1, orientation: 'horizontal' },
                    { x: 1, y: 2, orientation: 'vertical' }
                ],
                // L-shape
                () => [
                    { x: 0, y: 0, orientation: 'horizontal' },
                    { x: 0, y: 1, orientation: 'vertical' },
                    { x: 1, y: 1, orientation: 'horizontal' },
                    { x: 2, y: 1, orientation: 'horizontal' }
                ]
            ],
            5: [
                // Plus pattern (like screenshot)
                () => [
                    { x: 2, y: 0, orientation: 'vertical' },
                    { x: 0, y: 1, orientation: 'horizontal' },
                    { x: 1, y: 1, orientation: 'horizontal' },
                    { x: 2, y: 1, orientation: 'horizontal' },
                    { x: 3, y: 1, orientation: 'horizontal' }
                ],
                // T-shape
                () => [
                    { x: 0, y: 0, orientation: 'horizontal' },
                    { x: 1, y: 0, orientation: 'horizontal' },
                    { x: 2, y: 0, orientation: 'horizontal' },
                    { x: 1, y: 1, orientation: 'vertical' },
                    { x: 1, y: 2, orientation: 'vertical' }
                ]
            ],
            6: [
                // Extended cross
                () => [
                    { x: 2, y: 0, orientation: 'vertical' },
                    { x: 0, y: 1, orientation: 'horizontal' },
                    { x: 1, y: 1, orientation: 'horizontal' },
                    { x: 2, y: 1, orientation: 'horizontal' },
                    { x: 3, y: 1, orientation: 'horizontal' },
                    { x: 2, y: 2, orientation: 'vertical' }
                ],
                // Rectangle
                () => [
                    { x: 0, y: 0, orientation: 'horizontal' },
                    { x: 1, y: 0, orientation: 'horizontal' },
                    { x: 2, y: 0, orientation: 'horizontal' },
                    { x: 0, y: 1, orientation: 'horizontal' },
                    { x: 1, y: 1, orientation: 'horizontal' },
                    { x: 2, y: 1, orientation: 'horizontal' }
                ]
            ]
        };

        const availableLayouts = layouts[numSlots] || layouts[5];
        const selectedLayout = availableLayouts[Math.floor(Math.random() * availableLayouts.length)];
        const positions = selectedLayout();

        // Calculate grid dimensions
        let maxX = 0, maxY = 0;
        positions.forEach(pos => {
            maxX = Math.max(maxX, pos.x + (pos.orientation === 'horizontal' ? 1 : 0));
            maxY = Math.max(maxY, pos.y + (pos.orientation === 'vertical' ? 1 : 0));
        });

        this.board.gridWidth = maxX + 1;
        this.board.gridHeight = maxY + 1;

        // Create slots
        positions.forEach((pos, index) => {
            this.board.slots.push({
                id: index,
                x: pos.x,
                y: pos.y,
                orientation: pos.orientation,
                domino: null
            });
        });
    }

    generateRegions() {
        this.board.regions = {};

        // Collect all domino halves
        const allHalves = [];
        this.board.slots.forEach(slot => {
            if (slot.orientation === 'horizontal') {
                allHalves.push({ slotId: slot.id, half: 'left' });
                allHalves.push({ slotId: slot.id, half: 'right' });
            } else {
                allHalves.push({ slotId: slot.id, half: 'top' });
                allHalves.push({ slotId: slot.id, half: 'bottom' });
            }
        });

        // Randomly assign 3-5 regions
        const numRegions = 3 + Math.floor(Math.random() * 3);
        const colors = ['#ffb3d9', '#d9b3ff', '#99e6e6', '#ffcc99', '#ffccff', '#ccffcc', '#ffffcc'];
        const conditions = ['sum', 'equal', 'less'];

        const shuffledHalves = [...allHalves].sort(() => Math.random() - 0.5);
        let halfIndex = 0;

        for (let i = 0; i < numRegions && halfIndex < shuffledHalves.length; i++) {
            const regionName = `region${i}`;
            const condition = conditions[Math.floor(Math.random() * conditions.length)];
            const color = colors[i % colors.length];

            // Decide region size - equal conditions need at least 2 cells
            let minSize = (condition === 'equal') ? 2 : 1;
            let maxSize = Math.min(3, shuffledHalves.length - halfIndex);

            // Skip if we can't satisfy minimum requirements
            if (maxSize < minSize) {
                continue;
            }

            const regionSize = minSize + Math.floor(Math.random() * (maxSize - minSize + 1));
            const cells = [];

            for (let j = 0; j < regionSize && halfIndex < shuffledHalves.length; j++) {
                cells.push(shuffledHalves[halfIndex++]);
            }

            let target = null;
            if (condition === 'sum') {
                target = Math.floor(Math.random() * (regionSize * 6)) + regionSize; // reasonable sum based on region size
            } else if (condition === 'less') {
                target = Math.floor(Math.random() * 8) + 3; // 3-10
            }

            this.board.regions[regionName] = {
                condition,
                target,
                color,
                cells,
                colorName: this.getColorName(color)
            };
        }

        // Assign remaining halves to a neutral region
        if (halfIndex < shuffledHalves.length) {
            const remainingCells = shuffledHalves.slice(halfIndex);
            this.board.regions.neutral = {
                condition: 'none',
                target: null,
                color: '#f0f0f0',
                cells: remainingCells,
                colorName: 'gray'
            };
        }
    }

    getColorName(hexColor) {
        const colorNames = {
            '#ffb3d9': 'pink',
            '#d9b3ff': 'purple',
            '#99e6e6': 'cyan',
            '#ffcc99': 'orange',
            '#ffccff': 'magenta',
            '#ccffcc': 'green',
            '#ffffcc': 'yellow',
            '#f0f0f0': 'gray'
        };
        return colorNames[hexColor] || 'unknown';
    }

    init() {
        this.renderBoard();
        this.renderDominoes();
        this.setupEventListeners();
        this.updateStatus();
    }

    renderBoard() {
        const gameBoard = document.getElementById('gameBoard');
        gameBoard.innerHTML = '';

        // Create dynamic grid
        const grid = document.createElement('div');
        grid.className = 'board-grid';
        grid.style.gridTemplateColumns = `repeat(${this.board.gridWidth}, 120px)`;
        grid.style.gridTemplateRows = `repeat(${this.board.gridHeight}, 120px)`;

        // Create empty cells for the entire grid
        for (let y = 0; y < this.board.gridHeight; y++) {
            for (let x = 0; x < this.board.gridWidth; x++) {
                const cell = document.createElement('div');
                cell.className = 'grid-cell';

                const slot = this.board.slots.find(s => s.x === x && s.y === y);
                if (slot) {
                    const slotElement = this.createSlotElement(slot);
                    cell.appendChild(slotElement);
                }

                grid.appendChild(cell);
            }
        }

        gameBoard.appendChild(grid);
        this.renderRegionMarkers();
    }

    createSlotElement(slot) {
        const slotDiv = document.createElement('div');
        slotDiv.className = `slot ${slot.orientation}`;
        slotDiv.dataset.slotId = slot.id;

        // Create two halves for the domino slot
        const firstHalf = document.createElement('div');
        firstHalf.className = `slot-half ${slot.orientation === 'horizontal' ? 'left' : 'top'}`;
        firstHalf.dataset.slotId = slot.id;
        firstHalf.dataset.half = slot.orientation === 'horizontal' ? 'left' : 'top';

        const secondHalf = document.createElement('div');
        secondHalf.className = `slot-half ${slot.orientation === 'horizontal' ? 'right' : 'bottom'}`;
        secondHalf.dataset.slotId = slot.id;
        secondHalf.dataset.half = slot.orientation === 'horizontal' ? 'right' : 'bottom';

        // Color each half based on region
        this.colorSlotHalf(firstHalf, slot.id, slot.orientation === 'horizontal' ? 'left' : 'top');
        this.colorSlotHalf(secondHalf, slot.id, slot.orientation === 'horizontal' ? 'right' : 'bottom');

        slotDiv.appendChild(firstHalf);
        slotDiv.appendChild(secondHalf);

        // Add drop listeners for drag and drop
        this.addDropListeners(slotDiv);

        // Add domino if present
        if (slot.domino) {
            const dominoElement = this.createDominoElement(slot.domino, true, slot.orientation);
            dominoElement.classList.add('placed');
            slotDiv.appendChild(dominoElement);
        }

        return slotDiv;
    }

    colorSlotHalf(halfElement, slotId, half) {
        // Find which region this slot half belongs to
        Object.keys(this.board.regions).forEach(regionName => {
            const region = this.board.regions[regionName];
            const belongsToRegion = region.cells.some(cell =>
                cell.slotId === slotId && cell.half === half
            );

            if (belongsToRegion) {
                halfElement.style.backgroundColor = region.color;
                halfElement.dataset.region = regionName;
            }
        });

        // Default background for unclaimed halves
        if (!halfElement.style.backgroundColor) {
            halfElement.style.backgroundColor = '#f0f0f0';
        }
    }

    renderRegionMarkers() {
        const gameBoard = document.getElementById('gameBoard');

        // Add diamond markers for each region
        Object.keys(this.board.regions).forEach((regionName, index) => {
            const region = this.board.regions[regionName];
            if (region.condition === 'none') return;

            const marker = document.createElement('div');
            marker.className = 'region-marker';

            let text = '';
            switch (region.condition) {
                case 'sum':
                    text = region.target.toString();
                    break;
                case 'equal':
                    text = '=';
                    break;
                case 'less':
                    text = '<' + region.target;
                    break;
            }

            const span = document.createElement('span');
            span.textContent = text;
            marker.appendChild(span);
            marker.style.backgroundColor = region.color;
            marker.dataset.region = regionName;

            // Position markers dynamically around the board
            const boardRect = gameBoard.getBoundingClientRect();
            const positions = [
                { top: '10px', left: '10px' },
                { top: '10px', right: '10px' },
                { bottom: '10px', left: '10px' },
                { bottom: '10px', right: '10px' },
                { top: '50%', left: '10px', transform: 'translateY(-50%)' },
                { top: '50%', right: '10px', transform: 'translateY(-50%)' }
            ];

            if (positions[index]) {
                marker.style.position = 'absolute';
                Object.assign(marker.style, positions[index]);
            }

            gameBoard.appendChild(marker);
        });
    }

    renderDominoes() {
        const dominoesContainer = document.getElementById('dominoes');
        dominoesContainer.innerHTML = '';

        this.dominoes.forEach((domino, index) => {
            if (!this.isDominoPlaced(domino)) {
                // If the domino hasn't been rotated yet, display it vertically to hide the solution
                let displayOrientation;
                if (!domino.hasBeenRotated) {
                    displayOrientation = 'vertical';
                } else {
                    displayOrientation = null; // Use domino's actual orientation
                }

                const dominoElement = this.createDominoElement(domino, false, displayOrientation);
                dominoElement.dataset.dominoIndex = index;
                dominoesContainer.appendChild(dominoElement);
            }
        });
    }

    createDominoElement(domino, isPlaced, forceOrientation = null) {
        // Use the domino's current orientation unless overridden
        const orientation = forceOrientation || domino.getOrientation();

        const dominoDiv = document.createElement('div');
        dominoDiv.className = `domino ${orientation}`;

        const values = domino.getValues();
        const firstDiv = document.createElement('div');
        firstDiv.className = `domino-half ${orientation === 'horizontal' ? 'left' : 'top'}`;
        firstDiv.innerHTML = this.createDots(values[0]);

        const secondDiv = document.createElement('div');
        secondDiv.className = `domino-half ${orientation === 'horizontal' ? 'right' : 'bottom'}`;
        secondDiv.innerHTML = this.createDots(values[1]);

        dominoDiv.appendChild(firstDiv);
        dominoDiv.appendChild(secondDiv);

        if (!isPlaced) {
            dominoDiv.classList.add('clickable');
            // Make dominoes draggable
            dominoDiv.draggable = true;
            this.addDragListeners(dominoDiv);
            this.addTouchListeners(dominoDiv);
        }

        return dominoDiv;
    }

    createDots(number) {
        const patterns = {
            1: [4],
            2: [0, 8],
            3: [0, 4, 8],
            4: [0, 2, 6, 8],
            5: [0, 2, 4, 6, 8],
            6: [0, 2, 3, 5, 6, 8]
        };

        let dotsHtml = '';
        for (let i = 0; i < 9; i++) {
            const hasDot = patterns[number] && patterns[number].includes(i);
            dotsHtml += `<div class="dot ${hasDot ? 'visible' : ''}"></div>`;
        }
        return dotsHtml;
    }

    isDominoPlaced(domino) {
        return this.board.slots.some(slot => slot.domino === domino);
    }

    setupEventListeners() {
        // Domino click to rotate (only if not dragging)
        document.getElementById('dominoes').addEventListener('click', (e) => {
            const dominoElement = e.target.closest('.domino');
            if (dominoElement && dominoElement.classList.contains('clickable') && !this.isDragging) {
                const index = parseInt(dominoElement.dataset.dominoIndex);
                this.dominoes[index].rotate();
                this.renderDominoes();
            }
        });

        // Slot click to place domino
        document.getElementById('gameBoard').addEventListener('click', (e) => {
            const slotElement = e.target.closest('.slot');
            if (slotElement) {
                const slotId = parseInt(slotElement.dataset.slotId);
                this.handleSlotClick(slotId);
            }
        });

        // Domino selection for placement
        document.getElementById('dominoes').addEventListener('click', (e) => {
            const dominoElement = e.target.closest('.domino');
            if (dominoElement && dominoElement.classList.contains('clickable')) {
                // Remove previous selection
                document.querySelectorAll('.domino.selected').forEach(el => el.classList.remove('selected'));

                // Select this domino
                dominoElement.classList.add('selected');
                this.selectedDomino = parseInt(dominoElement.dataset.dominoIndex);
            }
        });

        // Reset button
        document.getElementById('resetBtn').addEventListener('click', () => {
            this.resetGame();
        });

        // New game button
        document.getElementById('newGameBtn').addEventListener('click', () => {
            this.newGame();
        });
    }

    handleSlotClick(slotId) {
        const slot = this.board.slots[slotId];

        if (slot.domino) {
            // Remove domino from slot
            slot.domino = null;
            this.selectedDomino = null;
            this.renderBoard();
            this.renderDominoes();
            this.updateStatus();
        } else if (this.selectedDomino !== null) {
            // Place selected domino in slot
            const domino = this.dominoes[this.selectedDomino];

            // Check if domino orientation matches slot orientation
            if (domino.getOrientation() === slot.orientation) {
                slot.domino = domino;
                this.selectedDomino = null;

                // Remove selection
                document.querySelectorAll('.domino.selected').forEach(el => el.classList.remove('selected'));

                this.renderBoard();
                this.renderDominoes();
                this.updateStatus();
                this.checkWinCondition();
            } else {
                this.updateStatus(`❌ Domino orientation doesn't match slot! Rotate the domino to ${slot.orientation}.`);
            }
        }
    }

    resetGame() {
        this.board.slots.forEach(slot => slot.domino = null);
        this.dominoes.forEach(domino => {
            domino.rotation = 0;
            domino.hasBeenRotated = false;
        });
        this.selectedDomino = null;

        this.renderBoard();
        this.renderDominoes();
        this.updateStatus();
    }

    newGame() {
        this.generateNewPuzzle();
        this.renderBoard();
        this.renderDominoes();
        this.updateStatus();
    }

    updateStatus(message = null) {
        const statusElement = document.getElementById('status');
        if (message) {
            statusElement.textContent = message;
            setTimeout(() => {
                statusElement.textContent = 'Place all dominoes to complete the puzzle!';
            }, 3000);
        } else {
            const placedCount = this.board.slots.filter(slot => slot.domino !== null).length;
            const totalSlots = this.board.slots.length;
            statusElement.textContent = `${placedCount}/${totalSlots} dominoes placed. ${this.selectedDomino !== null ? 'Click a slot to place selected domino.' : 'Select a domino to place.'}`;
        }
    }

    checkWinCondition() {
        // Check if all slots are filled
        const allFilled = this.board.slots.every(slot => slot.domino !== null);
        if (!allFilled) return false;

        // Check each region's condition
        const regionResults = {};

        Object.keys(this.board.regions).forEach(regionName => {
            const region = this.board.regions[regionName];
            if (region.condition === 'none') {
                regionResults[regionName] = { met: true };
                return;
            }

            const values = [];

            // Collect values from all cells in this region
            region.cells.forEach(cell => {
                const slot = this.board.slots[cell.slotId];
                if (slot && slot.domino) {
                    const dominoValues = slot.domino.getValues();
                    if (slot.orientation === 'horizontal') {
                        if (cell.half === 'left') values.push(dominoValues[0]);
                        if (cell.half === 'right') values.push(dominoValues[1]);
                    } else {
                        if (cell.half === 'top') values.push(dominoValues[0]);
                        if (cell.half === 'bottom') values.push(dominoValues[1]);
                    }
                }
            });

            const sum = values.reduce((a, b) => a + b, 0);
            const allEqual = values.length > 0 && values.every(v => v === values[0]);

            let conditionMet = false;
            switch (region.condition) {
                case 'sum':
                    conditionMet = sum === region.target;
                    break;
                case 'equal':
                    conditionMet = allEqual;
                    break;
                case 'less':
                    conditionMet = sum < region.target;
                    break;
            }

            regionResults[regionName] = {
                met: conditionMet,
                values: values,
                sum: sum,
                condition: region.condition,
                target: region.target
            };
        });

        // Check if all conditions are met
        const allConditionsMet = Object.values(regionResults).every(result => result.met);

        if (allConditionsMet) {
            this.updateStatus('🎉 Congratulations! You solved the puzzle!');
            return true;
        } else {
            let failedRegions = Object.keys(regionResults)
                .filter(region => !regionResults[region].met)
                .map(region => {
                    const regionData = this.board.regions[region];
                    return regionData.colorName || 'unknown';
                })
                .join(', ');
            this.updateStatus(`❌ Failed conditions: ${failedRegions} regions`);

            // Add visual feedback to failing regions
            this.highlightFailedRegions(regionResults);
            return false;
        }
    }

    highlightFailedRegions(regionResults) {
        // Remove previous highlighting
        document.querySelectorAll('.slot-half').forEach(half => {
            half.classList.remove('condition-failed', 'condition-met');
        });

        // Add highlighting based on results
        Object.keys(regionResults).forEach(regionName => {
            const result = regionResults[regionName];
            const region = this.board.regions[regionName];

            if (!region || region.condition === 'none') return;

            const className = result.met ? 'condition-met' : 'condition-failed';

            region.cells.forEach(cell => {
                const halfElement = document.querySelector(
                    `[data-slot-id="${cell.slotId}"][data-half="${cell.half}"]`
                );
                if (halfElement) {
                    halfElement.classList.add(className);
                }
            });
        });

        // Remove highlighting after 3 seconds
        setTimeout(() => {
            document.querySelectorAll('.slot-half').forEach(half => {
                half.classList.remove('condition-failed', 'condition-met');
            });
        }, 3000);
    }

    addDragListeners(dominoElement) {
        dominoElement.addEventListener('dragstart', (e) => {
            const dominoIndex = parseInt(dominoElement.dataset.dominoIndex);
            e.dataTransfer.setData('text/plain', dominoIndex.toString());
            dominoElement.classList.add('dragging');

            // Store the dragged domino index and set dragging state
            this.draggedDomino = dominoIndex;
            this.isDragging = true;

            // Add drag image effect
            e.dataTransfer.effectAllowed = 'move';
        });

        dominoElement.addEventListener('dragend', (e) => {
            dominoElement.classList.remove('dragging');
            this.draggedDomino = null;
            this.isDragging = false;

            // Remove drop zone highlights
            document.querySelectorAll('.slot').forEach(slot => {
                slot.classList.remove('drop-zone-valid', 'drop-zone-invalid');
            });
        });
    }

    addTouchListeners(dominoElement) {
        let touchStartTime = 0;
        let touchMoved = false;
        let startX = 0;
        let startY = 0;

        dominoElement.addEventListener('touchstart', (e) => {
            touchStartTime = Date.now();
            touchMoved = false;
            const touch = e.touches[0];
            startX = touch.clientX;
            startY = touch.clientY;

            // Prevent scrolling while touching domino
            e.preventDefault();
        }, { passive: false });

        dominoElement.addEventListener('touchmove', (e) => {
            const touch = e.touches[0];
            const deltaX = Math.abs(touch.clientX - startX);
            const deltaY = Math.abs(touch.clientY - startY);

            // If moved more than 10px, it's a drag
            if (deltaX > 10 || deltaY > 10) {
                touchMoved = true;

                // Start drag operation
                if (!this.isDragging) {
                    const dominoIndex = parseInt(dominoElement.dataset.dominoIndex);
                    this.startTouchDrag(dominoIndex, dominoElement);
                }

                // Update drag position
                this.updateTouchDrag(touch.clientX, touch.clientY);
            }

            e.preventDefault();
        }, { passive: false });

        dominoElement.addEventListener('touchend', (e) => {
            if (this.isDragging) {
                // Handle drop
                const touch = e.changedTouches[0];
                this.handleTouchDrop(touch.clientX, touch.clientY);
            } else if (!touchMoved && Date.now() - touchStartTime < 300) {
                // Short tap without movement - rotate domino
                const dominoIndex = parseInt(dominoElement.dataset.dominoIndex);
                this.dominoes[dominoIndex].rotate();
                this.renderDominoes();
            }

            e.preventDefault();
        }, { passive: false });
    }

    startTouchDrag(dominoIndex, dominoElement) {
        this.draggedDomino = dominoIndex;
        this.isDragging = true;
        dominoElement.classList.add('dragging');

        // Create a visual clone for dragging
        this.dragClone = dominoElement.cloneNode(true);
        this.dragClone.classList.add('drag-clone');
        this.dragClone.style.position = 'fixed';
        this.dragClone.style.pointerEvents = 'none';
        this.dragClone.style.zIndex = '1000';
        document.body.appendChild(this.dragClone);

        // Highlight valid drop zones
        this.updateDropZones();
    }

    updateTouchDrag(x, y) {
        if (this.dragClone) {
            this.dragClone.style.left = (x - 30) + 'px';
            this.dragClone.style.top = (y - 30) + 'px';
        }
    }

    handleTouchDrop(x, y) {
        // Find the element under the touch point
        const elementBelow = document.elementFromPoint(x, y);
        const slotElement = elementBelow ? elementBelow.closest('.slot') : null;

        if (slotElement && this.draggedDomino !== null) {
            const slotId = parseInt(slotElement.dataset.slotId);
            this.handleDominoDrop(this.draggedDomino, slotId);
        }

        // Clean up drag state
        this.endTouchDrag();
    }

    endTouchDrag() {
        if (this.dragClone) {
            document.body.removeChild(this.dragClone);
            this.dragClone = null;
        }

        document.querySelectorAll('.domino.dragging').forEach(el => el.classList.remove('dragging'));
        document.querySelectorAll('.slot').forEach(slot => {
            slot.classList.remove('drop-zone-valid', 'drop-zone-invalid');
        });

        this.draggedDomino = null;
        this.isDragging = false;
    }

    updateDropZones() {
        if (this.draggedDomino === null) return;

        const domino = this.dominoes[this.draggedDomino];
        document.querySelectorAll('.slot').forEach(slot => {
            const slotId = parseInt(slot.dataset.slotId);
            const slotData = this.board.slots[slotId];

            if (slotData.domino === null && domino.getOrientation() === slotData.orientation) {
                slot.classList.add('drop-zone-valid');
                slot.classList.remove('drop-zone-invalid');
            } else {
                slot.classList.add('drop-zone-invalid');
                slot.classList.remove('drop-zone-valid');
            }
        });
    }

    addDropListeners(slotElement) {
        slotElement.addEventListener('dragover', (e) => {
            e.preventDefault(); // Allow drop

            if (this.draggedDomino !== null) {
                const domino = this.dominoes[this.draggedDomino];
                const slotId = parseInt(slotElement.dataset.slotId);
                const slot = this.board.slots[slotId];

                // Check if domino can be placed here
                if (slot.domino === null && domino.getOrientation() === slot.orientation) {
                    slotElement.classList.add('drop-zone-valid');
                    slotElement.classList.remove('drop-zone-invalid');
                } else {
                    slotElement.classList.add('drop-zone-invalid');
                    slotElement.classList.remove('drop-zone-valid');
                }
            }
        });

        slotElement.addEventListener('dragleave', (e) => {
            slotElement.classList.remove('drop-zone-valid', 'drop-zone-invalid');
        });

        slotElement.addEventListener('drop', (e) => {
            e.preventDefault();

            if (this.draggedDomino !== null) {
                const slotId = parseInt(slotElement.dataset.slotId);
                this.handleDominoDrop(this.draggedDomino, slotId);
            }

            slotElement.classList.remove('drop-zone-valid', 'drop-zone-invalid');
        });
    }

    handleDominoDrop(dominoIndex, slotId) {
        const domino = this.dominoes[dominoIndex];
        const slot = this.board.slots[slotId];

        // Check if slot is empty and orientations match
        if (slot.domino === null && domino.getOrientation() === slot.orientation) {
            slot.domino = domino;
            this.selectedDomino = null;

            // Remove any previous selections
            document.querySelectorAll('.domino.selected').forEach(el => el.classList.remove('selected'));

            this.renderBoard();
            this.renderDominoes();
            this.updateStatus();
            this.checkWinCondition();
        } else if (slot.domino !== null) {
            this.updateStatus('❌ Slot is already occupied!');
        } else {
            this.updateStatus(`❌ Domino orientation doesn't match slot! Rotate the domino to ${slot.orientation}.`);
        }
    }

    isPuzzleSolvable() {
        // Use backtracking to check if there's at least one valid solution
        const assignments = new Array(this.board.slots.length).fill(null);
        const usedDominoes = new Set();

        return this.solvePuzzleRecursive(0, assignments, usedDominoes);
    }

    solvePuzzleRecursive(slotIndex, assignments, usedDominoes) {
        // Base case: all slots filled
        if (slotIndex >= this.board.slots.length) {
            return this.checkAllConditions(assignments);
        }

        const slot = this.board.slots[slotIndex];

        // Try each available domino in each rotation
        for (let dominoIndex = 0; dominoIndex < this.dominoes.length; dominoIndex++) {
            if (usedDominoes.has(dominoIndex)) continue;

            const domino = this.dominoes[dominoIndex];

            // Try all 4 rotations, but only ones that match the slot orientation
            for (let rotation = 0; rotation < 4; rotation++) {
                domino.rotation = rotation;

                // Check if this rotation matches the slot's required orientation
                if (domino.getOrientation() !== slot.orientation) {
                    continue;
                }

                assignments[slotIndex] = dominoIndex;
                usedDominoes.add(dominoIndex);

                // Recursively try to solve the rest
                if (this.solvePuzzleRecursive(slotIndex + 1, assignments, usedDominoes)) {
                    return true;
                }

                // Backtrack
                assignments[slotIndex] = null;
                usedDominoes.delete(dominoIndex);
            }
        }

        return false;
    }

    checkAllConditions(assignments) {
        // Check if all region conditions are satisfied with current assignments
        for (const regionName of Object.keys(this.board.regions)) {
            const region = this.board.regions[regionName];
            if (region.condition === 'none') continue;

            const values = [];

            // Collect values from all cells in this region
            region.cells.forEach(cell => {
                const slot = this.board.slots[cell.slotId];
                const dominoIndex = assignments[cell.slotId];

                if (dominoIndex !== null) {
                    const domino = this.dominoes[dominoIndex];
                    const dominoValues = domino.getValues();

                    if (slot.orientation === 'horizontal') {
                        if (cell.half === 'left') values.push(dominoValues[0]);
                        if (cell.half === 'right') values.push(dominoValues[1]);
                    } else {
                        if (cell.half === 'top') values.push(dominoValues[0]);
                        if (cell.half === 'bottom') values.push(dominoValues[1]);
                    }
                }
            });

            // Check condition
            const sum = values.reduce((a, b) => a + b, 0);
            const allEqual = values.length > 0 && values.every(v => v === values[0]);

            let conditionMet = false;
            switch (region.condition) {
                case 'sum':
                    conditionMet = sum === region.target;
                    break;
                case 'equal':
                    conditionMet = allEqual;
                    break;
                case 'less':
                    conditionMet = sum < region.target;
                    break;
            }

            if (!conditionMet) {
                return false;
            }
        }

        return true;
    }

    createFallbackPuzzle() {
        // Create a simple, guaranteed solvable puzzle
        this.dominoes = [
            new Domino(3, 3),
            new Domino(2, 4),
            new Domino(1, 5),
            new Domino(6, 1)
        ];

        // Simple cross layout
        this.board.slots = [
            { id: 0, x: 1, y: 0, orientation: 'vertical', domino: null },
            { id: 1, x: 0, y: 1, orientation: 'horizontal', domino: null },
            { id: 2, x: 1, y: 1, orientation: 'horizontal', domino: null },
            { id: 3, x: 1, y: 2, orientation: 'vertical', domino: null }
        ];

        this.board.gridWidth = 2;
        this.board.gridHeight = 3;

        // Simple regions
        this.board.regions = {
            region0: {
                condition: 'sum',
                target: 6,
                color: '#ffb3d9',
                cells: [{ slotId: 0, half: 'top' }, { slotId: 0, half: 'bottom' }],
                colorName: 'pink'
            },
            region1: {
                condition: 'equal',
                target: null,
                color: '#d9b3ff',
                cells: [{ slotId: 1, half: 'left' }, { slotId: 1, half: 'right' }],
                colorName: 'purple'
            },
            neutral: {
                condition: 'none',
                target: null,
                color: '#f0f0f0',
                cells: [
                    { slotId: 2, half: 'left' },
                    { slotId: 2, half: 'right' },
                    { slotId: 3, half: 'top' },
                    { slotId: 3, half: 'bottom' }
                ],
                colorName: 'gray'
            }
        };
    }
}

// Initialize the game when the page loads
document.addEventListener('DOMContentLoaded', () => {
    new PipsGame();
});