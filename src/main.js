import * as PIXI from 'pixi.js';

// --- Global State and Constants ---
let app;
let stoneContainer; // Container to hold all stone sprites
let bowlContainer;

// Audio setup
let audioCtx;
let rockClackBuffer;     // Rock-to-Rock Collision
let rockScrapeBuffer;    // Rock Scrape/Slide (needs to be managed carefully for loops)
let bowlClackBuffer;     // Rock-to-Wood Bowl Collision
let marbleClackBuffer;   // Rock-to-Marble Boundary Collision

const STONE_RADIUS = 30; // Standard size for our stones

// --- PHYSICS CONSTANTS ---
const GRAVITY = 0.0;      
const FRICTION = 0.90;   
const RESTITUTION = 0.6;  

// --- BOWL ASSET NAME ---
const BOWL_GRAPHIC_NAME = 'bowl.png'; // Your provided wooden bowl image

// --- BOWL DIMENSIONS (Visual and Physics Radii) ---
const BOWL_WIDTH = 350;
const BOWL_HEIGHT = 350;
const BOWL_RADIUS_X = BOWL_WIDTH / 2; 
const BOWL_RADIUS_Y = BOWL_HEIGHT / 2; 

// --- BOWL PHYSICS CONSTANTS ---
const BOWL_RESTITUTION = 0.5; // Bounciness off the bowl edge
const BOWL_FRICTION = 0.8;    // Friction applied when sliding along the edge


// --- STATE FOR MOUSE POSITION ---
let draggedStone = null;
let dragOffset = new PIXI.Point();
let dragLastPos = new PIXI.Point();

// --- GLOBAL UI CONSTANTS ---
const UI_TOP_HEIGHT = 100; // Assuming the UI occupies 100 pixels from the top

const ROCK_TEXTURES = [
    'rock1.png', 'rock2.png', 'rock3.png'
];

function onLocalDragStart(e) {
    // 1. Identify the stone
    draggedStone = this; 
    
    // 2. Calculate the offset
    dragOffset.x = e.global.x - draggedStone.x;
    dragOffset.y = e.global.y - draggedStone.y;

    // 3. Bring to front
    draggedStone.parent.addChild(draggedStone); 
}

function onDragEnd(delta) {
    if (draggedStone) {
        
        //calculate impulse
        let impulse = new PIXI.Point();
        impulse.x = (draggedStone.x - dragLastPos.x) / delta.deltaTime;
        impulse.y = (draggedStone.y - dragLastPos.y) / delta.deltaTime;
        
        console.log(draggedStone.x, draggedStone.y, dragLastPos.x, dragLastPos.y, delta.deltaTime)
        
        draggedStone.vx = impulse.x; 
        draggedStone.vy = impulse.y;
        
        // 3. Reset state
        draggedStone = null;
    }
}

/**
 * Creates a complete PIXI.Container object for a single bowl zone, 
 * including the visual sprite and the text label.
 * * @param {number} centerX - The X-coordinate for the center of the bowl.
 * @param {number} centerY - The Y-coordinate for the center of the bowl.
 * @param {number} radius
 * @param {string} labelText - The text to display below the bowl (e.g., "DOING").
 * @returns {PIXI.Container} A container holding the bowl sprite and label.
 */
function createBowl(centerX, centerY, radius, labelText) {

    // 1. Determine Visual Dimensions from the passed radius
    const bowlDiameter = radius * 2;

    // 1. Create the Bowl Sprite
    const bowlSprite = new PIXI.Sprite(PIXI.Assets.get(BOWL_GRAPHIC_NAME));
    bowlSprite.anchor.set(0.5); // Center the sprite's origin
    bowlSprite.width = bowlDiameter; 
    bowlSprite.height = bowlDiameter;
    // Note: We don't set x/y here, we let the parent container position it later

    // 2. Create the Text Label
    const label = new PIXI.Text({
        text: labelText,
        style: {
            fontFamily: 'Spectral, serif', // Assuming you have Spectral loaded
            fontSize: 30,
            fill: 0x444444,
            align: 'center',
        }
    });
    label.anchor.set(0.5); // Center the label's origin
    
    // Position the label relative to the container's center (0, 0)
    label.x = 0;
    label.y = 0; 

    // 3. Create the Container
    const bowlContainer = new PIXI.Container();
    bowlContainer.x = centerX; // Set the container's position
    bowlContainer.y = centerY;
    
    // Add both elements to the container
    bowlContainer.addChild(bowlSprite, label);
    
    return bowlContainer;
}


