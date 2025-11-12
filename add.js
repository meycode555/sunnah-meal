const { ipcRenderer } = require('electron');

function addMeal() {
  const name = document.getElementById('name_input').value.trim();
  const ingredient = document.getElementById('ingredient_input').value.trim();

  if (!name || !ingredient) {
    alert('Please fill in both fields!');
    return;
  }

  const meal = { name, ingredient };
  ipcRenderer.send('meal:add', meal);
}