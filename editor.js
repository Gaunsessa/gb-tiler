// ============================================
// GB Tiler - GameBoy/GameBoy Color Tilemap Editor
// ============================================

// Constants
const TILE_SIZE = 8;          // 8x8 pixels per tile
const COLORS_PER_PALETTE = 4; // GB uses 2-bit color (4 colors)

// Preset Palettes
const PALETTE_PRESETS = {
    'gb-green': ['#9bbc0f', '#8bac0f', '#306230', '#0f380f'],
    'gb-grey': ['#ffffff', '#aaaaaa', '#555555', '#000000'],
    'gb-pocket': ['#c4cfa1', '#8b956d', '#4d533c', '#1f1f1f'],
};

// ============================================
// Data Classes
// ============================================

class Tile {
    constructor() {
        // 8x8 grid, each cell holds a color index (0-3)
        this.pixels = new Array(TILE_SIZE * TILE_SIZE).fill(0);
    }

    getPixel(x, y) {
        if (x < 0 || x >= TILE_SIZE || y < 0 || y >= TILE_SIZE) return 0;
        return this.pixels[y * TILE_SIZE + x];
    }

    setPixel(x, y, colorIndex) {
        if (x < 0 || x >= TILE_SIZE || y < 0 || y >= TILE_SIZE) return;
        this.pixels[y * TILE_SIZE + x] = colorIndex % COLORS_PER_PALETTE;
    }

    clear() {
        this.pixels.fill(0);
    }

    clone() {
        const newTile = new Tile();
        newTile.pixels = [...this.pixels];
        return newTile;
    }

    flipHorizontal() {
        const newPixels = new Array(TILE_SIZE * TILE_SIZE);
        for (let y = 0; y < TILE_SIZE; y++) {
            for (let x = 0; x < TILE_SIZE; x++) {
                newPixels[y * TILE_SIZE + x] = this.pixels[y * TILE_SIZE + (TILE_SIZE - 1 - x)];
            }
        }
        this.pixels = newPixels;
    }

    flipVertical() {
        const newPixels = new Array(TILE_SIZE * TILE_SIZE);
        for (let y = 0; y < TILE_SIZE; y++) {
            for (let x = 0; x < TILE_SIZE; x++) {
                newPixels[y * TILE_SIZE + x] = this.pixels[(TILE_SIZE - 1 - y) * TILE_SIZE + x];
            }
        }
        this.pixels = newPixels;
    }

    rotate90() {
        const newPixels = new Array(TILE_SIZE * TILE_SIZE);
        for (let y = 0; y < TILE_SIZE; y++) {
            for (let x = 0; x < TILE_SIZE; x++) {
                newPixels[x * TILE_SIZE + (TILE_SIZE - 1 - y)] = this.pixels[y * TILE_SIZE + x];
            }
        }
        this.pixels = newPixels;
    }

    toJSON() {
        return { pixels: [...this.pixels] };
    }

    static fromJSON(data) {
        const tile = new Tile();
        tile.pixels = data.pixels || new Array(TILE_SIZE * TILE_SIZE).fill(0);
        return tile;
    }
}

class Palette {
    constructor(name = 'Palette', colors = null) {
        this.name = name;
        this.colors = colors || [...PALETTE_PRESETS['gb-green']];
    }

    getColor(index) {
        return this.colors[index % COLORS_PER_PALETTE];
    }

    setColor(index, color) {
        this.colors[index % COLORS_PER_PALETTE] = color;
    }

    applyPreset(presetName) {
        if (PALETTE_PRESETS[presetName]) {
            this.colors = [...PALETTE_PRESETS[presetName]];
        }
    }

    clone() {
        return new Palette(this.name + ' Copy', [...this.colors]);
    }

    toJSON() {
        return { name: this.name, colors: [...this.colors] };
    }

    static fromJSON(data) {
        return new Palette(data.name, data.colors);
    }
}

class Tilemap {
    constructor(width = 20, height = 18) {
        this.width = width;
        this.height = height;
        // Each cell stores tile index (-1 = empty)
        this.data = new Array(width * height).fill(-1);
        // For GBC: each cell can also have a palette index
        this.paletteData = new Array(width * height).fill(0);
    }

    getTile(x, y) {
        if (x < 0 || x >= this.width || y < 0 || y >= this.height) return -1;
        return this.data[y * this.width + x];
    }

    setTile(x, y, tileIndex) {
        if (x < 0 || x >= this.width || y < 0 || y >= this.height) return;
        this.data[y * this.width + x] = tileIndex;
    }

    getPalette(x, y) {
        if (x < 0 || x >= this.width || y < 0 || y >= this.height) return 0;
        return this.paletteData[y * this.width + x];
    }

    setPalette(x, y, paletteIndex) {
        if (x < 0 || x >= this.width || y < 0 || y >= this.height) return;
        this.paletteData[y * this.width + x] = paletteIndex;
    }

