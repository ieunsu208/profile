const page = document.querySelector(".page");
const introSlide = document.querySelector("#intro");
const thumbnailSlide = document.querySelector("#thumbnail");
const aboutSlide = document.querySelector("#about-me");
const compositionSlide = document.querySelector("#composition");
const compositionFooter = document.querySelector(".composition__footer");
const compositionCards = document.querySelector(".composition__cards");
const compositionInner = compositionSlide.querySelector(".composition");
const aboutInner = aboutSlide.querySelector(".profile");
// On the right, Education, Certification and Skill come in as one sequence: each title and
// then its rows, one after another, top to bottom.
const aboutDetails = aboutSlide.querySelector(".profile__details");
const aboutDetailItems = [...aboutDetails.querySelectorAll(".profile__detail h3, .profile__entries > div, .profile__skill")];
aboutDetailItems.forEach((item, index) => {
  item.classList.add("profile__seq");
  item.style.setProperty("--seq", index);
});
const topbar = document.querySelector(".profile__topbar");
const portfolioMenu = document.querySelector("#portfolio-menu");
const topbarToggle = document.querySelector(".profile__topbar-toggle");
const topbarFlower = topbarToggle.querySelector(".profile__flower-blue");
const introSkip = document.querySelector(".intro__skip");
const introDigits = document.querySelector(".intro__digits");
const introProgress = document.querySelector(".intro__progress");
const navLinks = [...document.querySelectorAll(".profile__nav a")];

// Design heights. A page is never shorter than the screen (see fitPages), so the page behind or
// after it can't show around its edges when the window is tall or the browser is zoomed out.
const PAGE_WIDTH = 1920;
let INTRO_HEIGHT = 950;
let THUMBNAIL_HEIGHT = 950;
let PROFILE_HEIGHT = 968;
let COMPOSITION_HEIGHT = 2041;
let THUMBNAIL_START;
let PROFILE_START;
let COMPOSITION_START;
// The 1920px design is scaled to fill the screen width: enlarged on wider screens and shrunk on
// narrower ones such as laptops. All positions below are in design pixels, so the screen height
// is divided by this scale.
let pageScale = 1;
let viewHeight = window.innerHeight;

function fitPages() {
  pageScale = document.documentElement.clientWidth / PAGE_WIDTH;
  viewHeight = window.innerHeight / pageScale;
  INTRO_HEIGHT = Math.max(950, viewHeight);
  THUMBNAIL_HEIGHT = Math.max(950, viewHeight);
  PROFILE_HEIGHT = Math.max(968, viewHeight);
  COMPOSITION_HEIGHT = Math.max(2041, viewHeight);
  THUMBNAIL_START = INTRO_HEIGHT;
  PROFILE_START = THUMBNAIL_START + THUMBNAIL_HEIGHT;
  COMPOSITION_START = PROFILE_START + PROFILE_HEIGHT;

  page.style.transform = pageScale !== 1 ? `scale(${pageScale})` : "";
  page.style.height = `${viewHeight}px`;
  page.style.minHeight = "0";
  introSlide.style.height = `${INTRO_HEIGHT}px`;
  thumbnailSlide.style.height = `${THUMBNAIL_HEIGHT}px`;
  aboutSlide.style.height = `${PROFILE_HEIGHT}px`;
  aboutSlide.style.setProperty("--profile-height", `${PROFILE_HEIGHT}px`);
  compositionSlide.style.height = `${COMPOSITION_HEIGHT}px`;
  page.classList.toggle("is-tall", viewHeight > 950);
  // Cards rise from just below the bottom of the screen: measure how far that is from their spot
  // at the moment they are pinned (row centred on screen, or at its own place on very tall screens).
  const cardsTop = compositionCards.offsetTop;
  const cardsPinShift = Math.max(0, cardsTop + compositionCards.offsetHeight / 2 - viewHeight / 2);
  compositionCards.style.setProperty("--card-rise", `${Math.ceil(viewHeight - (cardsTop - cardsPinShift))}px`);
}
fitPages();
// Once the middle of the contents cards lines up with the middle of the screen, the page
// stays pinned while the visitor scrolls through one step per card, plus a short hold.
const CARD_SCROLL_STEP = 560;
const CARD_PIN_HOLD = 160;
const TOPBAR_TOP = 28;
let topbarIntroPlayed = false;
let topbarIntroTimers = [];
// The footer pieces fade in over 900ms ease-in-out (composition.css), which reaches 30% opacity
// at about 340ms; the sway starts then. Update both together.
const FOOTER_SWAY_START = 340;
let footerSwayTimer;

