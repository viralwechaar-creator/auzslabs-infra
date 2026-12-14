const storageKey = "june-stamp-card-v1";
const goal = 3;
const cafeDate = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Kolkata",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const visitButton = document.querySelector("#stamp-visit");
const download = document.querySelector("#postcard-download");
const count = document.querySelector("#stamp-count");
const status = document.querySelector("#stamp-status");
const slots = document.querySelectorAll(".stamp-slots li");

function readVisits() {
  const saved = JSON.parse(localStorage.getItem(storageKey) || "[]");
  if (!Array.isArray(saved)) return [];
  return [...new Set(saved.filter(date => typeof date === "string"))].slice(0, goal);
}

function render(visits) {
  const complete = visits.length >= goal;
  const visitedToday = visits.includes(cafeDate.format(new Date()));

  count.textContent = `${visits.length} / ${goal} collected`;
  slots.forEach((slot, index) => {
    const earned = index < visits.length;
    slot.classList.toggle("earned", earned);
    slot.lastElementChild.textContent = `Stamp ${index + 1}, ${earned ? "collected" : "empty"}`;
  });

  visitButton.hidden = complete;
  visitButton.disabled = visitedToday;
  download.hidden = !complete;
  status.textContent = complete
    ? "Your postcard is ready."
    : visitedToday
      ? "Today’s stamp is in. Come back on another day for the next one."
      : "";
}

function refresh() {
  try {
    render(readVisits());
  } catch {
    visitButton.hidden = true;
    download.hidden = true;
    status.textContent = "This browser couldn’t load your stamp card.";
  }
}

visitButton.addEventListener("click", () => {
  try {
    const visits = readVisits();
    const today = cafeDate.format(new Date());
    const stampAdded = visits.length < goal && !visits.includes(today);
    if (stampAdded) {
      visits.push(today);
      localStorage.setItem(storageKey, JSON.stringify(visits));
    }
    render(visits);
    if (stampAdded && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      slots[visits.length - 1].animate(
        [{ scale: 1.22, rotate: "-8deg" }, { scale: 1, rotate: "0deg" }],
        { duration: 370, easing: "cubic-bezier(.2,.75,.25,1)" }
      );
    }
  } catch {
    status.textContent = "This browser couldn’t save your stamp. Check your browser storage settings.";
  }
});

window.addEventListener("focus", refresh);
window.addEventListener("storage", event => {
  if (event.key === storageKey || event.key === null) refresh();
});

refresh();