    resize(newWidth, newHeight) {
        const newData = new Array(newWidth * newHeight).fill(-1);
        const newPaletteData = new Array(newWidth * newHeight).fill(0);

        const copyWidth = Math.min(this.width, newWidth);
        const copyHeight = Math.min(this.height, newHeight);

        for (let y = 0; y < copyHeight; y++) {
            for (let x = 0; x < copyWidth; x++) {
                newData[y * newWidth + x] = this.data[y * this.width + x];
                newPaletteData[y * newWidth + x] = this.paletteData[y * this.width + x];
            }
        }

        this.width = newWidth;
        this.height = newHeight;
        this.data = newData;
        this.paletteData = newPaletteData;
    }

    clear() {
        this.data.fill(-1);
        this.paletteData.fill(0);
    }

    toJSON() {
        return {
            width: this.width,
            height: this.height,
            data: [...this.data],
            paletteData: [...this.paletteData]
        };
    }

    static fromJSON(data) {
        const map = new Tilemap(data.width, data.height);
        map.data = data.data || new Array(data.width * data.height).fill(-1);
        map.paletteData = data.paletteData || new Array(data.width * data.height).fill(0);
        return map;
    }
}

class Project {
    constructor() {
        this.mode = 'gb'; // 'gb' or 'gbc'
        this.tiles = [new Tile()];
        this.palettes = [new Palette('Default')];
        this.tilemap = new Tilemap();
    }

    toJSON() {
        return {
            version: 1,
            mode: this.mode,
            tiles: this.tiles.map(t => t.toJSON()),
            palettes: this.palettes.map(p => p.toJSON()),
            tilemap: this.tilemap.toJSON()
        };
    }

    static fromJSON(data) {
        const project = new Project();
        project.mode = data.mode || 'gb';
        project.tiles = (data.tiles || []).map(t => Tile.fromJSON(t));
        project.palettes = (data.palettes || []).map(p => Palette.fromJSON(p));
        project.tilemap = Tilemap.fromJSON(data.tilemap || { width: 20, height: 18 });

        if (project.tiles.length === 0) project.tiles.push(new Tile());
        if (project.palettes.length === 0) project.palettes.push(new Palette('Default'));

        return project;
    }
}

// ============================================
// Main Editor Application
// ============================================

class GBTiler {
    constructor() {
        this.project = new Project();
        this.currentTileIndex = 0;
        this.currentPaletteIndex = 0;
        this.currentColorIndex = 0;
        this.tileTool = 'pencil'; // 'pencil', 'fill'
        this.mapTool = 'place';   // 'place', 'erase', 'pick'
        this.showGrid = true;
        this.isDrawing = false;

        this.initElements();
        this.initEventListeners();
        this.loadFromLocalStorage();
        this.render();
    }

    initElements() {
        // Canvases
        this.tileEditorCanvas = document.getElementById('tile-editor');
        this.tileEditorCtx = this.tileEditorCanvas.getContext('2d');
        this.tilemapCanvas = document.getElementById('tilemap-editor');
        this.tilemapCtx = this.tilemapCanvas.getContext('2d');
        this.tileBankCanvas = document.getElementById('tile-bank');
        this.tileBankCtx = this.tileBankCanvas.getContext('2d');

        // Controls
        this.modeSelect = document.getElementById('mode-select');
        this.mapWidthInput = document.getElementById('map-width');
        this.mapHeightInput = document.getElementById('map-height');
        this.showGridCheckbox = document.getElementById('show-grid');
        this.paletteSelect = document.getElementById('palette-select');
        this.paletteColorsDiv = document.getElementById('palette-colors');
        this.colorInput = document.getElementById('color-input');

        // Status
        this.statusPos = document.getElementById('status-pos');
        this.statusMode = document.getElementById('status-mode');
        this.statusInfo = document.getElementById('status-info');

        // Modal
        this.exportModal = document.getElementById('export-modal');
    }

