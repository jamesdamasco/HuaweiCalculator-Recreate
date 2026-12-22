export function bindKeyboard(handlers) {
  document.addEventListener('keydown', (e) => {
    // ignore if focus is on input/select
    if (['INPUT', 'SELECT', 'TEXTAREA'].includes(document.activeElement?.tagName)) return;

    const key = e.key;
    let handled = true;

    if (key >= '0' && key <= '9') {
      handlers.digit(key);
    } else if (key === '.') {
      handlers.digit('.');
    } else if (key === '+') {
      handlers.operator('add');
    } else if (key === '-') {
      handlers.operator('subtract');
    } else if (key === '*' || key === 'x' || key === 'X') {
      handlers.operator('multiply');
    } else if (key === '/') {
      handlers.operator('divide');
    } else if (key === 'Enter' || key === '=') {
      handlers.equals();
    } else if (key === 'Backspace') {
      handlers.backspace();
    } else if (key === 'Escape' || key === 'Delete') {
      handlers.clear();
    } else if (key === '%') {
      handlers.percent();
    } else if (key === '(') {
      handlers.paren('open');
    } else if (key === ')') {
      handlers.paren('close');
    } else {
      handled = false;
    }

    if (handled) {
      e.preventDefault();
      e.stopPropagation();
    }
  });
}
