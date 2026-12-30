  const prose = document.querySelector<HTMLElement>('.reading-prose');
  const progress = document.querySelector<HTMLElement>('[data-reading-progress]');
  if (prose && progress) {
    const update = () => {
      const rect = prose.getBoundingClientRect();
      const fraction = Math.max(0, Math.min(1, (window.innerHeight - rect.top) / Math.max(1, rect.height)));
      progress.style.transform = `scaleX(${fraction})`;
    };
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    new ResizeObserver(update).observe(prose);
    update();
  }
  const tools = document.querySelector<HTMLTemplateElement>('template[data-code-tools]');
  document.querySelectorAll<HTMLElement>('.reading-prose pre').forEach((pre, index) => {
    const code = pre.querySelector('code') ?? pre;
    const text = code.textContent || pre.textContent || '';
    const panel = document.createElement('div');
    panel.className = 'reading-code';
    const toolbar = document.createElement('div');
    toolbar.className = 'reading-code-toolbar';
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'copy-code';
    const equation = pre.dataset.language === 'math';
    const action = equation ? 'Copy equation' : 'Copy code';
    button.setAttribute('aria-label', equation ? action : `Copy code snippet ${index + 1}`);
    if (tools) {
      const single = !text.trimEnd().includes('\n');
      panel.classList.add('compact-code');
      panel.classList.toggle('is-single', single);
      panel.classList.toggle('is-equation', equation);
      if (!single && pre.dataset.language) {
        const label = document.createElement('span');
        label.className = 'code-language';
        label.textContent = pre.dataset.language;
        toolbar.append(label);
      }
      button.append(tools.content.cloneNode(true));
      button.title = action;
    } else {
      button.textContent = 'Copy';
    }
    const status = document.createElement('span');
    status.className = 'sr-only';
    status.setAttribute('role', 'status');
    pre.parentNode?.insertBefore(panel, pre);
    toolbar.append(button);
    panel.append(toolbar, pre, status);
    let reset: number;
    function feedback(state: 'copied' | 'blocked', message: string) {
      window.clearTimeout(reset);
      button.dataset.state = state;
      if (!tools) button.textContent = state === 'copied' ? 'Copied' : 'Select code';
      status.textContent = message;
      reset = window.setTimeout(() => {
        delete button.dataset.state;
        if (!tools) button.textContent = 'Copy';
        status.textContent = '';
      }, tools && state === 'blocked' ? 4000 : 2200);
    }
    button.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(text);
        feedback('copied', equation ? 'Equation copied.' : 'Code copied to clipboard.');
      } catch {
        if (tools) {
          const range = document.createRange();
          range.selectNodeContents(code);
          const selection = window.getSelection();
          selection?.removeAllRanges();
          selection?.addRange(range);
        }
        feedback('blocked', tools ? 'Copy unavailable. Copy the text manually.' : 'Copy unavailable. Select and copy the code manually.');
      }
    });
  });
  const hero = document.querySelector<HTMLImageElement>('.reading-hero img');
  if (hero) {
    const recover = () => {
      hero.closest('figure')!.hidden = true;
      document.querySelector('.reading-layout')?.classList.remove('has-hero');
    };
    if (hero.complete && !hero.naturalWidth) recover();
    else hero.addEventListener('error', recover, { once: true });
  }