    initEventListeners() {
        // Tile Editor
        this.tileEditorCanvas.addEventListener('mousedown', e => this.onTileEditorMouseDown(e));
        this.tileEditorCanvas.addEventListener('mousemove', e => this.onTileEditorMouseMove(e));
        this.tileEditorCanvas.addEventListener('mouseup', () => this.isDrawing = false);
        this.tileEditorCanvas.addEventListener('mouseleave', () => this.isDrawing = false);
        this.tileEditorCanvas.addEventListener('contextmenu', e => e.preventDefault());

        // Tilemap Editor
        this.tilemapCanvas.addEventListener('mousedown', e => this.onTilemapMouseDown(e));
        this.tilemapCanvas.addEventListener('mousemove', e => this.onTilemapMouseMove(e));
        this.tilemapCanvas.addEventListener('mouseup', () => this.isDrawing = false);
        this.tilemapCanvas.addEventListener('mouseleave', () => this.isDrawing = false);
        this.tilemapCanvas.addEventListener('contextmenu', e => e.preventDefault());

        // Tile Bank
        this.tileBankCanvas.addEventListener('click', e => this.onTileBankClick(e));

        // Tile Tools
        document.getElementById('tool-pencil').addEventListener('click', () => this.setTileTool('pencil'));
        document.getElementById('tool-fill').addEventListener('click', () => this.setTileTool('fill'));
        document.getElementById('tool-clear').addEventListener('click', () => this.clearCurrentTile());

        // Tile Actions
        document.getElementById('btn-flip-h').addEventListener('click', () => this.flipCurrentTileH());
        document.getElementById('btn-flip-v').addEventListener('click', () => this.flipCurrentTileV());
        document.getElementById('btn-rotate').addEventListener('click', () => this.rotateCurrentTile());

        // Map Tools
        document.getElementById('map-tool-place').addEventListener('click', () => this.setMapTool('place'));
        document.getElementById('map-tool-erase').addEventListener('click', () => this.setMapTool('erase'));
        document.getElementById('map-tool-pick').addEventListener('click', () => this.setMapTool('pick'));
        document.getElementById('btn-clear-map').addEventListener('click', () => this.clearTilemap());

        // Tile Bank
        document.getElementById('btn-add-tile').addEventListener('click', () => this.addTile());
        document.getElementById('btn-delete-tile').addEventListener('click', () => this.deleteTile());

        // Palette
        document.getElementById('btn-add-palette').addEventListener('click', () => this.addPalette());
        document.getElementById('btn-delete-palette').addEventListener('click', () => this.deletePalette());
        this.paletteSelect.addEventListener('change', e => this.selectPalette(parseInt(e.target.value)));
        this.colorInput.addEventListener('input', e => this.updateCurrentColor(e.target.value));

        // Preset buttons
        document.querySelectorAll('.preset-btn').forEach(btn => {
            btn.addEventListener('click', () => this.applyPreset(btn.dataset.preset));
        });

        // Header controls
        this.modeSelect.addEventListener('change', e => this.setMode(e.target.value));
        document.getElementById('btn-new').addEventListener('click', () => this.newProject());
        document.getElementById('btn-save').addEventListener('click', () => this.saveProject());
        document.getElementById('btn-load').addEventListener('click', () => document.getElementById('file-input').click());
        document.getElementById('file-input').addEventListener('change', e => this.loadProject(e));
        document.getElementById('btn-export').addEventListener('click', () => this.showExportModal());

        // Map controls
        document.getElementById('btn-resize-map').addEventListener('click', () => this.resizeTilemap());
        this.showGridCheckbox.addEventListener('change', e => {
            this.showGrid = e.target.checked;
            this.renderTilemap();
        });

        // Export modal
        document.getElementById('btn-export-confirm').addEventListener('click', () => this.doExport());
        document.getElementById('btn-export-cancel').addEventListener('click', () => this.hideExportModal());

        // Keyboard shortcuts
        document.addEventListener('keydown', e => this.onKeyDown(e));

        // Auto-save
        setInterval(() => this.saveToLocalStorage(), 30000);
    }

    // ============================================
    // Tile Editor
    // ============================================

    getTileEditorPos(e) {
        const rect = this.tileEditorCanvas.getBoundingClientRect();
        const scaleX = this.tileEditorCanvas.width / rect.width;
        const scaleY = this.tileEditorCanvas.height / rect.height;
        const x = Math.floor((e.clientX - rect.left) * scaleX / (this.tileEditorCanvas.width / TILE_SIZE));
        const y = Math.floor((e.clientY - rect.top) * scaleY / (this.tileEditorCanvas.height / TILE_SIZE));
        return { x: Math.max(0, Math.min(TILE_SIZE - 1, x)), y: Math.max(0, Math.min(TILE_SIZE - 1, y)) };
    }

    onTileEditorMouseDown(e) {
        e.preventDefault();
        this.isDrawing = true;
        const pos = this.getTileEditorPos(e);
        const colorIndex = e.button === 2 ? 0 : this.currentColorIndex;

        if (this.tileTool === 'fill') {
            this.floodFill(pos.x, pos.y, colorIndex);
        } else {
            this.drawPixel(pos.x, pos.y, colorIndex);
        }
    }

    onTileEditorMouseMove(e) {
        const pos = this.getTileEditorPos(e);
        this.statusPos.textContent = `Position: ${pos.x}, ${pos.y}`;

        if (this.isDrawing && this.tileTool === 'pencil') {
            const colorIndex = e.buttons === 2 ? 0 : this.currentColorIndex;
            this.drawPixel(pos.x, pos.y, colorIndex);
        }
    }

    drawPixel(x, y, colorIndex) {
        const tile = this.project.tiles[this.currentTileIndex];
        if (tile) {
            tile.setPixel(x, y, colorIndex);
            this.render();
        }
    }

