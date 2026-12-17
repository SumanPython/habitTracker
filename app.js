const STORAGE_KEY = "habitTracker.habits";

const habitForm = document.querySelector("#habit-form");
const habitNameInput = document.querySelector("#habit-name");
const habitList = document.querySelector("#habit-list");
const emptyState = document.querySelector("#empty-state");
const todayLabel = document.querySelector("#today");

let habits = loadHabits();

function getLocalDateKey(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function parseDateKey(dateKey) {
  const [year, month, day] = dateKey.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function addDays(date, amount) {
  const nextDate = new Date(date);
  nextDate.setDate(nextDate.getDate() + amount);
  return nextDate;
}

function loadHabits() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

function saveHabits() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(habits));
}

function calculateStreak(completedDates) {
  const completed = new Set(completedDates || []);
  let cursor = parseDateKey(getLocalDateKey());

  if (!completed.has(getLocalDateKey(cursor))) {
    cursor = addDays(cursor, -1);
  }

  let streak = 0;
  while (completed.has(getLocalDateKey(cursor))) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }

  return streak;
}

function render() {
  const todayKey = getLocalDateKey();
  habitList.replaceChildren();
  emptyState.classList.toggle("hidden", habits.length > 0);

  habits.forEach((habit) => {
    const isDoneToday = (habit.completedDates || []).includes(todayKey);
    const streak = calculateStreak(habit.completedDates);

    const card = document.createElement("article");
    card.className = `habit-card${isDoneToday ? " done" : ""}`;

    const details = document.createElement("div");
    const name = document.createElement("h2");
    name.className = "habit-name";
    name.textContent = habit.name;

    const streakText = document.createElement("p");
    streakText.className = "streak";
    streakText.textContent = `${streak} day${streak === 1 ? "" : "s"} streak`;
    details.append(name, streakText);

    const actions = document.createElement("div");
    actions.className = "habit-actions";

    const doneButton = document.createElement("button");
    doneButton.type = "button";
    doneButton.className = "done-button";
    doneButton.textContent = isDoneToday ? "Done" : "Mark Done";
    doneButton.setAttribute("aria-pressed", String(isDoneToday));
    doneButton.addEventListener("click", () => toggleHabit(habit.id));

    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.className = "delete-button";
    deleteButton.textContent = "\u00d7";
    deleteButton.title = `Delete ${habit.name}`;
    deleteButton.setAttribute("aria-label", `Delete ${habit.name}`);
    deleteButton.addEventListener("click", () => deleteHabit(habit.id));

    actions.append(doneButton, deleteButton);
    card.append(details, actions);
    habitList.append(card);
  });
}

function toggleHabit(id) {
  const todayKey = getLocalDateKey();
  const habit = habits.find((item) => item.id === id);
  if (!habit) return;

  const completedDates = new Set(habit.completedDates || []);
  if (completedDates.has(todayKey)) {
    completedDates.delete(todayKey);
  } else {
    completedDates.add(todayKey);
  }

  habit.completedDates = [...completedDates].sort();
  saveHabits();
  render();
}

function deleteHabit(id) {
  habits = habits.filter((habit) => habit.id !== id);
  saveHabits();
  render();
}

habitForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const name = habitNameInput.value.trim();
  if (!name) return;

  habits.unshift({
    id: typeof crypto?.randomUUID === "function" ? crypto.randomUUID() : String(Date.now()),
    name,
    completedDates: []
  });

  habitNameInput.value = "";
  saveHabits();
  render();
  habitNameInput.focus();
});

todayLabel.textContent = new Intl.DateTimeFormat(undefined, {
  weekday: "short",
  month: "short",
  day: "numeric"
}).format(new Date());

render();