function startFooterSway() {
  for (const item of compositionFooter.querySelectorAll(".composition__decor > *")) {
    // Big pieces sway less so they don't swing too far at their edges.
    const sizeFactor = Math.min(1, 260 / Math.max(item.offsetWidth, item.offsetHeight, 1));
    const direction = Math.random() < 0.5 ? -1 : 1;
    item.style.setProperty("--wiggle-rot", `${(direction * random(6, 11) * Math.max(sizeFactor, 0.35)).toFixed(2)}deg`);
    // Each piece also drifts its own way: left or right and up or down, not just a turn in place.
    const sideways = Math.random() < 0.5 ? -1 : 1;
    const upward = Math.random() < 0.5 ? -1 : 1;
    item.style.setProperty("--wiggle-x", `${(sideways * random(8, 16)).toFixed(1)}px`);
    item.style.setProperty("--wiggle-y", `${(upward * random(8, 16)).toFixed(1)}px`);
    item.style.setProperty("--wiggle-duration", `${Math.round(random(2700, 3300))}ms`);
    item.style.setProperty("--wiggle-delay", `${Math.round(random(0, 450))}ms`);
  }
  compositionFooter.classList.replace("is-pending", "is-revealed");
}

for (const skill of document.querySelectorAll(".profile__skill")) {
  const score = Number(skill.dataset.score);
  const meter = document.createElement("span");
  meter.className = "profile__meter";
  meter.style.setProperty("--fill-ratio", (score - 1) / 4);
  meter.setAttribute("aria-label", `숙련도 5점 중 ${score}점`);
  meter.innerHTML = "<i></i>".repeat(5);
  skill.append(meter);
}

function startingPosition(hash) {
  return {
    "#intro": 0,
    "#thumbnail": THUMBNAIL_START,
    "#about-me": PROFILE_START,
    "#composition": COMPOSITION_START,
  }[hash] ?? 0;
}
let position = startingPosition(location.hash);
// The intro frame stays put until the SKIP button is pressed.
let introUnlocked = position > 0;
// Once the thumbnail has fully covered the intro, the intro is gone for good:
// scrolling back up stops at the thumbnail.
let introLeft = position >= THUMBNAIL_START;
let currentSlide = null;
const arrowGroup = document.querySelector(".arrow-group");
let drag = null;
let suppressClick = false;
compositionFooter.classList.add("is-pending");
const compositionCardItems = [...compositionCards.children];
// Hide the cards straight away on load, without playing their hide transition.
for (const card of compositionCardItems) card.style.transition = "none";
compositionCards.classList.add("is-scroll-reveal");
compositionCards.offsetHeight;
for (const card of compositionCardItems) card.style.transition = "";
// Scrolling only sets cards off; each one then rises at its own pace.
// How many cards (counted from the left) should be showing, and how many are.
let cardsTarget = 0;
let cardsShown = 0;
let cardsTimer = null;
// While a card is still rising, scrolling can't call up the next one yet.
let cardsLockedUntil = 0;
// A fast scroll still brings the cards in one at a time, each only once the one before is fully up;
// scrolling back sends them off a little quicker, from right to left.
const CARD_STEP_MS = 1000;
const CARD_LEAVE_STEP_MS = 300;

