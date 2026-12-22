/**
 * Safe mathematical expression parser (no eval).
 * Supports: + - * / % ^ parentheses, unary minus, functions.
 */

const OPERATORS = {
  '+': { prec: 1, assoc: 'L', fn: (a, b) => a + b },
  '-': { prec: 1, assoc: 'L', fn: (a, b) => a - b },
  '×': { prec: 2, assoc: 'L', fn: (a, b) => a * b },
  '*': { prec: 2, assoc: 'L', fn: (a, b) => a * b },
  '÷': { prec: 2, assoc: 'L', fn: (a, b) => a / b },
  '/': { prec: 2, assoc: 'L', fn: (a, b) => a / b },
  '%': { prec: 2, assoc: 'L', fn: (a, b) => a % b },
  '^': { prec: 3, assoc: 'R', fn: (a, b) => Math.pow(a, b) },
  'mod': { prec: 2, assoc: 'L', fn: (a, b) => a % b },
};

const FUNCTIONS = {
  sin: Math.sin,
  cos: Math.cos,
  tan: Math.tan,
  asin: Math.asin,
  acos: Math.acos,
  atan: Math.atan,
  sqrt: Math.sqrt,
  cbrt: Math.cbrt,
  ln: Math.log,
  log: Math.log10,
  abs: Math.abs,
  exp: Math.exp,
  factorial: (n) => {
    if (n < 0 || !Number.isInteger(n)) throw new Error('Invalid factorial');
    if (n > 170) throw new Error('Overflow');
    let r = 1;
    for (let i = 2; i <= n; i++) r *= i;
    return r;
  },
};

export function tokenize(expr) {
  const tokens = [];
  let i = 0;
  const s = expr.replace(/\s+/g, '');

  while (i < s.length) {
    const c = s[i];

    if (/[0-9.]/.test(c)) {
      let num = '';
      while (i < s.length && /[0-9.]/.test(s[i])) {
        num += s[i++];
      }
      if ((num.match(/\./g) || []).length > 1) throw new Error('Invalid number');
      tokens.push({ type: 'number', value: parseFloat(num) });
      continue;
    }

    if (c === 'π' || (c === 'p' && s[i + 1] === 'i')) {
      tokens.push({ type: 'number', value: Math.PI });
      i += c === 'π' ? 1 : 2;
      continue;
    }

    if (c === 'e' && (i + 1 >= s.length || !/[a-z0-9]/i.test(s[i + 1]))) {
      tokens.push({ type: 'number', value: Math.E });
      i++;
      continue;
    }

    // multi-char operators / functions
    let matched = false;
    for (const name of Object.keys(FUNCTIONS).sort((a, b) => b.length - a.length)) {
      if (s.startsWith(name, i) && (i + name.length >= s.length || !/[a-z]/i.test(s[i + name.length]))) {
        tokens.push({ type: 'function', value: name });
        i += name.length;
        matched = true;
        break;
      }
    }
    if (matched) continue;

    if (s.startsWith('mod', i)) {
      tokens.push({ type: 'operator', value: 'mod' });
      i += 3;
      continue;
    }

    if ('+-×÷*/^%()'.includes(c)) {
      // unary minus
      if (c === '-' && (tokens.length === 0 ||
          ['operator', 'lparen', 'function'].includes(tokens[tokens.length - 1]?.type))) {
        tokens.push({ type: 'operator', value: 'unary-' });
      } else if (c === '(') {
        tokens.push({ type: 'lparen' });
      } else if (c === ')') {
        tokens.push({ type: 'rparen' });
      } else {
        tokens.push({ type: 'operator', value: c });
      }
      i++;
      continue;
    }

    throw new Error('Unexpected character: ' + c);
  }
  return tokens;
}

