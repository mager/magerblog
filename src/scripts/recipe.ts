const recipeKey = `recipe-checked-${window.location.pathname}`;
let saved: Record<string, boolean> = {};
try {
  const value: unknown = JSON.parse(localStorage.getItem(recipeKey) || "{}");
  if (value && typeof value === "object" && !Array.isArray(value)) {
    saved = Object.fromEntries(
      Object.entries(value).filter(
        ([key, checked]) => /^\d+$/.test(key) && checked === true,
      ),
    );
  }
} catch {
  /* Ingredient controls work without persistent storage. */
}
const persist = () => {
  try {
    localStorage.setItem(recipeKey, JSON.stringify(saved));
  } catch {
    /* Keep the in-memory state. */
  }
};
const ingredients = document.querySelectorAll<HTMLLIElement>(
  ".recipe-ingredients li",
);
ingredients.forEach((li, index) => {
  const label = document.createElement("label");
  label.className = "ingredient-label";
  const text = document.createElement("span");
  text.append(...li.childNodes);
  const checkbox = document.createElement("input");
  checkbox.type = "checkbox";
  checkbox.className = "ingredient-check";
  checkbox.checked = saved[index] === true;
  li.classList.toggle("checked", checkbox.checked);
  label.append(checkbox, text);
  li.append(label);
  checkbox.addEventListener("change", () => {
    li.classList.toggle("checked", checkbox.checked);
    saved[index] = checkbox.checked;
    persist();
  });
});
// Copy plain recipe text, without photo captions or interactive controls.
function copyText(node: Element): string {
  const clone = node.cloneNode(true) as Element;
  clone.querySelectorAll('img, figure, button, svg, audio, video').forEach(item => item.remove());
  clone.querySelectorAll('br').forEach(item => item.replaceWith('\n'));
  clone.querySelectorAll('p, li').forEach(item => item.append('\n'));
  return (clone.textContent || '').split('\n').map(line => line.replace(/\s+/g, ' ').trim()).filter(Boolean).join('\n');
}
function createCopyButton(kind: 'ingredients' | 'instructions', status: HTMLElement, getText: () => string): HTMLButtonElement {
  const copy = document.createElement('button');
  copy.type = 'button';
  copy.className = 'ingredients-action';
  copy.textContent = `Copy ${kind}`;
  copy.addEventListener('click', async () => {
    copy.disabled = true;
    try {
      await navigator.clipboard.writeText(getText());
      status.textContent = `${kind === 'ingredients' ? 'Ingredients' : 'Instructions'} copied.`;
    } catch {
      status.textContent = `Copy unavailable. Select the ${kind} and copy them manually.`;
    } finally {
      copy.disabled = false;
    }
  });
  return copy;
}
const section = document.querySelector(".recipe-ingredients");
if (section && ingredients.length) {
  const toolbar = document.createElement("div");
  toolbar.className = "ingredients-toolbar";
  const status = document.createElement("p");
  status.className = "ingredients-status";
  status.setAttribute("role", "status");
  const copy = createCopyButton("ingredients", status, () =>
    Array.from(section.querySelectorAll("h3, li"), node =>
      node.tagName === "H3" ? `\n${copyText(node)}` : `- ${copyText(node)}`,
    ).join("\n").trim(),
  );
  const clear = document.createElement("button");
  clear.type = "button";
  clear.className = "ingredients-action";
  clear.textContent = "Clear checks";
  clear.addEventListener("click", () => {
    saved = {};
    ingredients.forEach((li) => {
      li.classList.remove("checked");
      const checkbox = li.querySelector<HTMLInputElement>("input");
      if (checkbox) checkbox.checked = false;
    });
    persist();
    status.textContent = "Ingredient checks cleared.";
  });
  const progress = document.createElement("span");
  progress.className = "ingredients-progress";
  progress.setAttribute("role", "status");
  const updateProgress = () => {
    const count = Array.from(ingredients).filter(li => li.querySelector<HTMLInputElement>("input")?.checked).length;
    const ready = count === ingredients.length;
    progress.textContent = ready ? "Everything ready. Let’s cook." : `${count} of ${ingredients.length} ready`;
    section.classList.toggle("all-ready", ready);
  };
  section.addEventListener("change", updateProgress);
  clear.addEventListener("click", updateProgress);
  updateProgress();
  toolbar.append(copy, clear, progress);
  const heading = section.querySelector("h2");
  if (heading) heading.after(toolbar, status);
  else section.prepend(toolbar, status);
}

