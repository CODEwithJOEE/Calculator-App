import { useEffect, useMemo, useState } from "react";
import "./App.css";

const BUTTONS = [
  { label: "C", type: "action", action: "clear" },
  { label: "⌫", type: "action", action: "backspace" },
  { label: "%", type: "op", action: "percent" },
  { label: "÷", type: "op", action: "/" },
  { label: "7", type: "num" },
  { label: "8", type: "num" },
  { label: "9", type: "num" },
  { label: "×", type: "op", action: "*" },
  { label: "4", type: "num" },
  { label: "5", type: "num" },
  { label: "6", type: "num" },
  { label: "−", type: "op", action: "-" },
  { label: "1", type: "num" },
  { label: "2", type: "num" },
  { label: "3", type: "num" },
  { label: "+", type: "op", action: "+" },
  { label: "+/−", type: "action", action: "sign" },
  { label: "0", type: "num", span: 2 },
  { label: ".", type: "action", action: "decimal" },
  { label: "=", type: "equals" },
];

function compute(a, b, op) {
  const x = parseFloat(a);
  const y = parseFloat(b);
  if (Number.isNaN(x) || Number.isNaN(y)) return a;
  switch (op) {
    case "+":
      return (x + y).toString();
    case "-":
      return (x - y).toString();
    case "*":
      return (x * y).toString();
    case "/":
      return y === 0 ? "Cannot divide by 0" : (x / y).toString();
    default:
      return a;
  }
}

export default function App() {
  const [display, setDisplay] = useState("0");
  const [prev, setPrev] = useState(null);
  const [op, setOp] = useState(null);
  const [awaiting, setAwaiting] = useState(false);
  const [lastEq, setLastEq] = useState({ b: null, op: null });

  const format = (val) => {
    if (val === "Cannot divide by 0") return val;
    const num = Number(val);
    if (!Number.isFinite(num)) return val;
    const str =
      Math.abs(num) > 999999999999 || (Math.abs(num) < 1e-9 && num !== 0)
        ? num.toExponential(8)
        : num.toPrecision(12);
    return String(parseFloat(str));
  };

  const handleNumber = (digit) => {
    if (display === "Cannot divide by 0") {
      setDisplay(digit);
      return;
    }
    if (awaiting) {
      setDisplay(digit);
      setAwaiting(false);
      return;
    }
    if (display.length >= 24) return;
    setDisplay(display === "0" ? digit : display + digit);
  };

  const handleDecimal = () => {
    if (awaiting) {
      setDisplay("0.");
      setAwaiting(false);
      return;
    }
    if (!display.includes(".")) setDisplay(display + ".");
  };

  const handleSign = () => {
    if (display === "0" || display === "Cannot divide by 0") return;
    setDisplay(display.startsWith("-") ? display.slice(1) : "-" + display);
  };

  const handlePercent = () => {
    if (display === "Cannot divide by 0") return;
    setDisplay(format(String(parseFloat(display) / 100)));
  };

  const setOperator = (nextOp) => {
    if (display === "Cannot divide by 0") return;
    if (prev != null && op && !awaiting) {
      const result = compute(prev, display, op);
      setPrev(result === "Cannot divide by 0" ? null : format(result));
      setDisplay(format(result));
    } else {
      setPrev(display);
    }
    setOp(nextOp);
    setAwaiting(true);
    setLastEq({ b: null, op: null });
  };

  const clearAll = () => {
    setDisplay("0");
    setPrev(null);
    setOp(null);
    setAwaiting(false);
    setLastEq({ b: null, op: null });
  };

  const backspace = () => {
    if (awaiting || display === "Cannot divide by 0") return;
    setDisplay(display.length > 1 ? display.slice(0, -1) : "0");
  };

  const equals = () => {
    if (display === "Cannot divide by 0") return;
    if (!op && lastEq.op && lastEq.b != null) {
      const result = compute(display, lastEq.b, lastEq.op);
      setDisplay(format(result));
      return;
    }
    if (prev == null || !op) return;
    const result = compute(prev, display, op);
    setDisplay(format(result));
    setPrev(null);
    setOp(null);
    setAwaiting(false);
    setLastEq({ b: display, op });
  };

  const onPress = (b) => {
    if (b.type === "num") return handleNumber(b.label);
    if (b.type === "op")
      return b.action === "percent" ? handlePercent() : setOperator(b.action);
    if (b.type === "equals") return equals();
    switch (b.action) {
      case "clear":
        return clearAll();
      case "backspace":
        return backspace();
      case "decimal":
        return handleDecimal();
      case "sign":
        return handleSign();
      default:
        return;
    }
  };

  // Keyboard
  useEffect(() => {
    const onKey = (e) => {
      const { key } = e;
      if (/^\d$/.test(key)) return handleNumber(key);
      if (key === ".") return handleDecimal();
      if (key === "Backspace") return backspace();
      if (key === "Escape") return clearAll();
      if (key === "Enter" || key === "=") return equals();
      if (["+", "-", "*", "/"].includes(key)) return setOperator(key);
      if (key === "%") return handlePercent();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line
  }, [display, prev, op, awaiting, lastEq]);

  // Responsive display font size: shrink as text grows, but still allow viewport scaling
  const displayFontSize = useMemo(() => {
    // base between 28px and 46px depending on viewport
    const base = 46; // maximum
    const over = Math.max(0, display.length - 10);
    const shrink = Math.min(22, over * 1.6); // cap shrink
    return `clamp(22px, 7vw, ${base - shrink}px)`;
  }, [display]);

  return (
    <div className="app">
      <div className="calc">
        <div
          className="display"
          data-testid="display"
          title={display}
          style={{ fontSize: displayFontSize }}
        >
          {display}
        </div>

        <div className="grid">
          {BUTTONS.map((b, i) => (
            <button
              key={i}
              className={`btn ${b.type} ${b.span === 2 ? "col-2" : ""}`}
              onClick={() => onPress(b)}
              aria-label={b.action || b.label}
            >
              {b.label}
            </button>
          ))}
        </div>

        <footer className="hint">
          Tip: use your keyboard — numbers, + − × ÷, Enter, Backspace, Esc.
        </footer>
      </div>
    </div>
  );
}