    floodFill(x, y, newColor) {
        const tile = this.project.tiles[this.currentTileIndex];
        if (!tile) return;

        const oldColor = tile.getPixel(x, y);
        if (oldColor === newColor) return;

        const stack = [{ x, y }];
        const visited = new Set();

        while (stack.length > 0) {
            const { x: cx, y: cy } = stack.pop();
            const key = `${cx},${cy}`;

            if (visited.has(key)) continue;
            if (cx < 0 || cx >= TILE_SIZE || cy < 0 || cy >= TILE_SIZE) continue;
            if (tile.getPixel(cx, cy) !== oldColor) continue;

            visited.add(key);
            tile.setPixel(cx, cy, newColor);

            stack.push({ x: cx + 1, y: cy });
            stack.push({ x: cx - 1, y: cy });
            stack.push({ x: cx, y: cy + 1 });
            stack.push({ x: cx, y: cy - 1 });
        }

        this.render();
    }

    setTileTool(tool) {
        this.tileTool = tool;
        document.querySelectorAll('.tile-tools .tool-btn').forEach(btn => btn.classList.remove('active'));
        document.getElementById(`tool-${tool}`).classList.add('active');
    }

    clearCurrentTile() {
        const tile = this.project.tiles[this.currentTileIndex];
        if (tile) {
            tile.clear();
            this.render();
        }
    }

    flipCurrentTileH() {
        const tile = this.project.tiles[this.currentTileIndex];
        if (tile) {
            tile.flipHorizontal();
            this.render();
        }
    }

    flipCurrentTileV() {
        const tile = this.project.tiles[this.currentTileIndex];
        if (tile) {
            tile.flipVertical();
            this.render();
        }
    }

    rotateCurrentTile() {
        const tile = this.project.tiles[this.currentTileIndex];
        if (tile) {
            tile.rotate90();
            this.render();
        }
    }

    // ============================================
    // Tilemap Editor
    // ============================================

    getTilemapPos(e) {
        const rect = this.tilemapCanvas.getBoundingClientRect();
        const scaleX = this.tilemapCanvas.width / rect.width;
        const scaleY = this.tilemapCanvas.height / rect.height;
        const tileDisplaySize = TILE_SIZE * 2;
        const x = Math.floor((e.clientX - rect.left) * scaleX / tileDisplaySize);
        const y = Math.floor((e.clientY - rect.top) * scaleY / tileDisplaySize);
        return {
            x: Math.max(0, Math.min(this.project.tilemap.width - 1, x)),
            y: Math.max(0, Math.min(this.project.tilemap.height - 1, y))
        };
    }

    onTilemapMouseDown(e) {
        e.preventDefault();
        this.isDrawing = true;
        const pos = this.getTilemapPos(e);
        this.handleTilemapAction(pos, e.button === 2);
    }

    onTilemapMouseMove(e) {
        const pos = this.getTilemapPos(e);
        this.statusPos.textContent = `Map: ${pos.x}, ${pos.y}`;

        if (this.isDrawing) {
            this.handleTilemapAction(pos, e.buttons === 2);
        }
    }

    handleTilemapAction(pos, isRightClick) {
        if (isRightClick || this.mapTool === 'erase') {
            this.project.tilemap.setTile(pos.x, pos.y, -1);
            this.renderTilemap();
        } else if (this.mapTool === 'place') {
            this.project.tilemap.setTile(pos.x, pos.y, this.currentTileIndex);
            this.project.tilemap.setPalette(pos.x, pos.y, this.currentPaletteIndex);
            this.renderTilemap();
        } else if (this.mapTool === 'pick') {
            const tileIndex = this.project.tilemap.getTile(pos.x, pos.y);
            if (tileIndex >= 0 && tileIndex < this.project.tiles.length) {
                this.selectTile(tileIndex);
            }
        }
    }

    setMapTool(tool) {
        this.mapTool = tool;
        document.querySelectorAll('.tilemap-tools .tool-btn').forEach(btn => btn.classList.remove('active'));
        document.getElementById(`map-tool-${tool}`).classList.add('active');
    }

    clearTilemap() {
        if (confirm('Clear the entire tilemap?')) {
            this.project.tilemap.clear();
            this.renderTilemap();
        }
    }

    resizeTilemap() {
        const newWidth = parseInt(this.mapWidthInput.value) || 20;
        const newHeight = parseInt(this.mapHeightInput.value) || 18;
        this.project.tilemap.resize(newWidth, newHeight);
        this.renderTilemap();
    }

    // ============================================
    // Tile Bank
    // ============================================