/**
 * Main function to create and position the two bowls based on the screen's aspect ratio.
 * * Logic:
 * 1. Calculate the working radius based on the shortest screen dimension (for optimal fit).
 * 2. If the screen is Portrait (Height > Width), stack the bowls Top / Bottom.
 * 3. If the screen is Landscape (Width >= Height), place the bowls Left / Right.
 */
function createBowls() {
    // 1. Get screen dimensions
    const screenWidth = app.screen.width;
    const screenHeight = app.screen.height;
    
    // Determine if the screen is portrait
    const isPortrait = screenHeight > screenWidth;
    
    // 2. Calculate dynamic radius
    // We base the radius on the shortest dimension, ensuring two bowls (with padding) can fit.
    // Setting the diameter to roughly 40-45% of the shortest dimension is a safe fit.
    const shortestDimension = Math.min(screenWidth, screenHeight);
    const BOWL_RADIUS = shortestDimension * 0.22; // Diameter is 44% of the shortest dimension

    let doingX, doingY, doneX, doneY;

    if (isPortrait) {
        // --- PORTRAIT MODE (Top / Bottom Layout) ---
        
        // Both bowls centered horizontally
        doingX = screenWidth / 2;
        doneX = screenWidth / 2;
        
        // Stacked vertically at 1/4 and 3/4 marks
        doingY = screenHeight / 4;
        doneY = screenHeight * 3 / 4;
        
        console.log("Bowls positioned: Top / Bottom (Portrait)");
    } else {
        // --- LANDSCAPE MODE (Left / Right Layout) ---
        
        // Both bowls centered vertically
        doingY = screenHeight / 2;
        doneY = screenHeight / 2;
        
        // Side-by-side horizontally at 1/4 and 3/4 marks
        doingX = screenWidth / 4;
        doneX = screenWidth * 3 / 4;
        
        console.log("Bowls positioned: Left / Right (Landscape)");
    }
    
    // --- Create and Add Bowls ---

    // Note: The function name must be 'createBowl' to match the user's request.
    const doingBowl = createBowl(
        doingX, 
        doingY, 
        BOWL_RADIUS,
        "DOING"
    );
    app.stage.addChild(doingBowl);
    doingBowl.zIndex = -1;

    const doneBowl = createBowl(
        doneX, 
        doneY, 
        BOWL_RADIUS,
        "DONE"
    );
    app.stage.addChild(doneBowl);
    doingBowl.zIndex = -1;
    
    console.log(`Two labeled bowls drawn. Radius: ${BOWL_RADIUS.toFixed(0)}px`);
}

// --- HANDLER FUNCTION: PIXI Stone Creation ---
/**
 * Creates a new Zen Stone with the given text content and adds it to the Pixi stage.
 * This is the handler that the HTML button calls.
 * * @param {string} textContent The task or idea from the input box.
 */