// Each card rises up from the bottom of its own spot (the part below the spot stays hidden).
// Once a card is fully up, the next one rises just far enough to show its top tenth, and waits
// there for the next scroll step. Scrolling back, the cards disappear one at a time.
function stepCards() {
  cardsTimer = null;
  const forward = cardsShown < cardsTarget;
  if (forward) {
    cardsShown++;
    cardsLockedUntil = performance.now() + CARD_STEP_MS;
  }
  else if (cardsShown > cardsTarget) cardsShown--;
  compositionCards.classList.toggle("is-going-back", !forward);
  for (const [index, card] of compositionCardItems.entries()) {
    card.classList.toggle("is-revealed", index < cardsShown);
    // Going back, nothing peeks: the cards just sink away one at a time, the rightmost first.
    card.classList.toggle("is-peeking", forward && cardsShown > 0 && index === cardsShown);
  }
  if (cardsShown !== cardsTarget) cardsTimer = setTimeout(stepCards, forward ? CARD_STEP_MS : CARD_LEAVE_STEP_MS);
}

function setCardsTarget(count) {
  cardsTarget = count;
  if (!cardsTimer && cardsShown !== cardsTarget) stepCards();
}

function cardPinDistance() {
  return compositionCardItems.length * CARD_SCROLL_STEP + CARD_PIN_HOLD;
}

// How much of a masked slide is still hidden (1 = all of it, 0 = none) while its scroll
// distance to the top of the screen is `top`.
function maskHidden(top) {
  return Math.min(Math.max(top / viewHeight, 0), 1);
}

// A slide whose top edge is still below the top of the screen stays in place and is uncovered
// from left to right as the visitor scrolls (an image mask reveal), instead of sliding in.
function placeMaskedSlide(slide, top) {
  if (top > 0) {
    slide.style.transform = "translate3d(0, 0, 0)";
    slide.style.clipPath = `inset(0 ${maskHidden(top) * 100}% 0 0)`;
  } else {
    slide.style.transform = `translate3d(0, ${top}px, 0)`;
    slide.style.clipPath = "none";
  }
}

// How far past the top of the contents page the scroll must go to bring the middle of the
// card row to the middle of the screen.
function cardPinScroll() {
  const pageBounds = compositionSlide.getBoundingClientRect();
  const cardsBounds = compositionCards.getBoundingClientRect();
  const cardsCenter = (cardsBounds.top - pageBounds.top + cardsBounds.height / 2) / pageScale;
  return Math.max(0, cardsCenter - viewHeight / 2);
}

function maxPosition() {
  if (!introUnlocked) return Math.max(0, INTRO_HEIGHT - viewHeight);
  return COMPOSITION_START + cardPinDistance() + Math.max(cardPinScroll(), COMPOSITION_HEIGHT - viewHeight);
}