    onTileBankClick(e) {
        const rect = this.tileBankCanvas.getBoundingClientRect();
        const scaleX = this.tileBankCanvas.width / rect.width;
        const displaySize = TILE_SIZE * 2;
        const tilesPerRow = Math.floor(this.tileBankCanvas.width / displaySize);
        const x = Math.floor((e.clientX - rect.left) * scaleX / displaySize);
        const y = Math.floor((e.clientY - rect.top) * scaleX / displaySize);
        const index = y * tilesPerRow + x;

        if (index >= 0 && index < this.project.tiles.length) {
            this.selectTile(index);
        }
    }

    selectTile(index) {
        this.currentTileIndex = index;
        document.getElementById('current-tile-index').textContent = index;
        this.render();
    }

    addTile() {
        this.project.tiles.push(new Tile());
        this.selectTile(this.project.tiles.length - 1);
        this.updateTileCount();
    }

    deleteTile() {
        if (this.project.tiles.length <= 1) {
            alert('Cannot delete the last tile.');
            return;
        }

        if (confirm(`Delete tile ${this.currentTileIndex}?`)) {
            // Update tilemap references
            for (let i = 0; i < this.project.tilemap.data.length; i++) {
                if (this.project.tilemap.data[i] === this.currentTileIndex) {
                    this.project.tilemap.data[i] = -1;
                } else if (this.project.tilemap.data[i] > this.currentTileIndex) {
                    this.project.tilemap.data[i]--;
                }
            }

            this.project.tiles.splice(this.currentTileIndex, 1);
            if (this.currentTileIndex >= this.project.tiles.length) {
                this.currentTileIndex = this.project.tiles.length - 1;
            }
            this.updateTileCount();
            this.render();
        }
    }

    updateTileCount() {
        document.getElementById('tile-count').textContent = this.project.tiles.length;
    }

    // ============================================
    // Palette
    // ============================================

    selectPalette(index) {
        this.currentPaletteIndex = index;
        this.renderPaletteColors();
        this.render();
    }

    selectColor(index) {
        this.currentColorIndex = index;
        const palette = this.project.palettes[this.currentPaletteIndex];
        if (palette) {
            this.colorInput.value = palette.getColor(index);
        }
        this.renderPaletteColors();
    }

    updateCurrentColor(color) {
        const palette = this.project.palettes[this.currentPaletteIndex];
        if (palette) {
            palette.setColor(this.currentColorIndex, color);
            this.render();
        }
    }

    applyPreset(presetName) {
        const palette = this.project.palettes[this.currentPaletteIndex];
        if (palette) {
            palette.applyPreset(presetName);
            this.renderPaletteColors();
            this.render();
        }
    }

    addPalette() {
        const newPalette = new Palette(`Palette ${this.project.palettes.length}`);
        this.project.palettes.push(newPalette);
        this.updatePaletteSelect();
        this.selectPalette(this.project.palettes.length - 1);
    }

    deletePalette() {
        if (this.project.palettes.length <= 1) {
            alert('Cannot delete the last palette.');
            return;
        }

        if (confirm(`Delete palette "${this.project.palettes[this.currentPaletteIndex].name}"?`)) {
            this.project.palettes.splice(this.currentPaletteIndex, 1);
            if (this.currentPaletteIndex >= this.project.palettes.length) {
                this.currentPaletteIndex = this.project.palettes.length - 1;
            }
            this.updatePaletteSelect();
            this.render();
        }
    }

    updatePaletteSelect() {
        this.paletteSelect.innerHTML = '';
        this.project.palettes.forEach((palette, index) => {
            const option = document.createElement('option');
            option.value = index;
            option.textContent = palette.name;
            option.selected = index === this.currentPaletteIndex;
            this.paletteSelect.appendChild(option);
        });
    }

    renderPaletteColors() {
        const palette = this.project.palettes[this.currentPaletteIndex];
        if (!palette) return;

        this.paletteColorsDiv.innerHTML = '';
        palette.colors.forEach((color, index) => {
            const div = document.createElement('div');
            div.className = 'palette-color' + (index === this.currentColorIndex ? ' selected' : '');
            div.style.backgroundColor = color;
            div.title = `Color ${index}: ${color}`;
            div.addEventListener('click', () => this.selectColor(index));
            this.paletteColorsDiv.appendChild(div);
        });

        this.colorInput.value = palette.getColor(this.currentColorIndex);
    }

    // ============================================
    // Mode
    // ============================================

    setMode(mode) {
        this.project.mode = mode;
        this.statusMode.textContent = `Mode: ${mode === 'gb' ? 'GameBoy (DMG)' : 'GameBoy Color'}`;
        this.render();
    }

    // ============================================
    // Rendering
    // ============================================

    render() {
        this.renderTileEditor();
        this.renderTilemap();
        this.renderTileBank();
        this.renderPaletteColors();
        this.updatePaletteSelect();
        this.updateTileCount();
    }

