if (typeof require === 'function') {
  const { ipcRenderer } = require('electron');

  ipcRenderer.on('meal:clear', () => {
    console.log('IPC: "meal:clear" command received');
    clearPlan();
  });

  ipcRenderer.on('meal:add', (e, meal) => {
    console.log('IPC: "meal:add" command received', meal);
    const newMeal = {
      day: "Not Assigned",
      title: meal.name,
      image: "",
      id: new Date().getTime()
    };
    addToMealPlan(newMeal);
    alert(`"${meal.name}" has been added to your plan!`);
  });
  
  ipcRenderer.on('show:about', () => {
     console.log('IPC: "show:about" command received');
     showTab('about');
  });
}

const apiKey = "153ed267f6fe4cc1978d7d8576103378";

const ingredientInput = document.getElementById("ingredientInput");
const searchBtn = document.getElementById("searchBtn");
const recipesContainer = document.getElementById("recipesContainer");
const mealPlanContainer = document.getElementById("mealPlan");
const loadingEl = document.getElementById("loading");
const filterSelect = document.getElementById("filterSelect");

const tabSearch = document.getElementById("tabSearch");
const tabPlan = document.getElementById("tabPlan");
const tabAbout = document.getElementById("tabAbout");
const searchSection = document.getElementById("searchSection");
const planSection = document.getElementById("planSection");
const aboutSection = document.getElementById("aboutSection");

const clearPlanBtn = document.getElementById("clearPlanBtn");
const exportBtn = document.getElementById("exportBtn");
const importBtn = document.getElementById("importBtn");
const importFile = document.getElementById("importFile");

let mealPlan = JSON.parse(localStorage.getItem("mealPlan")) || [];

function showTab(tabName) {
  searchSection.style.display = "none";
  planSection.style.display = "none";
  aboutSection.style.display = "none";
  tabSearch.classList.remove("active");
  tabPlan.classList.remove("active");
  tabAbout.classList.remove("active");

  if (tabName === "search") {
    searchSection.style.display = "block";
    tabSearch.classList.add("active");
  } else if (tabName === "plan") {
    planSection.style.display = "block";
    tabPlan.classList.add("active");
  } else if (tabName === "about") {
    aboutSection.style.display = "block";
    tabAbout.classList.add("active");
  }
}

tabSearch.addEventListener("click", () => showTab("search"));
tabPlan.addEventListener("click", () => showTab("plan"));
tabAbout.addEventListener("click", () => showTab("about"));

function slugifyTitle(title) {
  return encodeURIComponent(title.trim().toLowerCase().replace(/\s+/g, '-').replace(/[^\w\-]+/g, ''));
}

function showLoading(show) {
  loadingEl.style.display = show ? "block" : "none";
}

async function searchRecipes(ingredient, number = 8, filter = "") {
  showLoading(true);
  recipesContainer.innerHTML = "";
  try {
    let url = `https://api.spoonacular.com/recipes/findByIngredients?apiKey=${apiKey}&ingredients=${encodeURIComponent(ingredient)}&number=${number}`;
    if (filter) {
      url += `&diet=${encodeURIComponent(filter)}`;
    }
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status} - Check your API Key`);
    const data = await res.json();
    return data;
  } catch (err) {
    console.error("Search error:", err);
    alert("Error while fetching recipes. Try again later or check your API key.");
    return [];
  } finally {
    showLoading(false);
  }
}

function renderRecipeCards(recipes) {
  recipesContainer.innerHTML = "";
  if (!recipes || recipes.length === 0) {
    recipesContainer.innerHTML = "<p>No recipes found. Try another ingredient.</p>";
    return;
  }

  recipes.forEach(recipe => {
    const card = document.createElement("div");
    card.className = "recipe-card";

    const img = document.createElement("img");
    img.src = recipe.image || "";
    img.alt = recipe.title || "Recipe image";

    const title = document.createElement("h3");
    title.textContent = recipe.title || "Untitled";

    const info = document.createElement("p");
    info.innerHTML = `<b>Used:</b> ${recipe.usedIngredientCount || 0} &nbsp; • &nbsp; <b>Missed:</b> ${recipe.missedIngredientCount || 0}`;

    const actions = document.createElement("div");
    actions.className = "recipe-actions";

    const btnDetails = document.createElement("button");
    btnDetails.textContent = "View Details";
    btnDetails.className = "small";
    btnDetails.addEventListener("click", () => viewRecipeDetails(recipe.id));

    const btnOnline = document.createElement("button");
    btnOnline.textContent = "View Online";
    btnOnline.className = "small";
    btnOnline.addEventListener("click", () => {
      const slug = slugifyTitle(recipe.title || "recipe");
      const url = `https://spoonacular.com/recipes/${slug}-${recipe.id}`;
      window.open(url, "_blank");
    });

    const btnAdd = document.createElement("button");
    btnAdd.textContent = "Add to Plan";
    
    // CHANGED THIS LINE: It now calls the modified function
    btnAdd.addEventListener("click", () => autoAddToPlan(recipe));

    actions.appendChild(btnDetails);
    actions.appendChild(btnOnline);
    actions.appendChild(btnAdd);

    card.appendChild(img);
    card.appendChild(title);
    card.appendChild(info);
    card.appendChild(actions);

    recipesContainer.appendChild(card);
  });
}