function toRPN(tokens) {
  const output = [];
  const stack = [];

  for (const token of tokens) {
    if (token.type === 'number') {
      output.push(token);
    } else if (token.type === 'function') {
      stack.push(token);
    } else if (token.type === 'operator') {
      if (token.value === 'unary-') {
        stack.push(token);
        continue;
      }
      const op = OPERATORS[token.value];
      while (stack.length) {
        const top = stack[stack.length - 1];
        if (top.type === 'function' ||
            (top.type === 'operator' && top.value === 'unary-') ||
            (top.type === 'operator' && OPERATORS[top.value] &&
              ((op.assoc === 'L' && OPERATORS[top.value].prec >= op.prec) ||
               (op.assoc === 'R' && OPERATORS[top.value].prec > op.prec)))) {
          output.push(stack.pop());
        } else break;
      }
      stack.push(token);
    } else if (token.type === 'lparen') {
      stack.push(token);
    } else if (token.type === 'rparen') {
      while (stack.length && stack[stack.length - 1].type !== 'lparen') {
        output.push(stack.pop());
      }
      if (!stack.length) throw new Error('Mismatched parentheses');
      stack.pop(); // remove lparen
      if (stack.length && stack[stack.length - 1].type === 'function') {
        output.push(stack.pop());
      }
    }
  }
  while (stack.length) {
    const t = stack.pop();
    if (t.type === 'lparen' || t.type === 'rparen') throw new Error('Mismatched parentheses');
    output.push(t);
  }
  return output;
}

function evaluateRPN(rpn, angleMode = 'deg') {
  const stack = [];
  const toRad = (x) => angleMode === 'deg' ? x * Math.PI / 180 : x;
  const toDeg = (x) => angleMode === 'deg' ? x * 180 / Math.PI : x;

  for (const token of rpn) {
    if (token.type === 'number') {
      stack.push(token.value);
    } else if (token.type === 'operator') {
      if (token.value === 'unary-') {
        if (!stack.length) throw new Error('Invalid expression');
        stack.push(-stack.pop());
        continue;
      }
      if (stack.length < 2) throw new Error('Invalid expression');
      const b = stack.pop();
      const a = stack.pop();
      const op = OPERATORS[token.value];
      if (!op) throw new Error('Unknown operator');
      if ((token.value === '÷' || token.value === '/') && b === 0) throw new Error('Division by zero');
      stack.push(op.fn(a, b));
    } else if (token.type === 'function') {
      if (!stack.length) throw new Error('Invalid expression');
      let x = stack.pop();
      const fn = FUNCTIONS[token.value];
      if (!fn) throw new Error('Unknown function');

      // angle conversion for trig
      if (['sin', 'cos', 'tan'].includes(token.value)) {
        x = toRad(x);
        // handle near-90° tan issues
        if (token.value === 'tan' && Math.abs(Math.cos(x)) < 1e-12) throw new Error('Undefined');
      }
      let result = fn(x);
      if (['asin', 'acos', 'atan'].includes(token.value)) {
        if (token.value !== 'atan' && (x < -1 || x > 1)) throw new Error('Domain error');
        result = toDeg(result);
      }
      if (token.value === 'sqrt' && x < 0) throw new Error('Negative square root');
      if (token.value === 'ln' && x <= 0) throw new Error('Invalid logarithm');
      if (token.value === 'log' && x <= 0) throw new Error('Invalid logarithm');
      if (!Number.isFinite(result)) throw new Error('Overflow');
      stack.push(result);
    }
  }
  if (stack.length !== 1) throw new Error('Invalid expression');
  return stack[0];
}

export function evaluate(expression, angleMode = 'deg') {
  if (!expression || !expression.trim()) return 0;
  const tokens = tokenize(expression);
  const rpn = toRPN(tokens);
  return evaluateRPN(rpn, angleMode);
}

export function formatNumber(n, precision = 'auto') {
  if (!Number.isFinite(n)) return 'Error';
  if (precision !== 'auto') {
    return parseFloat(n.toFixed(Number(precision))).toString();
  }
  // smart formatting
  if (Math.abs(n) >= 1e12 || (Math.abs(n) > 0 && Math.abs(n) < 1e-9)) {
    return n.toExponential(6).replace(/\.?0+e/, 'e');
  }
  const s = parseFloat(n.toPrecision(12)).toString();
  return s;
}