function createStone(textContent) {
    if (!app) return;
    
    // 1. Select a random index and the corresponding texture name
    const randomIndex = Math.floor(Math.random() * ROCK_TEXTURES.length);
    const randomTextureName = ROCK_TEXTURES[randomIndex];

    // 2. Create the Sprite using the randomly selected texture
    const sprite = new PIXI.Sprite(PIXI.Assets.get(randomTextureName));
    
    // Set anchor to center for rotation and positioning
    sprite.anchor.set(0.5); 
    
// --- CONFIGURATION CONSTANTS ---
    const MIN_STONE_DIAMETER = 80;
    const MAX_STONE_DIAMETER = 200;
    const BASE_FONT_SIZE = 20; // Font size for short messages
    const FONT_SHRINK_RATE = 0.25; // How much font size shrinks per extra character
    const PADDING = 20; // Space around text inside the rock

    // Calculate a target size based on string length (L)
    const L = textContent.length;
    
    // 1. DETERMINE FINAL STONE SIZE
    // Use Math.sqrt(L) to make the size increase non-linearly (slower for very long messages).
    // The base size is related to the square root of length, then clamped between min/max.
    const calculatedDiameter = Math.min(
        MAX_STONE_DIAMETER,
        Math.max(MIN_STONE_DIAMETER, Math.sqrt(L) * 15 + MIN_STONE_DIAMETER / 2)
    );
    const finalDiameter = calculatedDiameter;
    const wordWrapWidth = finalDiameter - PADDING;

    // 2. DETERMINE FONT SIZE
    // Font size decreases as length (L) increases, capped at BASE_FONT_SIZE.
    const finalFontSize = Math.max(
        15, // Absolute minimum font size
        BASE_FONT_SIZE - (L * FONT_SHRINK_RATE) 
    );
    
    // 3. Create Text (The Task)
    const text = new PIXI.Text({
        text: textContent,
        style: {
            fontFamily: 'Quintessential, serif',
            fill: 0xeeeeee,
            align: 'center',
            
            // Apply dynamically calculated properties:
            fontSize: finalFontSize,
            lineHeight: finalFontSize * 1.2,
            wordWrap: true,
            wordWrapWidth: wordWrapWidth, // Set wrap width based on final stone size
        }
    });
    text.anchor.set(0.5);

    // Scale the sprite to match the collision radius
    const targetSize = text.width + 20; // Diameter
    if (sprite.texture.width) {
        sprite.scale.set(targetSize / sprite.texture.width * 1.1);
    }

    // 💡 NEW: Apply random, subtle non-uniform scaling (visual skew)
    const MAX_SKEW = 0.15; // Max 15% difference in scale between X and Y
    const randomScaleX = 1 + (Math.random() * MAX_SKEW); // e.g., 1.0 to 1.15
    const randomScaleY = 1 + (Math.random() * MAX_SKEW); // e.g., 1.0 to 1.15

    // Apply the random skew. We divide by the other to ensure a true difference,
    // otherwise the rock would just get bigger uniformly.
    sprite.scale.x *= randomScaleX;
    sprite.scale.y *= (1 / randomScaleX) * randomScaleY; 
    
    // Random rotation for extra visual difference
    sprite.rotation = Math.PI*1.5;

    // 3. Create container and order
    const stone = new PIXI.Container();
    text.zIndex = 2;
    sprite.zIndex = 0;
    
    // CRITICAL: Since the rock and text have anchor 0.5, they are visually centered
    // within the container's local coordinate system when their position is (0, 0).
    sprite.x = 0;
    sprite.y = 0;
    text.x = 0;
    text.y = 0;

    // --- ATTACH PHYSICS PROPERTIES DIRECTLY TO THE PIXI SPRITE ---
    
    // Initial position (the PIXI x/y are used by physics loop)
    stone.x = app.screen.width / 4 + (Math.random() - 0.5) * 50; 
    stone.y = app.screen.height / 4 + (Math.random() - 0.5) * 50; 

    // Custom physics state properties
    stone.vx = (Math.random() - 0.5) * 2; // Initial velocity x
    stone.vy = 0; 
    stone.mass = 1;
    stone.radius = targetSize/2; // Collision radius (needed for collision math)

    // The stone acts as its own listener now.
    stone.eventMode = 'static'; // Make the object hittable
    stone.cursor = 'pointer';   // Visual feedback

    stone.on('pointerdown', onLocalDragStart, stone);
    
    // Optional: Data/Text content property
    stone.textContent = textContent;

    // 3. Create Shadow Sprite (No external file needed)
    const shadowSprite = new PIXI.Sprite(PIXI.Assets.get(randomTextureName));
    shadowSprite.anchor.set(0.5); 
    
    // Apply visual properties
    if (shadowSprite.texture.width) {
        shadowSprite.scale.set(targetSize / shadowSprite.texture.width * 1.05);
    }

    shadowSprite.scale.x *= randomScaleX;
    shadowSprite.scale.y *= (1 / randomScaleX) * randomScaleY;
    shadowSprite.rotation = sprite.rotation;

    // 💡 CRITICAL: Make it black and semi-transparent
    shadowSprite.tint = 0x111111; 
    shadowSprite.alpha = 0.2; // Adjust alpha for darkness (0.3 to 0.5 is usually good)

    // Offset the shadow (light from bottom-left, shadow to top-right)
    const SHADOW_RADIUS_FACTOR = 0.15; 
    
    // Calculate the dynamic offset based on the rock's radius
    // Light from bottom-left casts shadow to the TOP-RIGHT.
    const DYNAMIC_OFFSET = stone.radius * SHADOW_RADIUS_FACTOR;
    
    const SHADOW_OFFSET_X = DYNAMIC_OFFSET;  // Offset right (positive X)
    const SHADOW_OFFSET_Y = -DYNAMIC_OFFSET/2; // Offset up (negative Y)
    
    shadowSprite.x = SHADOW_OFFSET_X;
    shadowSprite.y = SHADOW_OFFSET_Y;
    stone.addChild(shadowSprite, sprite, text);

    // Add the PIXI sprite to the dedicated container
    stoneContainer.addChild(stone); 

    // Clear the input after creation
    document.getElementById('taskInput').value = '';
    
    console.log(`Stone created: ${textContent} (Total PIXI objects: ${stoneContainer.children.length})`);
}