async function viewRecipeDetails(id) {
  showLoading(true);
  try {
    const url = `https://api.spoonacular.com/recipes/${id}/information?apiKey=${apiKey}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const summary = (data.summary || "").replace(/<[^>]*>?/gm, "");
    const message = `🍴 ${data.title}\n\nReady in: ${data.readyInMinutes || '-'} mins\nServings: ${data.servings || '-'}\n\nIngredients:\n${(data.extendedIngredients || []).map(i => `- ${i.original}`).join('\n')}\n\nSummary:\n${summary}`;
    alert(message);
  } catch (err) {
    console.error("Details error:", err);
    alert("Cannot fetch recipe details right now.");
  } finally {
    showLoading(false);
  }
}

// Renamed from promptAddToPlan to autoAddToPlan
function autoAddToPlan(recipe) {
  const day = "Unassigned";

  addToMealPlan({ day, title: recipe.title, image: recipe.image, id: recipe.id });

  console.log(`Added "${recipe.title}" to plan.`);

  showTab('plan');
}

// but is kept for the "Edit" button.
function promptAddToPlan(recipe) {
  const defaultDay = getEmptyDay() || "Monday";
  let day = prompt("Which day do you want to add this recipe to? (e.g. Monday)", defaultDay);
  if (!day) return;
  day = day.trim();
  addToMealPlan({ day, title: recipe.title, image: recipe.image, id: recipe.id });
}

function getEmptyDay() {
  const days = ["Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sunday"];
  for (const d of days) {
    if (!mealPlan.some(m => m.day.toLowerCase() === d.toLowerCase())) return d;
  }
  return null;
}

function addToMealPlan(item) {
  mealPlan.push(item);
  saveAndRenderPlan();
}

function editMeal(index) {
  const item = mealPlan[index];
  const newDay = prompt("Change day for this meal:", item.day);
  if (newDay && newDay.trim()) {
    mealPlan[index].day = newDay.trim();
    saveAndRenderPlan();
  }
}

function deleteMeal(index) {
  if (!confirm("Delete this meal from plan?")) return;
  mealPlan.splice(index, 1);
  saveAndRenderPlan();
}

function clearPlan() {
  if (!confirm("Are you sure you want to clear your entire meal plan?")) return;
  mealPlan = [];
  saveAndRenderPlan();
}

function saveAndRenderPlan() {
  localStorage.setItem("mealPlan", JSON.stringify(mealPlan));
  renderMealPlan();
}

function renderMealPlan() {
  mealPlanContainer.innerHTML = "";
  if (!mealPlan || mealPlan.length === 0) {
    mealPlanContainer.innerHTML = "<p>Your meal plan is empty. Add recipes from Search.</p>";
    return;
  }

  mealPlan.forEach((m, idx) => {
    const card = document.createElement("div");
    card.className = "meal-card";

    const img = document.createElement("img");
    img.src = m.image || "";
    img.alt = m.title || "Meal image";

    const title = document.createElement("h3");
    title.textContent = m.title || "Untitled";

    const day = document.createElement("p");
    day.innerHTML = `<b>Day:</b> ${m.day || "-"}`;

    const actions = document.createElement("div");
    actions.className = "recipe-actions";

    const btnEdit = document.createElement("button");
    btnEdit.textContent = "Edit";
    btnEdit.className = "small";
    btnEdit.addEventListener("click", () => editMeal(idx));

    const btnDelete = document.createElement("button");
    btnDelete.textContent = "Delete";
    btnDelete.className = "small";
    btnDelete.addEventListener("click", () => deleteMeal(idx));

    actions.appendChild(btnEdit);
    actions.appendChild(btnDelete);

    card.appendChild(img);
    card.appendChild(title);
    card.appendChild(day);
    card.appendChild(actions);

    mealPlanContainer.appendChild(card);
  });
}

function exportPlan() {
  const data = JSON.stringify(mealPlan, null, 2);
  const blob = new Blob([data], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "sunnah-meal-plan.json";
  a.click();
  URL.revokeObjectURL(url);
}

function importPlanFile(file) {
  const reader = new FileReader();
  reader.onload = (e) => {
    try {
      const obj = JSON.parse(e.target.result);
      if (!Array.isArray(obj)) throw new Error("Invalid format");
      mealPlan = obj;
      saveAndRenderPlan();
      alert("Import successful!");
    } catch (err) {
      alert("Invalid JSON file. Import failed.");
      console.error(err);
    }
  };
  reader.readAsText(file);
}

searchBtn.addEventListener("click", async () => {
  const ingredient = ingredientInput.value.trim();
  const filter = filterSelect.value;
  if (!ingredient) { alert("Please enter an ingredient (e.g. dates)."); return; }
  const results = await searchRecipes(ingredient, 12, filter);
  renderRecipeCards(results);
});

filterSelect.addEventListener("change", async () => {
  const ingredient = ingredientInput.value.trim();
  if (ingredient) {
    const results = await searchRecipes(ingredient, 12, filterSelect.value);
    renderRecipeCards(results);
  }
});

clearPlanBtn.addEventListener("click", clearPlan);
exportBtn.addEventListener("click", exportPlan);
importBtn.addEventListener("click", () => importFile.click());
importFile.addEventListener("change", (ev) => {
  const f = ev.target.files[0];
  if (f) importPlanFile(f);
});

document.addEventListener("DOMContentLoaded", () => {
  renderMealPlan();
  showTab("search");
});