function renderPosition(value) {
  position = Math.max(introLeft ? THUMBNAIL_START : 0, Math.min(maxPosition(), value));
  // Within the card pin, one scroll (or drag) brings in at most one more card, and none at all
  // while the last one is still rising, so a quick double drag can't skip straight to card 2.
  if (cardsShown < compositionCardItems.length) {
    const cardsAllowed = cardsShown + (performance.now() < cardsLockedUntil ? 0 : 1);
    position = Math.min(position, COMPOSITION_START + cardPinScroll() + cardsAllowed * CARD_SCROLL_STEP);
  }
  if (position >= THUMBNAIL_START) introLeft = true;

  // Each new frame travels upward over the preceding frame.
  const introOverflow = Math.max(0, INTRO_HEIGHT - viewHeight);
  const thumbnailOverflow = Math.max(0, THUMBNAIL_HEIGHT - viewHeight);
  const introTop = -Math.min(position, introOverflow);
  const thumbnailTop = Math.max(THUMBNAIL_START - position, -thumbnailOverflow);
  // The about me page is not held in place at its bottom: it keeps scrolling up and the
  // contents page follows straight after it, as one continuous page.
  const profileTop = PROFILE_START - position;
  // The contents page scrolls up until its card row sits in the middle of the screen, stays
  // pinned there while the cards come in, then carries on scrolling.
  const pinStart = COMPOSITION_START + cardPinScroll();
  const pinOffset = Math.min(Math.max(position - pinStart, 0), cardPinDistance());
  const compositionTop = COMPOSITION_START - (position - pinOffset);

  introSlide.style.transform = `translate3d(0, ${introTop}px, 0)`;
  placeMaskedSlide(thumbnailSlide, thumbnailTop);
  // The about me page slides up from below the thumbnail and fades up as it comes in.
  aboutSlide.style.transform = `translate3d(0, ${profileTop}px, 0)`;
  const aboutEntered = Math.min(Math.max((viewHeight - profileTop) / (viewHeight * 0.7), 0), 1);
  aboutSlide.style.opacity = aboutEntered;
  aboutInner.style.transform = `translate3d(0, ${(1 - aboutEntered) * 120}px, 0)`;
  // Pages fully covered by the next one are hidden, so nothing shows through
  // while the contents page fades in.
  introSlide.style.visibility = thumbnailTop <= 0 ? "hidden" : "";
  thumbnailSlide.style.visibility = profileTop <= 0 ? "hidden" : "";
  compositionSlide.style.transform = `translate3d(0, ${compositionTop}px, 0)`;
  // The contents page fades up as it scrolls in below the about me page.
  const compositionEntered = Math.min(Math.max((viewHeight - compositionTop) / (viewHeight * 0.7), 0), 1);
  compositionSlide.style.opacity = compositionEntered;
  compositionInner.style.transform = `translate3d(0, ${(1 - compositionEntered) * 120}px, 0)`;
  // The top bar stays put and fades up together with the about me page.
  topbar.style.top = `${TOPBAR_TOP}px`;
  topbar.style.opacity = aboutEntered;
  topbar.style.transform = `translate3d(0, ${(1 - aboutEntered) * 120}px, 0)`;
  topbar.style.visibility = aboutEntered > 0 ? "" : "hidden";
  // The first time the top bar has fully arrived, it folds and unfolds once to show it can.
  if (!topbarIntroPlayed && aboutEntered >= 0.98) playTopbarIntro();

  // While the contents page is pinned, each step of scroll sets off the next card from the left,
  // which then plays its own entrance. Scrolling back hides them in reverse.
  setCardsTarget(position <= pinStart ? 0 : Math.min(compositionCardItems.length, Math.ceil(pinOffset / CARD_SCROLL_STEP)));

  // The footer pieces stay where they are, invisible, and softly fade in (without moving) once
  // about half of the footer is on screen. Only when they are fully shown do they sway, ~3 seconds.
  const footerBounds = compositionFooter.getBoundingClientRect();
  const footerShown = compositionEntered >= 0.95
    ? Math.min(Math.max((window.innerHeight - footerBounds.top) / footerBounds.height, 0), 1)
    : 0;
  if (footerShown >= 0.5 && !compositionFooter.classList.contains("is-visible")) {
    compositionFooter.classList.add("is-visible");
    footerSwayTimer = setTimeout(startFooterSway, FOOTER_SWAY_START);
  } else if (footerShown === 0 && footerBounds.top >= window.innerHeight) {
    clearTimeout(footerSwayTimer);
    compositionFooter.classList.remove("is-visible");
    compositionFooter.classList.replace("is-revealed", "is-pending");
  }

  const current = compositionTop < viewHeight / 2
    ? "#composition"
    : profileTop < viewHeight / 2
      ? "#about-me"
      : thumbnailTop < viewHeight / 2
        ? "#thumbnail"
        : "#intro";
  // The thumbnail's pieces walk in only the first time it becomes the current page.
  if (current !== currentSlide) {
    if (current === "#thumbnail" && !thumbnailEntered) playThumbnailEntrance();
    currentSlide = current;
  }
  // The right-side texts play every time the page goes from the thumbnail to about me: they come
  // in when the about me page has almost reached the top and then stay put while scrolling on
  // down. Scrolling back up until the thumbnail is the current page again fades them out, so
  // they play again the next time about me comes up.
  const detailsRevealed = aboutDetails.classList.contains("is-revealed");
  if (!detailsRevealed && profileTop <= viewHeight * 0.08) aboutDetails.classList.add("is-revealed");
  else if (detailsRevealed && profileTop >= viewHeight / 2) aboutDetails.classList.remove("is-revealed");

  for (const link of navLinks) {
    if (link.getAttribute("href") === current) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  }
}