// --- DOM EVENT BRIDGE ---

/**
 * Grabs the text input and calls the Pixi creation function.
 */
function handleCreateStoneClick() {
    const taskInput = document.getElementById('taskInput');
    const text = taskInput.value.trim();
    if (text) {
        createStone(text);
    }
}

/**
 * Executes the core physics and drag logic for all stones.
 * This function runs on every frame tick.
 */
function physicsUpdateLoop(ticker) {
    for (const stone of stoneContainer.children) {
        
        // Left mouse button is pressed (1) or other buttons (>0). 0 means no buttons pressed.
        const { x: latestGlobalX, y: latestGlobalY } = app.renderer.events.pointer.global;
        const pointerState = app.renderer.events.pointer;
        const isButtonPressed = pointerState.buttons > 0; 

        // --- DRAG RELEASE CHECK (Polling) ---
        // If a stone is being dragged, but the button is released, trigger onDragEnd.
        if (draggedStone && !isButtonPressed) {
            
            onDragEnd(ticker); 
        }

        // 1. Drag Override: If the stone is currently being dragged, update its position
        if (stone === draggedStone) {

            // Save pos for velocity
            dragLastPos.x = stone.x;
            dragLastPos.y = stone.y;

            // Set position based on global mouse pos minus the stored offset
            stone.x = latestGlobalX - dragOffset.x;
            stone.y = latestGlobalY - dragOffset.y;
           
            // Skip physics calculations while dragging
            continue; 
        }

        // 2. Apply Physics: If the stone is free, calculate motion
        
        // Apply Gravity
        stone.vy += GRAVITY;

        // Apply Friction (damping)
        stone.vx *= FRICTION;
        stone.vy *= FRICTION;

        // Update Position
        stone.x += stone.vx;
        stone.y += stone.vy;

        // 3. Boundary Collision Check (Full Canvas Edges with Top UI Offset)

        const screenWidth = app.screen.width;
        const screenHeight = app.screen.height;
        const topBoundary = UI_TOP_HEIGHT; // The new top collision line

        // Check all four edges
        if (stone.x - stone.radius < 0) { // Left Edge
            stone.x = stone.radius;
            stone.vx *= -RESTITUTION;
            stone.vx *= 0.9;
        } else if (stone.x + stone.radius > screenWidth) { // Right Edge
            stone.x = screenWidth - stone.radius;
            stone.vx *= -RESTITUTION;
            stone.vx *= 0.9;
        }

        if (stone.y - stone.radius < topBoundary) { // 💡 NEW: Top Edge is offset
            stone.y = topBoundary + stone.radius; // Push stone down below the UI line
            stone.vy *= -RESTITUTION;
            stone.vy *= 0.9;
        } else if (stone.y + stone.radius > screenHeight) { // Bottom Edge
            stone.y = screenHeight - stone.radius;
            stone.vy *= -RESTITUTION;
            stone.vy *= 0.9;
        }
        
        // 4. Rock Collisions
        for (const otherStone of stoneContainer.children) {
            
            // check if same rock
            if (otherStone == stone || otherStone == draggedStone) continue;

            // Calculate the distance vector (d) between the two stone centers
            const dx = otherStone.x - stone.x;
            const dy = otherStone.y - stone.y;

            // Calculate the squared distance (avoids costly Math.sqrt)
            const distSq = dx * dx + dy * dy;

            // Calculate the minimum squared distance for a collision
            const minDist = stone.radius + otherStone.radius;
            const minDistSq = minDist * minDist;

            // Check for collision: if the distance is less than the sum of radii
            if (distSq < minDistSq) {

                // Calculate actual distance and overlap
                const dist = Math.sqrt(distSq);
                const overlap = minDist - dist;

                // If dist is zero, use a small default normal, otherwise calculate it.
                if (dist === 0) continue; 
                
                // Collision Normal Vector (n): direction pointing from stone to otherStone
                const nx = dx / dist;
                const ny = dy / dist;

                // --- 1. SLOW SEPARATION (Force-based position correction) ---
                
                // Define a small constant force to push the stones apart when overlapping.
                // A smaller factor (e.g., 0.1) means slower separation.
                const SEPARATION_FACTOR = 0.0021; 
                
                // The correction velocity (V_c) is proportional to the overlap depth
                // This velocity pushes the current stone AWAY from the other stone.
                const correctionVelX = -nx * overlap * SEPARATION_FACTOR;
                const correctionVelY = -ny * overlap * SEPARATION_FACTOR;

                // Apply half of the correction to this stone, and the other half to the other stone.
                stone.vx += correctionVelX / 2;
                stone.vy += correctionVelY / 2;
                
                // The other stone gets the opposite velocity (it's pushed in the positive normal direction)
                otherStone.vx -= correctionVelX / 2;
                otherStone.vy -= correctionVelY / 2;
                
                // --- 2. ELASTIC RESPONSE (Velocity Transfer) ---
                // This is the standard bounce logic from before. It is still necessary 
                // to correctly handle the momentum transfer on impact.

                // Calculate the speed *along the normal vector* (v_rel . n)
                const relVx = otherStone.vx - stone.vx;
                const relVy = otherStone.vy - stone.vy;
                const speedAlongNormal = relVx * nx + relVy * ny;

                // Only apply the bounce if they are moving towards each other
                if (speedAlongNormal > 0) continue;

                // Calculate the impulse magnitude (j)
                const impulseMagnitude = -(1 + RESTITUTION) * speedAlongNormal / (stone.mass + otherStone.mass); 

                // Apply the impulse to bounce
                const impulseX = impulseMagnitude * nx;
                const impulseY = impulseMagnitude * ny;

                stone.vx -= impulseX / stone.mass;
                stone.vy -= impulseY / stone.mass;

                otherStone.vx += impulseX / otherStone.mass;
                otherStone.vy += impulseY / otherStone.mass;
            }

            // move rocks away from each other with force if not moving
            
        }
    }
}

