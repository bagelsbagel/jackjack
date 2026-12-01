// variables for spiral
const n = 200;
const turns = 4.5;
const rInner = 0.02;
const curve = 1.2;
const symbolSize = 50;
const symbols = ["✴︎", "𓅪", " ོ", "♪", "♬", "⠷", "⟡", "⊹", "⋆", "✦", "࿔"];
const imageNames = [
  "images/wrapped.jpg",
  "images/baby.png",
  "images/chair.jpg",
  "images/sleeping.jpg",
  "images/basket_nobg.png",
  "images/plushie1.jpg",
  "images/onatree1.jpg",
  "images/flower.jpg",
  "images/onatree_nobg.png",
  "images/vetvisit.jpg",
];

// make delay for spiral animationm
const sleep = (ms) => new Promise((res) => setTimeout(res, ms));
const images = []; // do not delete contents
const imageScale = {}; // map of the image name to the image scale
const boxes = {};
const hovered = []; // keep track of hovered images

// assign seed to unique visitor
let savedSeed = localStorage.getItem("spiralSeed");
if (!savedSeed) {
  savedSeed = new Date().getTime();
  localStorage.setItem("spiralSeed", savedSeed);
}
const seed = Number(savedSeed);

let img;
let imagesCopy = [];
let hasResizedWindow = false;
let bgColors;
let isReady = false;
let isSmallScreen = false;
let desktopNote;
let noteDismissed = false;

function getScale() {
  return constrain(min(width, height) / 800, 0.4, 1);
}

// make canvas square on small screens
function canvasW() { return windowWidth; }
function canvasH() { return windowWidth < 970 ? windowWidth : windowHeight; }

async function setup() {
  loadingAnimation();
  randomSeed(seed);
  createCanvas(windowWidth, windowHeight);

  // show note about smaller screen sizes
  desktopNote = createDiv("This experience is best viewed on a wider screen for desktop.");
  desktopNote.attribute(
    "style",
    "position:fixed; bottom:20px; left:50%; transform:translateX(-50%); " +
    "z-index:9999; display:none; align-items:center; justify-content:center; " +
    "max-width:80%; padding:12px 18px; background:#fff; color:#000; " +
    "font-size:14px; text-align:center;"
  );

  // dismissable button for the message
  const closeBtn = createButton("×");
  closeBtn.parent(desktopNote);
  closeBtn.attribute(
    "style",
    "margin-left:12px; border:none; background:none; color:#000; " +
    "font-size:20px; line-height:1; cursor:pointer;"
  );
  closeBtn.mousePressed(() => {
    noteDismissed = true;
    desktopNote.style("display", "none");
  });

  checkScreen();

  p5grain.setup();
  imageMode(CENTER);
  pixelDensity(1);
  frameRate(30);

  bgColors = [color(100), color(255), color(100)];

  // log images created
  for (let i = 0; i < imageNames.length; i++) {
    images[i] = await loadImage(imageNames[i]);
    images[i].name = imageNames[i];
    imageScale[imageNames[i]] = {
      currentWidth: 120 * getScale(),
      targetWidth: 120 * getScale(),
    };
  }
  imagesCopy = [...images];

  await drawSpiral(true, 30);
  isReady = true;
}

function windowResized() {
  imagesCopy = [...images];
  // check if canvas was resized
  resizeCanvas(windowWidth, windowHeight);
  hasResizedWindow = true;
  checkScreen();

  for (const name in imageScale) {
    imageScale[name].currentWidth = 120 * getScale();
    imageScale[name].targetWidth = 120 * getScale();
  }
}

function checkScreen() {
  const isMobile = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
  isSmallScreen = isMobile || windowWidth < 970;
  desktopNote.style("display", isSmallScreen && !noteDismissed ? "flex" : "none");
}

function writeText(imageName) {
  // map stories to images
  const storyIndex = imageNames.indexOf(imageName);
  document.getElementById("stories").innerHTML = stories[storyIndex];
}

function draw() {
  if (!isReady) return;
  // account for scroll in smaller / mobile screen sizes
  if (windowWidth < 970) {
  const pageH = max(windowHeight, document.querySelector("main").offsetHeight);
  if (height !== pageH) resizeCanvas(windowWidth, pageH);
  }
  imagesCopy = [...images];
  drawSpiral();
  applyMonochromaticGrain(6);
}