const method = document.querySelector('.recipe-instructions');
const steps = method?.querySelectorAll('.recipe-steps > li');
if (method && steps?.length) {
  const toolbar = document.createElement('div');
  toolbar.className = 'instructions-toolbar';
  const status = document.createElement('p');
  status.className = 'instructions-status';
  status.setAttribute('role', 'status');
  toolbar.append(createCopyButton('instructions', status, () =>
    Array.from(steps, (step, index) => `${index + 1}. ${copyText(step)}`).join('\n\n'),
  ));
  const heading = method.querySelector('h2');
  if (heading) heading.after(toolbar, status);
  else method.prepend(toolbar, status);
}

const printButton = document.querySelector<HTMLButtonElement>('[data-recipe-print]');
if (printButton) {
  printButton.hidden = false;
  printButton.addEventListener('click', () => window.print());
}

const recipeStops = Array.from(document.querySelectorAll<HTMLElement>(
  '.recipe-ingredients, .recipe-instructions .recipe-steps > li',
));
let recipeStop = -1;
let lastJumpY: number | undefined;

const jumpThroughRecipe = (direction: number) => {
  if (!recipeStops.length) return;
  // After manual scrolling or a section link, continue from the visible step.
  // Keep the explicit index otherwise, including near the bottom of the page
  // where the browser cannot align the final steps to the top of the viewport.
  if (lastJumpY !== window.scrollY) {
    const padding = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
    recipeStop = recipeStops.findLastIndex(stop => {
      const margin = parseFloat(getComputedStyle(stop).scrollMarginTop) || 0;
      return stop.getBoundingClientRect().top <= padding + margin + 2;
    });
  }
  const next = Math.max(0, Math.min(recipeStops.length - 1, recipeStop + direction));
  if (direction < 0 && recipeStop < 0) return;
  recipeStop = next;
  const stop = recipeStops[next];
  stop.tabIndex = -1;
  stop.focus({ preventScroll: true });
  stop.scrollIntoView({ behavior: 'instant', block: 'start' });
  lastJumpY = window.scrollY;
};

document.addEventListener("keydown", (event) => {
  const target = event.target;
  if (
    event.defaultPrevented ||
    event.metaKey ||
    event.ctrlKey ||
    event.altKey ||
    event.shiftKey ||
    event.isComposing ||
    document.querySelector("dialog[open]")
  )
    return;
  if (
    target instanceof HTMLElement &&
    (target.isContentEditable ||
      target.closest('input, textarea, select, button, audio, video, [role="textbox"], [role="slider"], [role="spinbutton"], [contenteditable]:not([contenteditable="false"])'))
  )
    return;
  if ((event.key === "ArrowRight" || event.key === "ArrowLeft") && recipeStops.length) {
    event.preventDefault();
    jumpThroughRecipe(event.key === "ArrowRight" ? 1 : -1);
    return;
  }
  const direction =
    event.key === "j" ? "next" : event.key === "k" ? "prev" : null;
  const link =
    direction &&
    document.querySelector<HTMLAnchorElement>(`.recipe-navigation a[rel="${direction}"]`);
  if (link) {
    event.preventDefault();
    window.location.href = link.href;
  }
  if (event.key === "p") {
    event.preventDefault();
    window.print();
  }
});

const jumps = document.querySelector<HTMLElement>('.recipe-jumps');
if (jumps && typeof ResizeObserver !== 'undefined') {
  new ResizeObserver(([entry]) => {
    document.documentElement.style.setProperty('--recipe-nav-height', `${entry.target.getBoundingClientRect().height}px`);
  }).observe(jumps);
}

// Keep the train on the track as the reader scrolls or changes window size.
if (jumps && document.body.classList.contains('rigatoni')) {
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let frame = 0;
  const updateTrain = () => {
    frame = 0;
    const distance = document.documentElement.scrollHeight - window.innerHeight;
    const progress = distance > 0 ? Math.min(1, Math.max(0, window.scrollY / distance)) : 0;
    jumps.style.setProperty('--track', jumps.clientWidth + 'px');
    jumps.style.setProperty('--travel', motion.matches ? '0' : String(progress));
  };
  const scheduleTrain = () => {
    if (!frame) frame = requestAnimationFrame(updateTrain);
  };
  const syncMotion = () => {
    window.removeEventListener('scroll', scheduleTrain);
    if (!motion.matches) window.addEventListener('scroll', scheduleTrain, { passive: true });
    scheduleTrain();
  };
  motion.addEventListener('change', syncMotion);
  window.addEventListener('resize', scheduleTrain);
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(scheduleTrain).observe(document.body);
  syncMotion();
}