function createVisualBackground() {
    // 1. Create the Sprite
    const background = new PIXI.Sprite(PIXI.Assets.get('table.png'));
    
    // 2. Scale to Cover Screen
    background.width = app.screen.width;
    background.height = app.screen.height;

    // 3. Add to Stage at the Bottom Layer
    // Using addChildAt(..., 0) ensures it is the very first thing drawn,
    // so everything else (bowls, rocks, text) appears on top of it.
    app.stage.addChildAt(background, 0); 
    background.zIndex = -1;
    
    console.log("Wooden table background added.");
}

// Helper function to load and decode audio
async function loadAudio(url) {
    const response = await fetch(url);
    const arrayBuffer = await response.arrayBuffer();
    // Decode the data into a usable AudioBuffer
    return audioCtx.decodeAudioData(arrayBuffer);
}

/**
 * Plays a specified sound buffer, scaling pitch and volume based on collision energy.
 * @param {AudioBuffer} buffer - The sound buffer to play.
 * @param {number} impulseMagnitude - The magnitude of the collision impulse.
 */
function playCollisionSound(buffer, impulseMagnitude) {
    if (!buffer || !audioCtx || impulseMagnitude < 0.05) return; // Ignore tiny taps

    const source = audioCtx.createBufferSource();
    source.buffer = buffer;
    
    // --- Pitch (Rate) Mapping ---
    // Higher impulse = faster rate = higher pitch
    const PITCH_SCALING_FACTOR = 0.5;
    const minRate = 0.85; // Lowest possible pitch (for gentle collisions)
    const scaledRate = Math.min(1.5, minRate + impulseMagnitude * PITCH_SCALING_FACTOR);
    source.playbackRate.value = scaledRate;

    // --- Volume (Gain) Mapping ---
    // Higher impulse = louder volume
    const VOLUME_SCALING_FACTOR = 0.08; 
    const scaledVolume = Math.min(1.0, impulseMagnitude * VOLUME_SCALING_FACTOR);

    const gainNode = audioCtx.createGain();
    gainNode.gain.value = scaledVolume;

    // Connect and play
    source.connect(gainNode);
    gainNode.connect(audioCtx.destination);
    source.start(0);
    
    // Clean up nodes after playback
    source.onended = () => {
        source.disconnect();
        gainNode.disconnect();
    };
}