const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const thumbnailCanvas = document.querySelector("#thumbnail-canvas");
const CANVAS_WIDTH = 1920;
const CANVAS_HEIGHT = 950;
// The base papers stay put; every sticker/tape/button walks in from outside the frame.
const thumbnailWalkers = [
  ...thumbnailCanvas.querySelectorAll(":scope > .art:not(.art--background, .art--torn-paper, .art--grid-paper)"),
  arrowGroup,
];
for (const walker of thumbnailWalkers) walker.classList.add("is-walker");

// Split the title into single letters so each one can fly in from a scattered spot.
const titleChars = [];
for (const part of document.querySelectorAll(".title__port, .title__folio")) {
  const text = part.textContent.trim();
  part.textContent = "";
  for (const char of text) {
    const letter = document.createElement("span");
    letter.className = "title__char";
    letter.textContent = char;
    part.append(letter);
    titleChars.push(letter);
  }
}

let thumbnailEntered = false;
let entranceRun = 0;
let entranceAnimations = [];
const random = (min, max) => min + Math.random() * (max - min);

function bobArrow() {
  arrowGroup.classList.remove("is-bobbing");
  void arrowGroup.offsetWidth;
  arrowGroup.classList.add("is-bobbing");
}

// A wobbly stop-and-go path: hop, freeze, hop, freeze... until it lands in place.
function walkKeyframes(element) {
  const left = element.offsetLeft;
  const top = element.offsetTop;
  const width = element.offsetWidth;
  const height = element.offsetHeight;
  const centerX = left + width / 2;
  const centerY = top + height / 2;
  // Start just outside the nearest edge of the frame.
  const edges = [
    { distance: centerX, x: -(left + width + 80), y: 0 },
    { distance: CANVAS_WIDTH - centerX, x: CANVAS_WIDTH - left + 80, y: 0 },
    { distance: centerY, x: 0, y: -(top + height + 80) },
    { distance: CANVAS_HEIGHT - centerY, x: 0, y: CANVAS_HEIGHT - top + 80 },
  ];
  const edge = edges.reduce((nearest, candidate) => candidate.distance < nearest.distance ? candidate : nearest);
  const length = Math.hypot(edge.x, edge.y);
  // Perpendicular to the walking direction, used for the zig-zag.
  const sideX = -edge.y / length;
  const sideY = edge.x / length;
  const startX = edge.x + sideX * random(-90, 90);
  const startY = edge.y + sideY * random(-90, 90);

  const steps = 4 + Math.floor(Math.random() * 2);
  const moveShare = 0.5;
  const hopEasing = "cubic-bezier(0.45, 0, 0.9, 0.6)";
  const landEasing = "cubic-bezier(0.1, 0.4, 0.3, 1)";
  const frames = [];
  let prevX = startX;
  let prevY = startY;
  let prevTilt = random(-14, 14);
  frames.push({ offset: 0, translate: `${prevX}px ${prevY}px`, rotate: `${prevTilt}deg`, easing: hopEasing });

  for (let step = 1; step <= steps; step++) {
    const segmentStart = (step - 1) / steps;
    const segmentLength = 1 / steps;
    const last = step === steps;
    const progress = step / steps;
    const zigzag = last ? 0 : (step % 2 ? 1 : -1) * random(18, 48);
    const x = startX * (1 - progress) + sideX * zigzag;
    const y = startY * (1 - progress) + sideY * zigzag;
    const tilt = last ? 0 : (step % 2 ? -1 : 1) * random(5, 13);
    const arrive = last ? 1 : segmentStart + segmentLength * moveShare;
    const lift = segmentStart + (arrive - segmentStart) / 2;

    // Mid-hop: lifted slightly and leaning, like a little step.
    frames.push({
      offset: lift,
      translate: `${(prevX + x) / 2}px ${(prevY + y) / 2 - random(12, 22)}px`,
      rotate: `${(prevTilt + tilt) / 2 + (step % 2 ? 6 : -6)}deg`,
      easing: landEasing,
    });
    frames.push({ offset: arrive, translate: `${x}px ${y}px`, rotate: `${tilt}deg`, easing: "linear" });
    // Freeze in place until the next hop starts.
    if (!last) frames.push({ offset: segmentStart + segmentLength, translate: `${x}px ${y}px`, rotate: `${tilt}deg`, easing: hopEasing });

    prevX = x;
    prevY = y;
    prevTilt = tilt;
  }
  return { frames, duration: steps * random(430, 520) };
}

