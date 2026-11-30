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
const seed = new Date().getTime(); // storeItem and getItem
const images = []; // do not delete contents
const imageScale = {}; // map of the image name to the image scale
const boxes = {};

let img;
let imagesCopy = [];
let hasResizedWindow = false;
let bgColors;
let isReady = false;

async function setup() {
  loadingAnimation();
  randomSeed(seed);
  createCanvas(windowWidth, windowHeight);
  p5grain.setup();
  imageMode(CENTER);
  pixelDensity(1);

  bgColors = [color(100), color(255), color(100)];

  // log images created
  for (let i = 0; i < imageNames.length; i++) {
    images[i] = await loadImage(imageNames[i]);
    images[i].name = imageNames[i];
    imageScale[imageNames[i]] = {
      currentWidth: 120,
      targetWidth: 120,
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
}

function writeText(imageName) {
  // map stories to images
  const storyIndex = imageNames.indexOf(imageName);
  document.getElementById("stories").innerHTML = stories[storyIndex];
}

function draw() {
  if (!isReady) return;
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
    state.targetWidth = 160;
    state.gray = true;
  });

  // shrink img when mouse leaves, 
  box.mouseOut(() => {
    imageScale[name].targetWidth = 120;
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
  push();
  translate(width / 2, height / 2);
  fill(200);
  const fullCircleRadius = (Math.min(width, height) / 2 - symbolSize / 2) * 0.9;

  let prevX;
  let prevY;

  for (let i = 1; i < n; i++) {
    const selectedSymbol = random(symbols);
    const t = i / (n - 1);
    const angle = t * turns * TWO_PI;
    const r = fullCircleRadius * (rInner + (1 - rInner) * (1 - t) * curve);

    textSize(30);

    const currentX = Math.cos(angle) * r;
    const currentY = Math.sin(angle) * r;

    const bufferDistance = 15; // minimum distance between symbols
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
        circle(currentX - 75, currentY - 50, 20);
        noStroke();
        fill('black');
        textSize(18);

        // # corresponds to order of story
        text(
          imageNames.indexOf(imagesCopy[randomIndex].name),
          currentX - 80,
          currentY - 44
        );

        // create box or log existing boxes for images
        const box = getBox(img.name);
        box.position(
          currentX + width / 2 - state.currentWidth / 2,
          currentY + height / 2 - state.currentWidth / 2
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

  pop();
}