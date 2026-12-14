const products = {
  berry: { title: 'Blue City Berry', image: 'assets/new-home/berry-cutout.webp', description: 'A tangy Greek frozen yogurt swirl with blueberry compote and a handful of berries. Sample menu price: ₹229.' },
  honey: { title: 'Honey & Almond', image: 'assets/new-home/honey-cutout.webp', description: 'Creamy Greek frozen yogurt with golden honey and toasted almonds. Sample menu price: ₹199.' },
  pistachio: { title: 'Pistachio Crunch', image: 'assets/new-home/pistachio-cutout.webp', description: 'A frozen yogurt swirl finished with crushed roasted pistachios. Sample menu price: ₹249.' }
};
const dialog = document.querySelector('.product-dialog');
const dialogMotionPreference = matchMedia('(prefers-reduced-motion: reduce)');
let dialogOpenRect = null;

function dialogOriginTransform() {
  const rect = dialog.getBoundingClientRect();
  const scaleX = Math.max(dialogOpenRect.width / rect.width, 0.05);
  const scaleY = Math.max(dialogOpenRect.height / rect.height, 0.05);
  const originX = (dialogOpenRect.left + dialogOpenRect.width / 2) - (rect.left + rect.width / 2);
  const originY = (dialogOpenRect.top + dialogOpenRect.height / 2) - (rect.top + rect.height / 2);
  return `translate(${originX}px, ${originY}px) scale(${scaleX}, ${scaleY})`;
}

function closeDialogAnimated() {
  if (!dialog.open) return;
  if (dialogMotionPreference.matches || !dialogOpenRect) { dialog.close(); return; }
  const anim = dialog.animate([
    { transform: 'translate(0, 0) scale(1, 1)', opacity: 1 },
    { transform: dialogOriginTransform(), opacity: 0 },
  ], { duration: 360, easing: 'cubic-bezier(.22,1,.36,1)' });
  anim.onfinish = () => dialog.close();
}

document.querySelectorAll('[data-product]').forEach(button => button.addEventListener('click', () => {
  const item = products[button.dataset.product];
  dialog.querySelector('#dialog-title').textContent = item.title;
  dialog.querySelector('.dialog-description').textContent = item.description;
  const image = dialog.querySelector('.dialog-image');
  image.src = item.image;
  image.alt = item.title;

  dialogOpenRect = button.getBoundingClientRect();
  dialog.showModal();

  if (!dialogMotionPreference.matches) {
    dialog.animate([
      { transform: dialogOriginTransform(), opacity: 0 },
      { transform: 'translate(0, 0) scale(1, 1)', opacity: 1 },
    ], { duration: 420, easing: 'cubic-bezier(.22,1,.36,1)' });
  }
}));
dialog.querySelector('.dialog-close').addEventListener('click', closeDialogAnimated);
dialog.addEventListener('click', event => { if (event.target === dialog) closeDialogAnimated(); });
dialog.addEventListener('cancel', event => {
  if (!dialogMotionPreference.matches && dialogOpenRect) {
    event.preventDefault();
    closeDialogAnimated();
  }
});
const rituals = [
  { heading: 'Yogurt beyond <em>the ordinary</em>', text: 'Start with the swirl. Add a little fruit. Give it some crunch. June makes every cup yours.' },
  { heading: 'A little fruit, <em>a lot of joy</em>', text: 'Blueberries, strawberries and seasonal favourites bring brightness to every spoonful.' },
  { heading: 'Finish with <em>your favourite</em>', text: 'From pistachio crunch to honey drizzle, the last little touch is entirely yours.' }
];
let ritualIndex = 0;
document.querySelectorAll('[data-ritual-dir]').forEach(button => button.addEventListener('click', () => {
  ritualIndex = (ritualIndex + Number(button.dataset.ritualDir) + rituals.length) % rituals.length;
  document.querySelector('.discovery-foot h3').innerHTML = rituals[ritualIndex].heading;
  document.querySelector('.discovery-foot p').textContent = rituals[ritualIndex].text;
  document.querySelector('.discovery-foot > span').textContent = `(0${ritualIndex + 1})`;
}));
const notes = [
  'We brought a little Greek inspiration to the Blue City, then made it yours: one swirl, one topping, one happy pause at a time.',
  'Some days call for berries. Some for honey and crunch. Every day has room for a little June.',
  'Find us on 3rd C Road. Bring a friend, pick your toppings, and stay for another spoonful.'
];
let noteIndex = 0;
const noteSection = document.querySelector('.note-section');
const noteQuote = noteSection.querySelector('blockquote');
const noteDots = noteSection.querySelector('.note-dots');
let noteChanging = false;
let noteTimer;
function changeNote(direction) {
  if (noteChanging) return;
  noteChanging = true;
  const next = (noteIndex + direction + notes.length) % notes.length;
  const finish = () => {
    noteIndex = next;
    noteQuote.textContent = notes[noteIndex];
    noteDots.textContent = notes.map((_, index) => index === noteIndex ? '●' : '·').join(' ');
    noteQuote.classList.remove('note-exit');
    noteChanging = false;
  };
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) finish();
  else {
    noteQuote.classList.add('note-exit');
    setTimeout(finish, 320);
  }
}
function restartNoteTimer() {
  clearInterval(noteTimer);
  noteTimer = setInterval(() => {
    const bounds = noteSection.getBoundingClientRect();
    if (document.visibilityState === 'visible' && bounds.top < innerHeight && bounds.bottom > 0) changeNote(1);
  }, 6000);
}
document.querySelectorAll('[data-note-dir]').forEach(button => button.addEventListener('click', () => {
  changeNote(Number(button.dataset.noteDir));
  restartNoteTimer();
}));
noteSection.addEventListener('mouseenter', () => clearInterval(noteTimer));
noteSection.addEventListener('mouseleave', restartNoteTimer);
noteSection.addEventListener('focusin', () => clearInterval(noteTimer));
noteSection.addEventListener('focusout', event => {
  if (!noteSection.contains(event.relatedTarget)) restartNoteTimer();
});
restartNoteTimer();