// The title letters start scattered around the frame and fly back into the word.
function gatherTitle() {
  thumbnailCanvas.classList.remove("is-walking");
  for (const letter of titleChars) {
    const angle = random(0, Math.PI * 2);
    const distance = random(260, 620);
    entranceAnimations.push(letter.animate([
      {
        translate: `${Math.cos(angle) * distance}px ${Math.sin(angle) * distance}px`,
        rotate: `${random(-160, 160)}deg`,
        scale: `${random(0.4, 0.8)}`,
        opacity: 0,
        filter: "blur(6px)",
      },
      { translate: "0px 0px", rotate: "0deg", scale: "1", opacity: 1, filter: "blur(0px)" },
    ], { duration: random(1200, 1600), delay: random(0, 460), easing: "cubic-bezier(0.16, 1, 0.3, 1)", fill: "backwards" }));
  }
}

function playThumbnailEntrance() {
  thumbnailEntered = true;
  const run = ++entranceRun;
  if (reduceMotion.matches) {
    thumbnailCanvas.classList.remove("is-waiting", "is-walking");
    return;
  }

  // Give the SKIP zoom time to settle before anything starts walking.
  const startDelay = thumbnailSlide.classList.contains("is-expanding") ? 750 : 120;
  thumbnailCanvas.classList.remove("is-waiting");
  thumbnailCanvas.classList.add("is-walking");
  entranceAnimations = thumbnailWalkers.map(walker => {
    const { frames, duration } = walkKeyframes(walker);
    return walker.animate(frames, { duration, delay: startDelay + random(0, 550), fill: "backwards" });
  });

  Promise.all(entranceAnimations.map(animation => animation.finished))
    .then(() => {
      if (run !== entranceRun) return;
      bobArrow();
      gatherTitle();
    })
    .catch(() => {});
}

renderPosition(position);
window.addEventListener("resize", () => {
  // Page starts move with the screen size, so keep the same spot within the current page.
  const starts = () => [0, THUMBNAIL_START, PROFILE_START, COMPOSITION_START];
  const before = starts();
  const index = before.findLastIndex(start => position >= start);
  fitPages();
  renderPosition(starts()[index] + position - before[index]);
});

function setIntroProgress(value) {
  introDigits.textContent = String(value);
  introProgress.setAttribute("aria-label", `${value}%`);
}

if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
  setIntroProgress(100);
} else {
  const countDuration = 3200;
  // Let the intro settle on 0 for a moment before the numbers start climbing.
  const countDelay = 1000;
  // easeOutCubic: fast at first, then slows down for the last numbers
  // (gentler than easeOutExpo, so 99 doesn't linger too long before 100).
  const easeOut = t => 1 - Math.pow(1 - t, 3);
  let countStart;
  function countUp(timestamp) {
    countStart ??= timestamp;
    const elapsed = Math.min(timestamp - countStart, countDuration);
    setIntroProgress(Math.floor(easeOut(elapsed / countDuration) * 100));
    if (elapsed < countDuration) requestAnimationFrame(countUp);
    // Once 100 is reached, hold it briefly, then move on to the thumbnail banner (as if SKIP were pressed).
    else setTimeout(leaveIntro, 600);
  }
  // Start counting only once the site is actually on screen: the page has finished loading
  // (so the intro is drawn) and its tab is the one being viewed, not opened in the background.
  function startCountWhenShown() {
    if (document.readyState !== "complete") {
      window.addEventListener("load", startCountWhenShown, { once: true });
    } else if (document.visibilityState !== "visible") {
      document.addEventListener("visibilitychange", startCountWhenShown, { once: true });
    } else {
      setTimeout(() => requestAnimationFrame(countUp), countDelay);
    }
  }
  startCountWhenShown();
}

page.addEventListener("pointerdown", event => {
  if (event.pointerType === "mouse" && event.button !== 0) return;
  if (event.target.closest(".profile__topbar")) return;
  drag = {
    pointerId: event.pointerId,
    startX: event.clientX,
    startY: event.clientY,
    startPosition: position,
    moved: false,
  };
});

