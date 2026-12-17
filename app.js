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

function getLast7Days() {
  const today = parseDateKey(getLocalDateKey());
  return Array.from({ length: 7 }, (_, index) => addDays(today, index - 6));
}

function render() {
  const todayKey = getLocalDateKey();
  habitList.replaceChildren();
  emptyState.classList.toggle("hidden", habits.length > 0);

  habits.forEach((habit) => {
    const completedDates = new Set(habit.completedDates || []);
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

    const weeklyView = document.createElement("div");
    weeklyView.className = "weekly-view";
    weeklyView.setAttribute("aria-label", `Last 7 days for ${habit.name}`);

    getLast7Days().forEach((date) => {
      const dateKey = getLocalDateKey(date);
      const isCompleted = completedDates.has(dateKey);
      const isToday = dateKey === todayKey;

      const day = document.createElement("button");
      day.type = "button";
      day.className = `week-day${isCompleted ? " completed" : ""}${isToday ? " today" : ""}`;
      day.title = `${new Intl.DateTimeFormat(undefined, {
        weekday: "long",
        month: "short",
        day: "numeric"
      }).format(date)}${isCompleted ? " - completed" : " - not completed"}`;
      day.setAttribute("aria-label", day.title);
      day.setAttribute("aria-pressed", String(isCompleted));
      day.addEventListener("click", () => toggleHabitDate(habit.id, dateKey));

      const weekday = document.createElement("span");
      weekday.className = "week-day-name";
      weekday.textContent = new Intl.DateTimeFormat(undefined, {
        weekday: "short"
      }).format(date).slice(0, 2);

      const box = document.createElement("span");
      box.className = "week-box";
      box.setAttribute("aria-hidden", "true");

      day.append(weekday, box);
      weeklyView.append(day);
    });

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
    card.append(details, weeklyView, actions);
    habitList.append(card);
  });
}

function toggleHabit(id) {
  const todayKey = getLocalDateKey();
  const habit = habits.find((item) => item.id === id);
  if (!habit) return;

  const completedDates = new Set(habit.completedDates || []);
  toggleCompletedDate(completedDates, todayKey);

  habit.completedDates = [...completedDates].sort();
  saveHabits();
  render();
}

function toggleHabitDate(id, dateKey) {
  const habit = habits.find((item) => item.id === id);
  if (!habit) return;

  const completedDates = new Set(habit.completedDates || []);
  toggleCompletedDate(completedDates, dateKey);

  habit.completedDates = [...completedDates].sort();
  saveHabits();
  render();
}

function toggleCompletedDate(completedDates, dateKey) {
  if (completedDates.has(dateKey)) {
    completedDates.delete(dateKey);
  } else {
    completedDates.add(dateKey);
  }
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
