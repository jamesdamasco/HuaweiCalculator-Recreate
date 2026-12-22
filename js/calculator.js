import { evaluate, formatNumber } from './expression-parser.js';
import * as memory from './memory.js';
import * as history from './history.js';

export class Calculator {
  constructor({ onUpdate, angleMode = 'deg', precision = 'auto' }) {
    this.expression = '';
    this.displayValue = '0';
    this.lastResult = null;
    this.justEvaluated = false;
    this.angleMode = angleMode;
    this.precision = precision;
    this.onUpdate = onUpdate || (() => {});
    this.error = null;
  }

  setAngleMode(mode) {
    this.angleMode = mode;
  }

  setPrecision(p) {
    this.precision = p;
  }

  update() {
    this.onUpdate({
      expression: this.expression,
      result: this.error || this.displayValue,
      isError: !!this.error,
      memory: memory.get(),
      angleMode: this.angleMode,
    });
  }

  inputDigit(d) {
    this.error = null;
    if (this.justEvaluated) {
      this.expression = '';
      this.displayValue = '0';
      this.justEvaluated = false;
    }
    if (this.displayValue === '0' && d !== '.') {
      this.displayValue = d;
    } else if (d === '.' && this.displayValue.includes('.')) {
      return;
    } else {
      // limit length
      if (this.displayValue.replace('.', '').length >= 15) return;
      this.displayValue += d;
    }
    this.syncExpressionFromDisplay();
    this.update();
  }

  syncExpressionFromDisplay() {
    // replace trailing number in expression with current display
    // simplified: rebuild trailing operand
    const ops = /[+\-×÷*/^%()]$/;
    if (!this.expression || ops.test(this.expression.trim().slice(-1))) {
      this.expression = (this.expression || '') + this.displayValue;
    } else {
      // replace last number
      this.expression = this.expression.replace(/[\d.]+$/, this.displayValue);
    }
  }

  inputOperator(op) {
    this.error = null;
    const map = { add: '+', subtract: '−', multiply: '×', divide: '÷' };
    const symbol = map[op] || op;

    if (this.justEvaluated) {
      this.expression = this.displayValue + symbol;
      this.justEvaluated = false;
    } else if (this.expression && /[+\−×÷]$/.test(this.expression)) {
      this.expression = this.expression.slice(0, -1) + symbol;
    } else {
      if (!this.expression) this.expression = this.displayValue;
      this.expression += symbol;
    }
    this.displayValue = '0';
    this.update();
  }

  inputPercent() {
    this.error = null;
    try {
      const val = parseFloat(this.displayValue) / 100;
      this.displayValue = formatNumber(val, this.precision);
      this.syncExpressionFromDisplay();
      this.update();
    } catch {
      this.setError('Error');
    }
  }

  inputFunction(fn) {
    this.error = null;
    // apply function to current display value
    try {
      let expr;
      if (fn === 'square') expr = `(${this.displayValue})^2`;
      else if (fn === 'cube') expr = `(${this.displayValue})^3`;
      else if (fn === 'reciprocal') expr = `1/(${this.displayValue})`;
      else if (fn === 'power') {
        // wait for next number – just append ^
        if (this.justEvaluated) {
          this.expression = this.displayValue + '^';
        } else {
          this.expression = (this.expression || this.displayValue) + '^';
        }
        this.displayValue = '0';
        this.justEvaluated = false;
        this.update();
        return;
      } else if (fn === 'factorial') {
        expr = `factorial(${this.displayValue})`;
      } else if (fn === 'abs') {
        expr = `abs(${this.displayValue})`;
      } else if (fn === 'sqrt') {
        expr = `sqrt(${this.displayValue})`;
      } else if (fn === 'cbrt') {
        expr = `cbrt(${this.displayValue})`;
      } else if (fn === 'exp') {
        expr = `exp(${this.displayValue})`;
      } else if (fn === 'pow10') {
        expr = `10^(${this.displayValue})`;
      } else if (['sin','cos','tan','asin','acos','atan','ln','log'].includes(fn)) {
        expr = `${fn}(${this.displayValue})`;
      } else {
        return;
      }
      const result = evaluate(expr, this.angleMode);
      this.expression = expr;
      this.displayValue = formatNumber(result, this.precision);
      this.lastResult = result;
      this.justEvaluated = true;
      history.add(expr, this.displayValue);
      this.update();
    } catch (e) {
      this.setError(e.message || 'Error');
    }
  }

  inputConstant(c) {
    this.error = null;
    if (this.justEvaluated) {
      this.expression = '';
      this.justEvaluated = false;
    }
    const val = c === 'pi' ? Math.PI : Math.E;
    this.displayValue = formatNumber(val, this.precision);
    this.syncExpressionFromDisplay();
    this.update();
  }

  inputParen(which) {
    this.error = null;
    const ch = which === 'open' ? '(' : ')';
    if (this.justEvaluated) {
      this.expression = ch;
      this.justEvaluated = false;
    } else {
      this.expression = (this.expression || '') + ch;
    }
    this.displayValue = '0';
    this.update();
  }

  equals() {
    this.error = null;
    try {
      let expr = this.expression;
      if (!expr) expr = this.displayValue;
      // if expression ends with operator, drop it
      expr = expr.replace(/[+\−×÷*/^]+$/, '');
      if (!expr) return;
      const result = evaluate(expr, this.angleMode);
      this.lastResult = result;
      this.displayValue = formatNumber(result, this.precision);
      this.expression = expr;
      this.justEvaluated = true;
      history.add(expr, this.displayValue);
      this.update();
    } catch (e) {
      this.setError(e.message || 'Error');
    }
  }

  clear() {
    this.expression = '';
    this.displayValue = '0';
    this.lastResult = null;
    this.justEvaluated = false;
    this.error = null;
    this.update();
  }

  backspace() {
    this.error = null;
    if (this.justEvaluated) {
      this.clear();
      return;
    }
    if (this.displayValue.length <= 1) {
      this.displayValue = '0';
    } else {
      this.displayValue = this.displayValue.slice(0, -1);
    }
    this.syncExpressionFromDisplay();
    this.update();
  }

  setError(msg) {
    this.error = msg;
    this.update();
  }

  // Memory wrappers
  memoryClear() { memory.clear(); this.update(); }
  memoryRecall() {
    const v = memory.recall();
    if (v !== null) {
      this.displayValue = formatNumber(v, this.precision);
      this.justEvaluated = false;
      this.syncExpressionFromDisplay();
      this.update();
    }
  }
  memoryAdd() {
    const v = parseFloat(this.displayValue);
    if (!isNaN(v)) memory.add(v);
    this.update();
  }
  memorySubtract() {
    const v = parseFloat(this.displayValue);
    if (!isNaN(v)) memory.subtract(v);
    this.update();
  }
  memoryStore() {
    const v = parseFloat(this.displayValue);
    if (!isNaN(v)) memory.store(v);
    this.update();
  }

  loadFromHistory(expr, result) {
    this.expression = expr;
    this.displayValue = result;
    this.justEvaluated = true;
    this.error = null;
    this.update();
  }
}
