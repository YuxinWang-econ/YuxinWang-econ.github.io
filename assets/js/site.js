const theme = document.querySelector(".theme-toggle");
const menu = document.querySelector(".menu-toggle");
const header = document.querySelector(".site-header");
const root = document.documentElement;

function labelTheme() {
  const next = root.dataset.theme === "light" ? "dark" : "light";
  theme.setAttribute("aria-label", "Switch to " + next + " mode");
}

labelTheme();
theme.hidden = false;
theme.addEventListener("click", () => {
  root.dataset.theme = root.dataset.theme === "light" ? "dark" : "light";
  labelTheme();
  try { localStorage.setItem("yw-theme", root.dataset.theme); } catch {}
});

function openMenu(open) {
  menu.setAttribute("aria-expanded", String(open));
  menu.setAttribute("aria-label", open ? "Close navigation" : "Open navigation");
  header.classList.toggle("menu-open", open);
}

menu.hidden = false;
header.classList.add("menu-ready");
menu.addEventListener("click", event => {
  const open = menu.getAttribute("aria-expanded") !== "true";
  openMenu(open);
  if (open && event.detail === 0) header.querySelector("nav a").focus();
});
document.addEventListener("keydown", event => {
  if (event.key === "Escape" && header.classList.contains("menu-open")) {
    openMenu(false);
    menu.focus();
  }
});
document.addEventListener("click", event => {
  if (!header.contains(event.target) || event.target.closest("a")) openMenu(false);
});
header.addEventListener("focusout", event => {
  if (event.relatedTarget && !header.contains(event.relatedTarget)) openMenu(false);
});
matchMedia("(max-width: 760px)").addEventListener("change", () => openMenu(false));