/**
 * Initializes the Pixi application and sets up DOM listeners.
 */
async function init() {

    // Preload graphics
    await PIXI.Assets.load('rock.png');
    await PIXI.Assets.load('rock1.png');
    await PIXI.Assets.load('rock2.png');
    await PIXI.Assets.load('rock3.png');
    await PIXI.Assets.load('bowl.png');
    await PIXI.Assets.load('table.png');
    
    
    // 💡 Initialize Audio Context
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (AudioContext) {
        audioCtx = new AudioContext();
    } else {
        console.warn("Web Audio API not supported in this browser.");
    }

    if (audioCtx) {
        try {
            rockClackBuffer   = await loadAudio('rock-clack.ogg');
            rockScrapeBuffer  = await loadAudio('rock-slide.ogg');
            bowlClackBuffer   = await loadAudio('wood-clack.ogg');
            marbleClackBuffer = await loadAudio('marble-slide.ogg');
            console.log("All audio buffers loaded successfully.");
        } catch (error) {
            console.error("Error loading audio files:", error);
    }
}


    // PIXI App Setup
    app = new PIXI.Application();
    await app.init({
        width: window.innerWidth,
        height: window.innerHeight,
        antialias: true,
        backgroundColor: 0xffffff, 
        eventMode: 'passive',
    });

    // Get the container element
    const pixiContainer = document.getElementById('pixi-container');

    // The canvas is appended to the body, as per our CSS fixed positioning setup.
    pixiContainer.appendChild(app.canvas);
    
    createVisualBackground();

    // Create the container for the stones
    stoneContainer = new PIXI.Container();
    bowlContainer = new PIXI.Container();
    app.stage.addChild(stoneContainer);
    stoneContainer.zIndex = 2;
    app.stage.addChild(bowlContainer);
    bowlContainer.zIndex = 1;
    
    // create bowls
    createBowls();

    // DOM Listeners (The Bridge)
    const createBtn = document.getElementById('createBtn');
    const taskInput = document.getElementById('taskInput');

    if (createBtn) {
        createBtn.addEventListener('click', handleCreateStoneClick);
    }
    
    if (taskInput) {
        taskInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                handleCreateStoneClick();
            }
        });
    }
    app.ticker.add(physicsUpdateLoop);
    console.log("PixiJS Initialized and event bridge established.");
}

// Start the entire process
init();