function getBox(name) {
  // creates invisible boxes above images once
  if (boxes[name]) return boxes[name];

  const box = createDiv("");

  box.mouseOver(() => {
    // write corresponding story to image
    writeText(name);
    const state = imageScale[name];

    // create gray version of image
    if (!state.grayImg) {
      // from the copy array, get the name of the image
      const original = images.find((im) => im.name === name);
      // makes a copy of the img and turns it gray
      const grayImg = original.get();
      grayImg.filter(GRAY);
      state.grayImg = grayImg;
    }

    // grow img upon hover
    state.targetWidth = 160 * getScale();
    state.gray = true;
    if (hovered.includes(name)) hovered.splice(hovered.indexOf(name), 1);
    hovered.push(name);
  });

  // shrink img when mouse leaves, 
  box.mouseOut(() => {
    imageScale[name].targetWidth = 120 * getScale();
  });

  boxes[name] = box;
  return box;
}

async function drawSpiral(isAnimating, delay) {
  randomSeed(seed);

  // for gradient background
  fillGradient("linear", {
      from: [0, 0],
      to: [0, height],
      steps: bgColors,
  });

  noStroke();
  rect(0, 0, width, height);

  //position the spiral
  const spot = document.getElementById("spiral").getBoundingClientRect();
  const isMobileLayout = windowWidth < 970;
  const cx = isMobileLayout ? spot.left + spot.width / 2 : width / 2;
  const cy = isMobileLayout ? spot.top + window.scrollY + spot.height / 2 : height / 2;
  const area = isMobileLayout ? spot.width : Math.min(width, height);

  push();
  translate(cx, cy);
  fill(200);

  const fullCircleRadius = (area / 2 - symbolSize / 2) * 0.9;
  let prevX;
  let prevY;

  for (let i = 1; i < n; i++) {
    const selectedSymbol = random(symbols);
    const t = i / (n - 1);
    const angle = t * turns * TWO_PI;
    const r = fullCircleRadius * (rInner + (1 - rInner) * (1 - t) * curve);

    textSize(30 * getScale());

    const currentX = Math.cos(angle) * r;
    const currentY = Math.sin(angle) * r;

    const bufferDistance = 15 * getScale(); // minimum distance between symbols
    if (
      !prevX ||
      !prevY ||
      dist(prevX, prevY, currentX, currentY) > bufferDistance
    ) {

      // draw random symbols
      fill(200);
      text(selectedSymbol, currentX, currentY);

      // check if user resizes window, if they do stop the animation
      if (isAnimating && !hasResizedWindow) {
        await sleep(delay);
      }

      // draw random images selectively in spiral
      if ((i % 17 === 0 || i % 79 === 0) && imagesCopy.length > 0) {
        const randomIndex = floor(random(imagesCopy.length));
        img = imagesCopy[randomIndex];
        let { currentWidth, targetWidth } = imageScale[img.name];
      
        // update imgToDraw to img with gray filter when gray is true
        const state = imageScale[img.name];
        state.x = currentX;
        state.y = currentY;
        const imgToDraw = state.gray ? state.grayImg : img;

        // transition
        imageScale[img.name].currentWidth = lerp(currentWidth, targetWidth, 0.7);
        // draw image
        image(
          imgToDraw,
          currentX,
          currentY,
          imageScale[img.name].currentWidth,
          imageScale[img.name].currentWidth,
          0,
          0,
          imgToDraw.width,
          imgToDraw.height,
          CONTAIN
        );

        // add #'s in circles
        noFill();
        strokeWeight(1);
        stroke("black");
        circle(currentX - 75 * getScale(), currentY - 50 * getScale(), 20 * getScale());
        noStroke();
        fill('black');
        textSize(18 * getScale());

        // # corresponds to order of story
        text(
          imageNames.indexOf(imagesCopy[randomIndex].name),
          currentX - 80 * getScale(),
          currentY - 44 * getScale()
        );

        // create box or log existing boxes for images
        const box = getBox(img.name);
        box.position(
          currentX + cx - state.currentWidth / 2,
          currentY + cy - state.currentWidth / 2
        );
        // match box size to img size, when growing or shrinking
        box.size(state.currentWidth, state.currentWidth);

        // delete the image at the randomIndex
        imagesCopy.splice(randomIndex, 1);
      }

      prevX = currentX;
      prevY = currentY;
    }
  }

  // redraw image when hovered, z-index above symbols
  for (const name of hovered) {
    const s = imageScale[name];
    image(s.grayImg, s.x, s.y, s.currentWidth, s.currentWidth, 0, 0, s.grayImg.width, s.grayImg.height, CONTAIN);
    // redraw number symbol
    push();
    noFill();
    strokeWeight(1);
    stroke("black");
    circle(s.x - 75 * getScale(), s.y - 50 * getScale(), 20 * getScale());
    noStroke();
    fill("black");
    textSize(18 * getScale());
    text(imageNames.indexOf(name), s.x - 80 * getScale(), s.y - 44 * getScale());
    pop();
  }
  pop();
}