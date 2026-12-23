/* The text of your real-life tasks. It stays on this device (localStorage).
   Kept simple for now: you can rename a task at any time, but the number of
   tasks is fixed when a game starts. Adding or removing needs a new order. */
const KEY = 'longorbit.tasks';

// Sample tasks, until the player writes their own
export const TASKS0 = ['30 minutes of Godot', 'Answer two late emails', 'Walk for 20 minutes'];

let texts = null;

// The saved list, or the sample tasks. Storage can be blocked: never crash on it
export function loadTasks() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    if (Array.isArray(saved) && saved.length) texts = saved.map(String);
    else texts = [...TASKS0];
  } catch (e) {
    texts = [...TASKS0];
  }
  return texts;
}

// The text to show for task i of the current game
export const taskText = i => texts[i] ?? 'Task ' + (i + 1);

export function renameTask(i, text) {
  texts[i] = text;
  try {
    localStorage.setItem(KEY, JSON.stringify(texts));
  } catch (e) {
    // Private window or full storage: the new name lives until the page reloads
  }
}