    renderTileEditor() {
        const ctx = this.tileEditorCtx;
        const tile = this.project.tiles[this.currentTileIndex];
        const palette = this.project.palettes[this.currentPaletteIndex];
        const pixelSize = this.tileEditorCanvas.width / TILE_SIZE;

        ctx.clearRect(0, 0, this.tileEditorCanvas.width, this.tileEditorCanvas.height);

        if (!tile || !palette) return;

        // Draw pixels
        for (let y = 0; y < TILE_SIZE; y++) {
            for (let x = 0; x < TILE_SIZE; x++) {
                const colorIndex = tile.getPixel(x, y);
                ctx.fillStyle = palette.getColor(colorIndex);
                ctx.fillRect(x * pixelSize, y * pixelSize, pixelSize, pixelSize);
            }
        }

        // Draw grid
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
        ctx.lineWidth = 1;
        for (let i = 0; i <= TILE_SIZE; i++) {
            ctx.beginPath();
            ctx.moveTo(i * pixelSize, 0);
            ctx.lineTo(i * pixelSize, this.tileEditorCanvas.height);
            ctx.stroke();
            ctx.beginPath();
            ctx.moveTo(0, i * pixelSize);
            ctx.lineTo(this.tileEditorCanvas.width, i * pixelSize);
            ctx.stroke();
        }
    }