window.addEventListener("pointermove", event => {
  if (!drag || event.pointerId !== drag.pointerId) return;
  const deltaX = event.clientX - drag.startX;
  const deltaY = event.clientY - drag.startY;
  if (Math.abs(deltaY) < 3 || Math.abs(deltaY) < Math.abs(deltaX)) return;
  drag.moved = true;
  renderPosition(drag.startPosition + deltaY / pageScale);
});

function finishDrag(event) {
  if (!drag || event.pointerId !== drag.pointerId) return;
  if (drag.moved) {
    suppressClick = true;
    window.setTimeout(() => { suppressClick = false; }, 0);
  }
  drag = null;
}

window.addEventListener("pointerup", finishDrag);
window.addEventListener("pointercancel", finishDrag);

// Dragging a thumbnail link moves the page instead of dragging the link itself.
compositionCards.addEventListener("dragstart", event => event.preventDefault());
// Drop focus after a pointer click so the hover overlay does not stay open (keyboard clicks have detail 0).
compositionCards.addEventListener("click", event => {
  if (event.detail > 0) event.target.closest(".composition__overlay a")?.blur();
});

page.addEventListener("click", event => {
  if (!suppressClick) return;
  event.preventDefault();
  event.stopPropagation();
  suppressClick = false;
}, true);

for (const link of navLinks) {
  link.addEventListener("click", event => {
    event.preventDefault();
    renderPosition(startingPosition(link.getAttribute("href")));
  });
}

introSkip.addEventListener("click", leaveIntro);

function leaveIntro() {
  // The thumbnail grows from a small card over the intro until it fills the screen;
  // from there the visitor scrolls on to the next pages.
  if (introLeft) return;
  introUnlocked = true;
  if (!reduceMotion.matches) {
    thumbnailSlide.classList.remove("is-expanding");
    void thumbnailSlide.offsetWidth;
    thumbnailSlide.classList.add("is-expanding");
  }
  renderPosition(THUMBNAIL_START);
}

thumbnailSlide.addEventListener("animationend", event => {
  if (event.animationName === "thumbnail-expand") thumbnailSlide.classList.remove("is-expanding");
});

function spinTopbarFlower() {
  topbarFlower.getAnimations().forEach(animation => animation.cancel());
  topbarFlower.animate(
    [{ transform: "rotate(0deg)" }, { transform: "rotate(360deg)" }],
    { duration: 650, easing: "ease-in-out" },
  );
}

function playTopbarIntro() {
  topbarIntroPlayed = true;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  // Fold the menu away, hold a beat, then open it again; a click in between cancels the rest.
  topbarIntroTimers = [
    setTimeout(() => {
      spinTopbarFlower();
      portfolioMenu.classList.add("is-collapsed");
    }, 250),
    setTimeout(() => {
      spinTopbarFlower();
      portfolioMenu.classList.remove("is-collapsed");
    }, 1150),
  ];
}

topbarToggle.addEventListener("click", () => {
  topbarIntroTimers.forEach(clearTimeout);
  topbarIntroTimers = [];
  // The wiggle hint has done its job once the button has been clicked; stop it for good.
  topbarToggle.classList.remove("is-hinting");
  topbarFlower.getAnimations().forEach(animation => animation.cancel());
  if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    topbarFlower.animate(
      [{ transform: "rotate(0deg)" }, { transform: "rotate(360deg)" }],
      { duration: 650, easing: "ease-in-out" },
    );
  }

  const collapsed = portfolioMenu.classList.toggle("is-collapsed");
  portfolioMenu.inert = collapsed;
  portfolioMenu.setAttribute("aria-hidden", String(collapsed));
  topbarToggle.setAttribute("aria-expanded", String(!collapsed));
  topbarToggle.setAttribute("aria-label", collapsed ? "메뉴 보이기" : "메뉴 숨기기");
});

document.addEventListener("wheel", event => {
  if (event.ctrlKey || event.metaKey || Math.abs(event.deltaY) < Math.abs(event.deltaX)) return;
  event.preventDefault();
  // Scrolling never leaves the intro on its own; only the SKIP button opens the way on.
  renderPosition(position + event.deltaY / pageScale);
}, { passive: false });