    renderTilemap() {
        const ctx = this.tilemapCtx;
        const tilemap = this.project.tilemap;
        const tileDisplaySize = TILE_SIZE * 2;

        // Resize canvas to fit tilemap
        this.tilemapCanvas.width = tilemap.width * tileDisplaySize;
        this.tilemapCanvas.height = tilemap.height * tileDisplaySize;

        ctx.clearRect(0, 0, this.tilemapCanvas.width, this.tilemapCanvas.height);

        // Fill background
        ctx.fillStyle = '#0f0f23';
        ctx.fillRect(0, 0, this.tilemapCanvas.width, this.tilemapCanvas.height);

        // Draw tiles
        for (let my = 0; my < tilemap.height; my++) {
            for (let mx = 0; mx < tilemap.width; mx++) {
                const tileIndex = tilemap.getTile(mx, my);
                const paletteIndex = this.project.mode === 'gbc' ? tilemap.getPalette(mx, my) : 0;

                if (tileIndex >= 0 && tileIndex < this.project.tiles.length) {
                    const tile = this.project.tiles[tileIndex];
                    const palette = this.project.palettes[paletteIndex] || this.project.palettes[0];

                    for (let py = 0; py < TILE_SIZE; py++) {
                        for (let px = 0; px < TILE_SIZE; px++) {
                            const colorIndex = tile.getPixel(px, py);
                            ctx.fillStyle = palette.getColor(colorIndex);
                            ctx.fillRect(
                                mx * tileDisplaySize + px * 2,
                                my * tileDisplaySize + py * 2,
                                2, 2
                            );
                        }
                    }
                }
            }
        }

        // Draw grid
        if (this.showGrid) {
            ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)';
            ctx.lineWidth = 1;
            for (let x = 0; x <= tilemap.width; x++) {
                ctx.beginPath();
                ctx.moveTo(x * tileDisplaySize + 0.5, 0);
                ctx.lineTo(x * tileDisplaySize + 0.5, this.tilemapCanvas.height);
                ctx.stroke();
            }
            for (let y = 0; y <= tilemap.height; y++) {
                ctx.beginPath();
                ctx.moveTo(0, y * tileDisplaySize + 0.5);
                ctx.lineTo(this.tilemapCanvas.width, y * tileDisplaySize + 0.5);
                ctx.stroke();
            }
        }
    }

    renderTileBank() {
        const ctx = this.tileBankCtx;
        const displaySize = TILE_SIZE * 2;
        const tilesPerRow = 8;
        const rows = Math.ceil(this.project.tiles.length / tilesPerRow);

        this.tileBankCanvas.width = tilesPerRow * displaySize;
        this.tileBankCanvas.height = rows * displaySize;

        ctx.clearRect(0, 0, this.tileBankCanvas.width, this.tileBankCanvas.height);

        // Fill background
        ctx.fillStyle = '#0f0f23';
        ctx.fillRect(0, 0, this.tileBankCanvas.width, this.tileBankCanvas.height);

        const palette = this.project.palettes[this.currentPaletteIndex] || this.project.palettes[0];

        this.project.tiles.forEach((tile, index) => {
            const bx = (index % tilesPerRow) * displaySize;
            const by = Math.floor(index / tilesPerRow) * displaySize;

            // Draw tile
            for (let py = 0; py < TILE_SIZE; py++) {
                for (let px = 0; px < TILE_SIZE; px++) {
                    const colorIndex = tile.getPixel(px, py);
                    ctx.fillStyle = palette.getColor(colorIndex);
                    ctx.fillRect(bx + px * 2, by + py * 2, 2, 2);
                }
            }

            // Highlight selected tile
            if (index === this.currentTileIndex) {
                ctx.strokeStyle = '#4a9fff';
                ctx.lineWidth = 2;
                ctx.strokeRect(bx + 1, by + 1, displaySize - 2, displaySize - 2);
            }
        });
    }

    // ============================================
    // Project Management
    // ============================================

    newProject() {
        if (confirm('Create a new project? Unsaved changes will be lost.')) {
            this.project = new Project();
            this.currentTileIndex = 0;
            this.currentPaletteIndex = 0;
            this.currentColorIndex = 0;
            this.modeSelect.value = 'gb';
            this.mapWidthInput.value = 20;
            this.mapHeightInput.value = 18;
            this.render();
            this.saveToLocalStorage();
        }
    }

    saveProject() {
        const data = JSON.stringify(this.project.toJSON(), null, 2);
        const blob = new Blob([data], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'project.gbtiler.json';
        a.click();
        URL.revokeObjectURL(url);
        this.statusInfo.textContent = 'Project saved!';
        setTimeout(() => this.statusInfo.textContent = '', 3000);
    }

    loadProject(e) {
        const file = e.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (event) => {
            try {
                const data = JSON.parse(event.target.result);
                this.project = Project.fromJSON(data);
                this.currentTileIndex = 0;
                this.currentPaletteIndex = 0;
                this.currentColorIndex = 0;
                this.modeSelect.value = this.project.mode;
                this.mapWidthInput.value = this.project.tilemap.width;
                this.mapHeightInput.value = this.project.tilemap.height;
                this.render();
                this.saveToLocalStorage();
                this.statusInfo.textContent = 'Project loaded!';
                setTimeout(() => this.statusInfo.textContent = '', 3000);
            } catch (err) {
                alert('Failed to load project: ' + err.message);
            }
        };
        reader.readAsText(file);
        e.target.value = '';
    }

    saveToLocalStorage() {
        try {
            localStorage.setItem('gbtiler-project', JSON.stringify(this.project.toJSON()));
        } catch (err) {
            console.warn('Failed to save to localStorage:', err);
        }
    }

    loadFromLocalStorage() {
        try {
            const data = localStorage.getItem('gbtiler-project');
            if (data) {
                this.project = Project.fromJSON(JSON.parse(data));
                this.modeSelect.value = this.project.mode;
                this.mapWidthInput.value = this.project.tilemap.width;
                this.mapHeightInput.value = this.project.tilemap.height;
            }
        } catch (err) {
            console.warn('Failed to load from localStorage:', err);
        }
    }

    // ============================================
    // Export
    // ============================================

    showExportModal() {
        this.exportModal.classList.remove('hidden');
    }

    hideExportModal() {
        this.exportModal.classList.add('hidden');
    }

    doExport() {
        const format = document.querySelector('input[name="export-format"]:checked').value;

        switch (format) {
            case 'json':
                this.saveProject();
                break;
            case 'c-array':
                this.exportCArray();
                break;
            case 'asm':
                this.exportAssembly();
                break;
            case 'png-tiles':
                this.exportTilesPNG();
                break;
            case 'png-map':
                this.exportMapPNG();
                break;
        }

        this.hideExportModal();
    }

    exportCArray() {
        let output = '// Generated by GB Tiler\n\n';

        // Export tiles
        output += '// Tile data (2bpp format)\n';
        output += `const unsigned char tiles[${this.project.tiles.length * 16}] = {\n`;

        this.project.tiles.forEach((tile, index) => {
            output += `    // Tile ${index}\n`;
            for (let y = 0; y < TILE_SIZE; y++) {
                let lowByte = 0;
                let highByte = 0;
                for (let x = 0; x < TILE_SIZE; x++) {
                    const color = tile.getPixel(x, y);
                    if (color & 1) lowByte |= (1 << (7 - x));
                    if (color & 2) highByte |= (1 << (7 - x));
                }
                output += `    0x${lowByte.toString(16).padStart(2, '0')}, 0x${highByte.toString(16).padStart(2, '0')},\n`;
            }
        });
        output += '};\n\n';

        // Export tilemap
        output += '// Tilemap data\n';
        output += `const unsigned char tilemap[${this.project.tilemap.width * this.project.tilemap.height}] = {\n`;
        for (let y = 0; y < this.project.tilemap.height; y++) {
            output += '    ';
            for (let x = 0; x < this.project.tilemap.width; x++) {
                const tileIndex = this.project.tilemap.getTile(x, y);
                output += `0x${Math.max(0, tileIndex).toString(16).padStart(2, '0')}, `;
            }
            output += '\n';
        }
        output += '};\n';

        this.downloadText(output, 'tileset.c');
    }

    exportAssembly() {
        let output = '; Generated by GB Tiler\n\n';

        // Export tiles
        output += 'SECTION "Tiles", ROM0\n\n';
        output += 'Tiles::\n';

        this.project.tiles.forEach((tile, index) => {
            output += `; Tile ${index}\n`;
            for (let y = 0; y < TILE_SIZE; y++) {
                let lowByte = 0;
                let highByte = 0;
                for (let x = 0; x < TILE_SIZE; x++) {
                    const color = tile.getPixel(x, y);
                    if (color & 1) lowByte |= (1 << (7 - x));
                    if (color & 2) highByte |= (1 << (7 - x));
                }
                output += `    db $${lowByte.toString(16).padStart(2, '0')}, $${highByte.toString(16).padStart(2, '0')}\n`;
            }
        });
        output += `TilesEnd::\n\n`;

        // Export tilemap
        output += 'SECTION "Tilemap", ROM0\n\n';
        output += 'Tilemap::\n';
        for (let y = 0; y < this.project.tilemap.height; y++) {
            output += '    db ';
            const row = [];
            for (let x = 0; x < this.project.tilemap.width; x++) {
                const tileIndex = this.project.tilemap.getTile(x, y);
                row.push(`$${Math.max(0, tileIndex).toString(16).padStart(2, '0')}`);
            }
            output += row.join(', ') + '\n';
        }
        output += 'TilemapEnd::\n';

        this.downloadText(output, 'tileset.asm');
    }

    exportTilesPNG() {
        const tilesPerRow = 16;
        const rows = Math.ceil(this.project.tiles.length / tilesPerRow);
        const canvas = document.createElement('canvas');
        canvas.width = tilesPerRow * TILE_SIZE;
        canvas.height = rows * TILE_SIZE;
        const ctx = canvas.getContext('2d');

        const palette = this.project.palettes[0];

        this.project.tiles.forEach((tile, index) => {
            const bx = (index % tilesPerRow) * TILE_SIZE;
            const by = Math.floor(index / tilesPerRow) * TILE_SIZE;

            for (let py = 0; py < TILE_SIZE; py++) {
                for (let px = 0; px < TILE_SIZE; px++) {
                    const colorIndex = tile.getPixel(px, py);
                    ctx.fillStyle = palette.getColor(colorIndex);
                    ctx.fillRect(bx + px, by + py, 1, 1);
                }
            }
        });

        canvas.toBlob(blob => {
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = 'tileset.png';
            a.click();
            URL.revokeObjectURL(url);
        });
    }

    exportMapPNG() {
        const tilemap = this.project.tilemap;
        const canvas = document.createElement('canvas');
        canvas.width = tilemap.width * TILE_SIZE;
        canvas.height = tilemap.height * TILE_SIZE;
        const ctx = canvas.getContext('2d');

        // Fill background
        ctx.fillStyle = this.project.palettes[0].getColor(0);
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        for (let my = 0; my < tilemap.height; my++) {
            for (let mx = 0; mx < tilemap.width; mx++) {
                const tileIndex = tilemap.getTile(mx, my);
                const paletteIndex = this.project.mode === 'gbc' ? tilemap.getPalette(mx, my) : 0;

                if (tileIndex >= 0 && tileIndex < this.project.tiles.length) {
                    const tile = this.project.tiles[tileIndex];
                    const palette = this.project.palettes[paletteIndex] || this.project.palettes[0];

                    for (let py = 0; py < TILE_SIZE; py++) {
                        for (let px = 0; px < TILE_SIZE; px++) {
                            const colorIndex = tile.getPixel(px, py);
                            ctx.fillStyle = palette.getColor(colorIndex);
                            ctx.fillRect(mx * TILE_SIZE + px, my * TILE_SIZE + py, 1, 1);
                        }
                    }
                }
            }
        }

        canvas.toBlob(blob => {
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = 'tilemap.png';
            a.click();
            URL.revokeObjectURL(url);
        });
    }

    downloadText(content, filename) {
        const blob = new Blob([content], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = filename;
        a.click();
        URL.revokeObjectURL(url);
    }

    // ============================================
    // Keyboard Shortcuts
    // ============================================

    onKeyDown(e) {
        // Ignore if typing in input
        if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;

        switch (e.key) {
            case '1': this.selectColor(0); break;
            case '2': this.selectColor(1); break;
            case '3': this.selectColor(2); break;
            case '4': this.selectColor(3); break;
            case 'p': this.setTileTool('pencil'); break;
            case 'f': this.setTileTool('fill'); break;
            case 'g':
                this.showGrid = !this.showGrid;
                this.showGridCheckbox.checked = this.showGrid;
                this.renderTilemap();
                break;
            case 's':
                if (e.ctrlKey || e.metaKey) {
                    e.preventDefault();
                    this.saveProject();
                }
                break;
            case 'z':
                if (e.ctrlKey || e.metaKey) {
                    e.preventDefault();
                    // TODO: Implement undo
                }
                break;
        }
    }
}

// Initialize the application
document.addEventListener('DOMContentLoaded', () => {
    window.gbTiler = new GBTiler();
});
