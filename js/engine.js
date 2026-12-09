// Turns a number into a fraction string, e.g. 0.6 -> "3/5" (the instructor wants no decimals).
// Shared by the calculator pages: parser, graph, LP geometry, model builder, simplex, form builder
// ===== helpers =====
const formatFraction = (value) => {
  if (Math.abs(value) < 1e-9) return "0";
  for (let denominator = 1; denominator <= 60; denominator++) {
    const numerator = Math.round(value * denominator);
    if (Math.abs(value - numerator / denominator) < 1e-9)
      return denominator == 1 ? "" + numerator : numerator + "/" + denominator;
  }
  return "" + +value.toFixed(3);
};
// Maps typed signs to the symbols shown on screen (<= becomes ≤).
const SIGN_SYMBOL = {
  "<=": "≤",
  ">=": "≥",
  "=": "=",
  "<": "<",
  ">": ">",
};
// "3" + "x" -> "3x"; a coefficient of 1 is hidden and -1 becomes "-x".
const coefficientText = (coefficient, variable) =>
  (Math.abs(coefficient) == 1 ? (coefficient < 0 ? "-" : "") : formatFraction(coefficient)) +
  variable;
// Returns { coefficients: { x: 3, y: 2 }, constant: -5 }.
// Reads one side of an equation, e.g. "3x + 2y - 5".
function parseSide(text) {
  const result = {
    coefficients: {},
    constant: 0,
  };
  text
    .replace(/[\s*]/g, "")
    .replace(/([+-]?)(\d*\.?\d*(?:\/\d+)?)([a-z]\d*)?/gi, (match, sign, number, variable) => {
      if (!match || (!number && !variable)) return;
      let amount =
        number === ""
          ? 1
          : number.includes("/")
            ? (number.split("/")[0] || 1) / number.split("/")[1]
            : parseFloat(number);
      if (isNaN(amount)) return;
      if (sign == "-") amount = -amount;
      if (variable) result.coefficients[variable] = (result.coefficients[variable] || 0) + amount;
      else result.constant += amount;
      return match;
    });
  return result;
}
// { coefficients: { x: 3, y: 2 }, sign: "<=", rhs: 200 }.
// Moves every variable to the left and every number to the right, so the result is
// Reads a whole constraint such as "3x + 2y <= 200".
function parseLine(line) {
  const operatorMatch = line.match(/(<=|>=|≤|≥|<|>|=)/);
  if (!operatorMatch) return null;
  const [leftText, rightText] = line.split(operatorMatch[0]);
  const left = parseSide(leftText);
  const right = parseSide(rightText);
  const coefficients = {};
  new Set([...Object.keys(left.coefficients), ...Object.keys(right.coefficients)]).forEach(
    (v) => (coefficients[v] = (left.coefficients[v] || 0) - (right.coefficients[v] || 0)),
  );
  return {
    coefficients,
    sign:
      {
        "≤": "<=",
        "≥": ">=",
      }[operatorMatch[0]] || operatorMatch[0],
    rhs: right.constant - left.constant,
  };
}
// Reads the objective function, e.g. "z = 6x + 4y" or just "6x + 4y" -> { x: 6, y: 4 }.
const parseObjective = (text) =>
  parseSide(text.includes("=") ? text.split("=").pop() : text).coefficients;
// Writes coefficients back as text, e.g. { x: 3, y: -1 } -> "3x - y".
const linearText = (coefficients, variables) => {
  let text = "";
  variables.forEach((variable) => {
    const coefficient = coefficients[variable] || 0;
    if (Math.abs(coefficient) < 1e-12) return;
    text += text
      ? (coefficient < 0 ? " - " : " + ") +
        (Math.abs(coefficient) == 1 ? variable : formatFraction(Math.abs(coefficient)) + variable)
      : (coefficient < 0 ? "-" : "") +
        (Math.abs(coefficient) == 1 ? variable : formatFraction(Math.abs(coefficient)) + variable);
  });
  return text || "0";
};
// Writes a full constraint as text, e.g. "3x + 2y ≤ 200".
const constraintText = (constraint, variables) =>
  linearText(constraint.coefficients, variables) +
  " " +
  SIGN_SYMBOL[constraint.sign] +
  " " +
  formatFraction(constraint.rhs);
// Shows the substitution of a point into an expression, e.g. "6(2) + 4(3)".
const substituteText = (coefficients, variables, point) =>
  variables
    .map((variable, index) =>
      coefficients[variable]
        ? `${Math.abs(coefficients[variable]) == 1 ? (coefficients[variable] < 0 ? "-" : "") : formatFraction(coefficients[variable])}(${formatFraction(point[index])})`
        : "",
    )
    .filter(Boolean)
    .join(" + ")
    .replace(/\+ -/g, "- ") || "0";
// Computes the value of the expression at a point (used for z at each corner).
const evaluate = (coefficients, variables, point) =>
  variables.reduce(
    (total, variable, index) => total + (coefficients[variable] || 0) * point[index],
    0,
  );
// Small HTML helpers that build the boxes shown in the answer (step, equation, conclusion, section title).
const stepBox = (title, body) => `<div class="step"><h4>${title}</h4>${body}</div>`;
const equationBox = (text) => `<div class="eq">${text}</div>`;
const conclusionBox = (text) => `<div class="con"><b>Conclusion:</b> ${text}</div>`;
const sectionTitle = (title) => `<h2 class="sec">${title}</h2>`;
// (x, y) as text, with fractions.
const pointText = (point) => `(${formatFraction(point[0])}, ${formatFraction(point[1])})`;
// True if (value sign limit) holds, with a tiny tolerance for rounding errors.
const TOLERANCE = 1e-9;
function satisfies(value, sign, limit) {
  if (sign == "<=") return value <= limit + TOLERANCE;
  if (sign == ">=") return value >= limit - TOLERANCE;
  if (sign == "<") return value < limit - TOLERANCE;
  if (sign == ">") return value > limit + TOLERANCE;
  return Math.abs(value - limit) < TOLERANCE; // "="
}
// The boundary line of an inequality as an equation, e.g. "3x + 2y = 200".
const lineEquationText = (line, xName, yName) =>
  `${linearText(
    {
      [xName]: line.xCoef,
      [yName]: line.yCoef,
    },
    [xName, yName],
  )} = ${formatFraction(line.rhs)}`;
// Step text for the graph: where the line crosses the y-axis (x = 0) and the x-axis (y = 0).
function interceptsText(line, xName, yName) {
  const lines = [];
  lines.push(
    line.yCoef
      ? `Let ${xName} = 0:  ${coefficientText(line.yCoef, yName)} = ${formatFraction(line.rhs)}  →  ${yName} = ${formatFraction(line.rhs / line.yCoef)}, thus (0, ${formatFraction(line.rhs / line.yCoef)})`
      : `Vertical line ${xName} = ${formatFraction(line.rhs / line.xCoef)} (${yName} can be any value)`,
  );
  lines.push(
    line.xCoef
      ? `Let ${yName} = 0:  ${coefficientText(line.xCoef, xName)} = ${formatFraction(line.rhs)}  →  ${xName} = ${formatFraction(line.rhs / line.xCoef)}, thus (${formatFraction(line.rhs / line.xCoef)}, 0)`
      : `Horizontal line ${yName} = ${formatFraction(line.rhs / line.yCoef)} (${xName} can be any value)`,
  );
  return lines.join("\n");
}
// Picks a point that is NOT on the line, used to decide which side to shade.
const findTestPoint = (line) =>
  [
    [0, 0],
    [1, 0],
    [0, 1],
    [1, 1],
    [2, 3],
  ].find((point) => Math.abs(line.xCoef * point[0] + line.yCoef * point[1] - line.rhs) > 1e-9);
const substituteLine = (line, xName, yName, point) =>
  substituteText(
    {
      [xName]: line.xCoef,
      [yName]: line.yCoef,
    },
    [xName, yName],
    point,
  );

// ===== Graph drawing =====
const LINE_COLORS = ["#2563eb", "#dc2626", "#16a34a", "#9333ea", "#d97706", "#0891b2"];
let canvasCount = 0;
let pendingDrawings = [];
const niceStep = (range) => {
  const power = 10 ** Math.floor(Math.log10(range));
  const mantissa = range / power;
  return (mantissa < 1.5 ? 1 : mantissa < 3 ? 2 : mantissa < 7 ? 5 : 10) * power;
};
// Creates the <canvas> and remembers to draw on it after the page is updated (see runAndShow).
function graphHTML(lines, points, bestPoint, view, objectiveLine) {
  const canvasId = "cv" + ++canvasCount;
  pendingDrawings.push(() =>
    drawPlot($("#" + canvasId), lines, points, bestPoint, view, objectiveLine),
  );
  return `<canvas id="${canvasId}" width="680" height="440"></canvas><div class="leg">${lines.map((line, index) => `<span><b style="background:${LINE_COLORS[index % 6]}"></b>${line.text}</span>`).join("")}</div>`;
}
// corner points and the best point. All numbers are converted from graph units to pixels.
// Draws the graph on the canvas: shaded feasible region, grid, axes, constraint lines,
function drawPlot(canvas, lines, points, bestPoint, view, objectiveLine) {
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const width = canvas.width;
  const height = canvas.height;
  const rootStyles = getComputedStyle(document.documentElement);
  const cssVar = (n) => rootStyles.getPropertyValue(n).trim();
  const textColor = cssVar("--tx");
  const borderColor = cssVar("--bd");
  const accentColor = cssVar("--ac");
  const highlightColor = cssVar("--hl");
  const surfaceColor = cssVar("--sf");
  const marginLeft = 44;
  const marginRight = 14;
  const marginTop = 14;
  const marginBottom = 28;
  const toPixelX = (x) =>
    marginLeft + ((x - view.x0) / (view.x1 - view.x0)) * (width - marginLeft - marginRight);
  const toPixelY = (y) =>
    height -
    marginBottom -
    ((y - view.y0) / (view.y1 - view.y0)) * (height - marginBottom - marginTop);
  const toGraphX = (point) =>
    view.x0 + ((point - marginLeft) / (width - marginLeft - marginRight)) * (view.x1 - view.x0);
  const toGraphY = (point) =>
    view.y0 +
    ((height - marginBottom - point) / (height - marginBottom - marginTop)) * (view.y1 - view.y0);
  ctx.fillStyle = surfaceColor;
  ctx.fillRect(0, 0, width, height);
  ctx.fillStyle = accentColor;
  ctx.globalAlpha = 0.25;
  for (let pixelX = marginLeft; pixelX < width - marginRight; pixelX += 3)
    for (let pixelY = marginTop; pixelY < height - marginBottom; pixelY += 3) {
      const x = toGraphX(pixelX);
      const y = toGraphY(pixelY);
      if (
        lines.every((boundary) => {
          const tick = boundary.xCoef * x + boundary.yCoef * y;
          return boundary.sign == "<=" || boundary.sign == "<"
            ? tick <= boundary.rhs
            : boundary.sign == ">=" || boundary.sign == ">"
              ? tick >= boundary.rhs
              : true;
        })
      )
        ctx.fillRect(pixelX, pixelY, 3, 3);
    }
  ctx.globalAlpha = 1;
  const xStep = niceStep((view.x1 - view.x0) / 8);
  const yStep = niceStep((view.y1 - view.y0) / 6);
  ctx.font = "11px system-ui";
  ctx.lineWidth = 1;
  ctx.strokeStyle = borderColor;
  ctx.fillStyle = textColor;
  ctx.textAlign = "center";
  for (let tick = Math.ceil(view.x0 / xStep) * xStep; tick <= view.x1 + 1e-9; tick += xStep) {
    ctx.beginPath();
    ctx.moveTo(toPixelX(tick), marginTop);
    ctx.lineTo(toPixelX(tick), height - marginBottom);
    ctx.stroke();
    ctx.fillText(formatFraction(+tick.toFixed(6)), toPixelX(tick), height - 12);
  }
  ctx.textAlign = "right";
  for (let tick = Math.ceil(view.y0 / yStep) * yStep; tick <= view.y1 + 1e-9; tick += yStep) {
    ctx.beginPath();
    ctx.moveTo(marginLeft, toPixelY(tick));
    ctx.lineTo(width - marginRight, toPixelY(tick));
    ctx.stroke();
    ctx.fillText(formatFraction(+tick.toFixed(6)), marginLeft - 5, toPixelY(tick) + 4);
  }
  ctx.strokeStyle = textColor;
  ctx.lineWidth = 2;
  ctx.beginPath();
  if (view.x0 <= 0 && view.x1 >= 0) {
    ctx.moveTo(toPixelX(0), marginTop);
    ctx.lineTo(toPixelX(0), height - marginBottom);
  }
  if (view.y0 <= 0 && view.y1 >= 0) {
    ctx.moveTo(marginLeft, toPixelY(0));
    ctx.lineTo(width - marginRight, toPixelY(0));
  }
  ctx.stroke();
  ctx.save();
  ctx.beginPath();
  ctx.rect(
    marginLeft,
    marginTop,
    width - marginLeft - marginRight,
    height - marginTop - marginBottom,
  );
  ctx.clip();
  ctx.lineWidth = 2;
  const strokeLine = (boundary) => {
    ctx.beginPath();
    if (Math.abs(boundary.yCoef) > 1e-12) {
      ctx.moveTo(
        toPixelX(view.x0),
        toPixelY((boundary.rhs - boundary.xCoef * view.x0) / boundary.yCoef),
      );
      ctx.lineTo(
        toPixelX(view.x1),
        toPixelY((boundary.rhs - boundary.xCoef * view.x1) / boundary.yCoef),
      );
    } else {
      ctx.moveTo(toPixelX(boundary.rhs / boundary.xCoef), toPixelY(view.y0));
      ctx.lineTo(toPixelX(boundary.rhs / boundary.xCoef), toPixelY(view.y1));
    }
    ctx.stroke();
  };
  lines.forEach((boundary, index) => {
    ctx.strokeStyle = LINE_COLORS[index % 6];
    ctx.setLineDash(boundary.sign == "<" || boundary.sign == ">" ? [6, 5] : []);
    strokeLine(boundary);
  });
  if (objectiveLine) {
    ctx.strokeStyle = textColor;
    ctx.setLineDash([3, 4]);
    ctx.lineWidth = 1.5;
    strokeLine(objectiveLine);
  }
  ctx.setLineDash([]);
  ctx.restore();
  ctx.textAlign = "left";
  ctx.fillStyle = textColor;
  points.slice(0, 14).forEach((point) => {
    ctx.beginPath();
    ctx.arc(toPixelX(point[0]), toPixelY(point[1]), 4, 0, 7);
    ctx.fill();
    ctx.fillText(
      pointText(point),
      Math.min(toPixelX(point[0]) + 7, width - 90),
      toPixelY(point[1]) - 7,
    );
  });
  if (bestPoint) {
    ctx.fillStyle = highlightColor;
    ctx.strokeStyle = textColor;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(toPixelX(bestPoint[0]), toPixelY(bestPoint[1]), 9, 0, 7);
    ctx.fill();
    ctx.stroke();
  }
}
// Chooses the visible x/y range of the graph for a linear program.
function viewForLP(geometry) {
  const maxCoordinate = Math.max(1, ...geometry.vertices.flat());
  const intercepts = [];
  geometry.lines.forEach((line) => {
    if (line.xCoef) intercepts.push(line.rhs / line.xCoef);
    if (line.yCoef) intercepts.push(line.rhs / line.yCoef);
  });
  const radius =
    Math.max(
      maxCoordinate,
      ...intercepts.filter((value) => value > 0 && value <= 2 * maxCoordinate),
    ) * 1.15;
  return {
    x0: -radius * 0.07,
    x1: radius,
    y0: -radius * 0.07,
    y1: radius,
  };
}
// Chooses the visible x/y range of the graph for the Graphical Method page.
function viewForInequalities(lines) {
  const xValues = [0];
  const yValues = [0];
  lines.forEach((line) => {
    if (line.xCoef) xValues.push(line.rhs / line.xCoef);
    if (line.yCoef) yValues.push(line.rhs / line.yCoef);
  });
  for (let i = 0; i < lines.length; i++)
    for (let j = i + 1; j < lines.length; j++) {
      const determinant = lines[i].xCoef * lines[j].yCoef - lines[j].xCoef * lines[i].yCoef;
      if (Math.abs(determinant) < 1e-12) continue;
      const x = (lines[i].rhs * lines[j].yCoef - lines[j].rhs * lines[i].yCoef) / determinant;
      const y = (lines[i].xCoef * lines[j].rhs - lines[j].xCoef * lines[i].rhs) / determinant;
      if (Math.abs(x) < 1e3 && Math.abs(y) < 1e3) {
        xValues.push(x);
        yValues.push(y);
      }
    }
  const padRange = (low, high) => {
    const size = Math.max(high - low, 6);
    const center = (low + high) / 2;
    return [center - size * 0.65, center + size * 0.65];
  };
  const [x0, x1] = padRange(Math.min(...xValues), Math.max(...xValues));
  const [y0, y1] = padRange(Math.min(...yValues), Math.max(...yValues));
  return {
    x0,
    x1,
    y0,
    y1,
  };
}

// so that unbounded problems can be detected.
// then keep only the intersections that satisfy ALL constraints. A huge box (1e6) is added
// Finds every corner point: intersect each pair of boundary lines (Cramer's rule),
// ===== LP geometry (graphical / corner principle) =====
function findVertices(problem) {
  const [xName, yName] = problem.variables;
  const bigBound = 1e6;
  const makeLine = (xCoef, yCoef, sign, rhs, text) => ({
    xCoef,
    yCoef,
    sign,
    rhs,
    text,
  });
  const constraintLines = problem.constraints.map((rhs) =>
    makeLine(
      rhs.coefficients[xName] || 0,
      rhs.coefficients[yName] || 0,
      rhs.sign,
      rhs.rhs,
      constraintText(rhs, problem.variables),
    ),
  );
  const allLines = [
    ...constraintLines,
    makeLine(1, 0, ">=", 0, xName + " ≥ 0"),
    makeLine(0, 1, ">=", 0, yName + " ≥ 0"),
  ];
  const searchLines = [...allLines, makeLine(1, 0, "<=", bigBound), makeLine(0, 1, "<=", bigBound)];
  const satisfiesAll = (point, list) =>
    list.every((line) =>
      satisfies(
        line.xCoef * point[0] + line.yCoef * point[1],
        line.sign,
        line.rhs + (line.sign == "<=" ? 1e-7 : line.sign == ">=" ? -1e-7 : 0),
      ),
    );
  const pairs = [];
  const vertices = [];
  const allVertices = [];
  const addUnique = (list, point) => {
    if (
      !list.some(
        (existing) =>
          Math.abs(existing[0] - point[0]) < 1e-6 && Math.abs(existing[1] - point[1]) < 1e-6,
      )
    )
      list.push(point);
  };
  for (let i = 0; i < searchLines.length; i++)
    for (let j = i + 1; j < searchLines.length; j++) {
      const determinant =
        searchLines[i].xCoef * searchLines[j].yCoef - searchLines[j].xCoef * searchLines[i].yCoef;
      if (Math.abs(determinant) < 1e-12) continue;
      const point = [
        (searchLines[i].rhs * searchLines[j].yCoef - searchLines[j].rhs * searchLines[i].yCoef) /
          determinant,
        (searchLines[i].xCoef * searchLines[j].rhs - searchLines[j].xCoef * searchLines[i].rhs) /
          determinant,
      ];
      const feasible = satisfiesAll(point, searchLines);
      if (feasible) {
        addUnique(allVertices, point);
        if (Math.max(Math.abs(point[0]), Math.abs(point[1])) < bigBound / 10)
          addUnique(vertices, point);
      }
      if (j < allLines.length)
        pairs.push({
          firstLine: i,
          secondLine: j,
          point,
          feasible: satisfiesAll(point, allLines),
          violated: allLines.find((line) => !satisfiesAll(point, [line])),
        });
    }
  return {
    xName,
    yName,
    lines: constraintLines,
    allLines,
    pairs,
    vertices,
    allVertices,
    unbounded: allVertices.some((point) => Math.max(Math.abs(point[0]), Math.abs(point[1])) > 5e5),
  };
}
// Corner Principle: evaluates z at every corner and keeps the best one (largest for max).
function findBest(problem, geometry) {
  const [xName, yName] = problem.variables;
  const objectiveAt = (vertex) =>
    problem.objective[xName] * vertex[0] + problem.objective[yName] * vertex[1];
  if (!geometry.vertices.length)
    return {
      noVertex: 1,
      z: objectiveAt,
    };
  let bestVertex = geometry.allVertices[0];
  geometry.allVertices.forEach((vertex) => {
    if (
      problem.max
        ? objectiveAt(vertex) > objectiveAt(bestVertex) + 1e-9
        : objectiveAt(vertex) < objectiveAt(bestVertex) - 1e-9
    )
      bestVertex = vertex;
  });
  if (Math.max(Math.abs(bestVertex[0]), Math.abs(bestVertex[1])) > 5e5)
    return {
      unbounded: 1,
      z: objectiveAt,
    };
  return {
    point: bestVertex,
    value: objectiveAt(bestVertex),
    z: objectiveAt,
  };
}
const objectiveText = (problem) => linearText(problem.objective, problem.variables);

// Writes the formulation: decision variables, objective function, constraints, non-negativity.
// ===== LP Model page =====
function modelHTML(problem, desc = {}, labels = [], meaning = "") {
  const variables = problem.variables;
  const isMax = problem.max;
  let html = stepBox(
    "Step 1: Decision variables",
    variables
      .map(
        (variable) =>
          `<p>Let <b>${variable}</b> be ${desc[variable] || "the amount of decision variable " + variable}</p>`,
      )
      .join(""),
  );
  html += stepBox(
    "Step 2: Objective function",
    `<p>The goal is to <b>${isMax ? "maximize" : "minimize"}</b> ${meaning || "the objective"}. Each variable contributes its coefficient per unit (${variables.map((variable) => `${formatFraction(problem.objective[variable] || 0)} for ${variable}`).join(", ")}), so</p>` +
      equationBox(`z = ${objectiveText(problem)}`),
  );
  html += stepBox(
    "Step 3: Constraints",
    problem.constraints
      .map((constraint, index) => {
        const limitWord =
          constraint.sign == "<=" ? "at most" : constraint.sign == ">=" ? "at least" : "exactly";
        return (
          `<p><b>${labels[index] || "Constraint " + (index + 1)}:</b> the amount used or provided is</p>` +
          equationBox(linearText(constraint.coefficients, variables)) +
          `<p>Since it must be ${limitWord} ${formatFraction(constraint.rhs)}, the constraint is</p>` +
          equationBox(constraintText(constraint, variables))
        );
      })
      .join(""),
  );
  html += stepBox(
    "Step 4: Non-negativity",
    `<p>Quantities cannot be negative, so</p>` + equationBox(`${variables.join(", ")} ≥ 0`),
  );
  html += stepBox(
    "Linear Programming Model",
    equationBox(
      `Find ${variables.join(", ")} that will ${isMax ? "maximize" : "minimize"} z\n${isMax ? "Max" : "Min"} z = ${objectiveText(problem)}\nsubject to the constraints\n${problem.constraints.map((constraint) => "  " + constraintText(constraint, variables)).join("\n")}\n  ${variables.join(", ")} ≥ 0`,
    ),
  );
  return (
    html +
    conclusionBox(
      `The problem is formulated as a linear program with ${variables.length} decision variable${variables.length > 1 ? "s" : ""} and ${problem.constraints.length} constraint${problem.constraints.length > 1 ? "s" : ""}. It can now be solved by the graphical method (two variables) or by the simplex method.`,
    )
  );
}

// ===== Graphical (LP) =====
// Graphical Method answer: intercepts, test points, and the graph of the feasible region.
function graphicalSolution(problem, geometry, best) {
  const [xName, yName] = problem.variables;
  if (!geometry.vertices.length)
    return conclusionBox(
      "No feasible region: the constraints do not overlap, so the problem has <b>no feasible solution</b>.",
    );
  let html = stepBox(
    "Step 1: Change each constraint into an equation and find the intercepts",
    geometry.lines
      .map(
        (line) =>
          `<p><b>${line.text}</b></p>` +
          equationBox(
            lineEquationText(line, xName, yName) + "\n" + interceptsText(line, xName, yName),
          ),
      )
      .join(""),
  );
  html += stepBox(
    "Step 2: Test a point and shade",
    `<p>Test a point not on each line, then shade the side where the statement is true.</p>` +
      equationBox(
        geometry.lines
          .map((line) => {
            const t = findTestPoint(line);
            const value = line.xCoef * t[0] + line.yCoef * t[1];
            return `${line.text}: test ${pointText(t)} → ${formatFraction(value)} ${SIGN_SYMBOL[line.sign]} ${formatFraction(line.rhs)} is ${satisfies(value, line.sign, line.rhs) ? "TRUE (shade the side with the point)" : "FALSE (shade the other side)"}`;
          })
          .join("\n"),
      ) +
      `<p>Also shade ${xName} ≥ 0 and ${yName} ≥ 0 (first quadrant).</p>`,
  );
  html += stepBox(
    "Step 3: The feasible region",
    graphHTML(
      geometry.allLines,
      geometry.vertices,
      best.point,
      viewForLP(geometry),
      best.point
        ? {
            xCoef: problem.objective[xName],
            yCoef: problem.objective[yName],
            rhs: best.value,
          }
        : null,
    ),
  );
  return (
    html +
    conclusionBox(
      `The feasible region is the region shaded by all constraints together. All possible solutions lie on or inside it. Its vertices are ${geometry.vertices.map(pointText).join(", ")}.${geometry.unbounded ? " The region is unbounded (it extends without limit)." : ""}`,
    )
  );
}

// ===== Corner principle =====
// Corner Principle answer: table of all intersections, z at each vertex, and the best one.
function cornerSolution(problem, geometry, best) {
  const [xName, yName] = problem.variables;
  if (best.noVertex)
    return conclusionBox("No vertex is feasible, so there is <b>no feasible solution</b>.");
  let html = stepBox(
    "Step 1: Locate the vertices (intersections of the boundary lines)",
    `<p>Solve each pair of boundary lines simultaneously, then keep only the points that satisfy every constraint.</p><div class="sc"><table><tr><th>Lines</th><th>Intersection</th><th>Feasible?</th></tr>${geometry.pairs.map((pair) => `<tr><td>${lineEquationText(geometry.allLines[pair.firstLine], xName, yName)} &amp; ${lineEquationText(geometry.allLines[pair.secondLine], xName, yName)}</td><td>${pointText(pair.point)}</td><td>${pair.feasible ? "Yes ✓" : "No ✗ (violates " + pair.violated.text + ")"}</td></tr>`).join("")}</table></div>` +
      equationBox("Vertices: " + geometry.vertices.map(pointText).join(", ")),
  );
  const objectiveLabel = `f(${xName}, ${yName}) = ${objectiveText(problem)}`;
  html += stepBox(
    "Step 2: Evaluate the objective function at each vertex",
    `<div class="sc"><table><tr><th>Vertex (${xName}, ${yName})</th><th>${objectiveLabel}</th></tr>${geometry.vertices
      .map((vertex) => {
        const value = evaluate(problem.objective, problem.variables, vertex);
        return `<tr class="${best.point && Math.abs(vertex[0] - best.point[0]) < 1e-6 && Math.abs(vertex[1] - best.point[1]) < 1e-6 ? "hl" : ""}"><td>${pointText(vertex)}</td><td>f${pointText(vertex)} = ${substituteText(problem.objective, problem.variables, vertex)} = ${formatFraction(value)}</td></tr>`;
      })
      .join("")}</table></div>`,
  );
  return (
    html +
    (best.unbounded
      ? conclusionBox(
          "The objective function improves without limit, so the problem is <b>unbounded</b> (no finite optimum).",
        )
      : conclusionBox(
          `The ${problem.max ? "maximum" : "minimum"} value of f is <b>${formatFraction(best.value)}</b> at the point <b>${pointText(best.point)}</b>. It means ${xName} must be ${formatFraction(best.point[0])} and ${yName} must be ${formatFraction(best.point[1])} in order to ${problem.max ? "maximize" : "minimize"} f(${xName}, ${yName}) = ${objectiveText(problem)}.`,
        ))
  );
}

// ===== Simplex =====
// Draws one simplex tableau as an HTML table, highlighting the pivot column, pivot row and pivot (k).
// ===== Simplex =====
const tableauHTML = (tableau, headers, basicVars, zLabel, pivotCol, pivotRow, ratios) =>
  `<div class="sc"><table><tr><th>BV</th>${headers.map((header, col) => `<th class="${col == pivotCol ? "pc" : ""}">${header}</th>`).join("")}${ratios ? "<th>R.R.</th>" : ""}</tr>${tableau.map((row, i) => `<tr><th class="${i == pivotRow ? "pr" : ""}">${i < basicVars.length ? basicVars[i] : zLabel}</th>${row.map((value, col) => `<td class="${i == pivotRow && col == pivotCol ? "hl" : col == pivotCol ? "pc" : i == pivotRow ? "pr" : ""}">${formatFraction(value)}${col == pivotCol ? `<small class="pl">${i == pivotRow ? "k" : "P<sub>" + (i < basicVars.length ? basicVars[i] : zLabel) + "</sub>"}</small>` : ""}</td>`).join("")}${ratios ? `<td class="${i == pivotRow ? "pr" : ""}">${i < ratios.length ? `${formatFraction(row[row.length - 1])} ÷ ${formatFraction(row[pivotCol])} ${ratios[i] === null ? "(skip)" : "= " + formatFraction(ratios[i])}` : ""}</td>` : ""}</tr>`).join("")}</table></div>` +
  (pivotCol >= 0
    ? `<div class="key"><span class="k pc"></span> pivot column <span class="k pr"></span> pivot row <span class="k hl"></span> pivot element (k) &nbsp; P = pivot column entry of that row</div>`
    : "");
// 4. pivot elimination, repeat until the z-row has no negative entry.
// 3. pivot row = smallest replacement ratio (RHS ÷ pivot column entry, positive entries only),
// 2. pivot column = most negative entry of the z-row,
// 1. add a slack variable S1, S2, ... to every constraint and build the tableau,
// Simplex method for MAX problems with "<=" constraints:
function solveSimplex(problem) {
  const variables = problem.variables;
  const constraintCount = problem.constraints.length;
  if (problem.constraints.some((meaning) => meaning.sign != "<=" || meaning.rhs < 0))
    return {
      ok: false,
      html: conclusionBox(
        "The simplex method here solves maximization problems with “≤” constraints and non-negative right-hand sides. Constraints with “≥” or “=” need the Two-Phase or Big-M method (Module 3), so the simplex steps are not shown for this problem.",
      ),
    };
  if (constraintCount > 8)
    return {
      ok: false,
      html: conclusionBox("Please use at most 8 constraints."),
    };
  const slacks = Array.from(
    {
      length: constraintCount,
    },
    (_, j) => "S" + (j + 1),
  );
  const headers = [...variables, ...slacks, "RHS"];
  const isMin = !problem.max;
  const objectiveSign = isMin ? -1 : 1;
  const zLabel = isMin ? "z′" : "z";
  const rhsCol = headers.length - 1;
  let tableau = problem.constraints.map((meaning, i) => [
    ...variables.map((v) => meaning.coefficients[v] || 0),
    ...slacks.map((_, j) => +(j == i)),
    meaning.rhs,
  ]);
  tableau.push([
    ...variables.map((v) => -objectiveSign * (problem.objective[v] || 0)),
    ...slacks.map(() => 0),
    0,
  ]);
  const zRowText = `${zLabel}${variables
    .map((v) => {
      const meaning = -objectiveSign * (problem.objective[v] || 0);
      return meaning
        ? ` ${meaning < 0 ? "-" : "+"} ${Math.abs(meaning) == 1 ? "" : formatFraction(Math.abs(meaning))}${v}`
        : "";
    })
    .join("")} = 0`;
  let html = stepBox(
    "Step 1: Standard form",
    (isMin
      ? `<p>Minimizing z is the same as maximizing z′ = −z. So Max z′ = ${linearText(Object.fromEntries(variables.map((v) => [v, -(problem.objective[v] || 0)])), variables)}.</p>`
      : "") +
      `<p>Move the objective to the left side and add a slack variable to each “≤” constraint:</p>` +
      equationBox(
        `${problem.max ? "Max" : "Min"} z = ${linearText(problem.objective, variables)}   →   ${zRowText}\nS.T.C.\n` +
          problem.constraints
            .map(
              (meaning, i) =>
                `${constraintText(meaning, variables)}   →   ${linearText(meaning.coefficients, variables)} + ${slacks[i]} = ${formatFraction(meaning.rhs)}`,
            )
            .join("\n") +
          `\n${variables.concat(slacks).join(", ")} ≥ 0`,
      ),
  );
  const definition = (term, fullName, meaning) =>
    `<li><b>${term}</b> = ${fullName} — ${meaning}</li>`;
  html += stepBox(
    "Step 2: What each column means",
    `<ul class="defs">` +
      definition(
        "BV",
        "Basic Variable",
        `the variables currently in the basis; their values are in the RHS column. Tableau 1 starts with the slack variables ${slacks.join(", ")}.`,
      ) +
      definition(
        variables.join(", "),
        "Decision Variable" + (variables.length > 1 ? "s" : ""),
        "the unknowns of the problem, taken from the objective function.",
      ) +
      definition(
        slacks.join(", "),
        "Slack Variable" + (constraintCount > 1 ? "s" : ""),
        `added to the “≤” constraints to turn them into equations (${slacks.map((entry, i) => `${entry} for constraint ${i + 1}`).join(", ")}); each one is the unused part of its limit.`,
      ) +
      definition(
        zLabel,
        "Objective Function",
        `the last row of the tableau, taken from ${zRowText}.`,
      ) +
      definition(
        "RHS",
        "Right Hand Side",
        `the constants on the right of the equations (${problem.constraints.map((meaning) => formatFraction(meaning.rhs)).join(", ")}); in the ${zLabel}-row it is the current value of ${zLabel}.`,
      ) +
      definition(
        "R.R.",
        "Replacement Ratio",
        "RHS ÷ the pivot column entry of the same row (positive entries only). The smallest ratio gives the pivot row.",
      ) +
      `</ul><p><b>Pivot terms:</b></p><ul class="defs">` +
      `<li><b>Pivot column</b> — the column with the most negative entry in the ${zLabel}-row.</li>` +
      `<li><b>Pivot row</b> — the row with the smallest R.R.</li>` +
      `<li><b>k</b> — the pivot element, where the pivot column and pivot row meet.</li>` +
      `<li><b>P</b> — the entry of the pivot column in the row being changed (P<sub>${slacks[0]}</sub>, P<sub>${zLabel}</sub>, ...).</li>` +
      `<li><b>Formulas:</b> 1/k; new pivot row = (1/k) × pivot row; other row = row − (new pivot row) × P.</li></ul>`,
  );
  let basicVars = [...slacks];
  let iteration = 0;
  let finished = false;
  while (iteration < 30) {
    const zRow = tableau[constraintCount];
    let pivotCol = -1;
    let mostNegative = -1e-9;
    for (let j = 0; j < rhsCol; j++)
      if (zRow[j] < mostNegative) {
        mostNegative = zRow[j];
        pivotCol = j;
      }
    if (pivotCol < 0) {
      html += stepBox(
        `Tableau ${iteration + 1} (final)`,
        tableauHTML(tableau, headers, basicVars, zLabel, -1, -1) +
          `<p>There is no negative entry in the z-row, so the solution is optimal.</p>`,
      );
      finished = true;
      break;
    }
    const ratios = tableau
      .slice(0, constraintCount)
      .map((ratio) => (ratio[pivotCol] > 1e-9 ? ratio[rhsCol] / ratio[pivotCol] : null));
    if (ratios.every((ratio) => ratio === null)) {
      html += stepBox(
        `Tableau ${iteration + 1}`,
        tableauHTML(tableau, headers, basicVars, zLabel, pivotCol, -1, ratios),
      );
      return {
        ok: false,
        html:
          html +
          conclusionBox(
            `The ${headers[pivotCol]} column has no positive entry, so the problem is <b>unbounded</b>.`,
          ),
      };
    }
    let pivotRow = 0;
    let smallestRatio = 1e18;
    ratios.forEach((ratio, i) => {
      if (ratio !== null && ratio < smallestRatio - 1e-9) {
        smallestRatio = ratio;
        pivotRow = i;
      }
    });
    const pivot = tableau[pivotRow][pivotCol];
    let explanation =
      `<p><b>Pivot column:</b> the most negative z-row entry is ${formatFraction(zRow[pivotCol])}, so <b>${headers[pivotCol]}</b> enters.</p><p><b>Pivot row:</b> compute the replacement ratio (R.R.) = RHS ÷ pivot column entry, using positive entries only.</p>` +
      equationBox(
        ratios
          .map((ratio, i) =>
            ratio === null
              ? `${basicVars[i]}: ${formatFraction(tableau[i][rhsCol])} ÷ ${formatFraction(tableau[i][pivotCol])} (not positive, skip)`
              : `${basicVars[i]}: ${formatFraction(tableau[i][rhsCol])} ÷ ${formatFraction(tableau[i][pivotCol])} = ${formatFraction(ratio)}`,
          )
          .join("\n"),
      ) +
      `<p>The smallest ratio is ${formatFraction(smallestRatio)}, so <b>${basicVars[pivotRow]}</b> is the pivot row and leaves. Pivot = ${formatFraction(pivot)}, 1/k = ${formatFraction(1 / pivot)}.</p>`;
    const rowName = (i) => (i < constraintCount ? basicVars[i] : zLabel);
    const labelWidth = Math.max(...headers.map((entry) => entry.length)) + 2;
    const label = (j) => (headers[j] + ":").padEnd(labelWidth) + " ";
    const pivotName = headers[pivotCol];
    html += stepBox(
      `Tableau ${iteration + 1}`,
      tableauHTML(tableau, headers, basicVars, zLabel, pivotCol, pivotRow, ratios) + explanation,
    );
    const oldTableau = tableau.map((ratio) => ratio.slice());
    tableau[pivotRow] = tableau[pivotRow].map((entry) => entry / pivot);
    const blocks = [
      `<div class="pb"><p><b>${pivotName}-row = (1/k) × ${basicVars[pivotRow]}-row</b></p>` +
        equationBox(
          oldTableau[pivotRow]
            .map(
              (entry, j) =>
                `${label(j)}${formatFraction(entry)} (${formatFraction(1 / pivot)}) = ${formatFraction(tableau[pivotRow][j])}`,
            )
            .join("\n"),
        ) +
        `</div>`,
    ];
    for (let i = 0; i <= constraintCount; i++)
      if (i != pivotRow) {
        const multiplier = oldTableau[i][pivotCol];
        if (Math.abs(multiplier) > 1e-12) {
          const newRow = oldTableau[i].map((entry, j) => entry - multiplier * tableau[pivotRow][j]);
          blocks.push(
            `<div class="pb"><p><b>${rowName(i)} = ${rowName(i)} − ${pivotName}-row × P<sub>${rowName(i)}</sub></b> (P<sub>${rowName(i)}</sub> = ${formatFraction(multiplier)})</p>` +
              equationBox(
                oldTableau[i]
                  .map(
                    (entry, j) =>
                      `${label(j)}${formatFraction(entry)} − ${tableau[pivotRow][j] < 0 ? "(" + formatFraction(tableau[pivotRow][j]) + ")" : formatFraction(tableau[pivotRow][j])}(${formatFraction(multiplier)}) = ${formatFraction(newRow[j])}`,
                  )
                  .join("\n"),
              ) +
              `</div>`,
          );
          tableau[i] = newRow;
        } else
          blocks.push(
            `<div class="pb"><p><b>${rowName(i)}-row</b> (P<sub>${rowName(i)}</sub> = 0)</p>` +
              equationBox(`P = 0, so the row does not change.`) +
              `</div>`,
          );
      }
    html +=
      `<div class="step"><h4>Pivot elimination</h4><p>k = ${formatFraction(pivot)}, so 1/k = ${formatFraction(1 / pivot)}.</p><div class="pe">` +
      blocks.join("") +
      `</div></div>`;
    basicVars[pivotRow] = headers[pivotCol];
    iteration++;
  }
  if (!finished)
    return {
      ok: false,
      html: html + conclusionBox("Stopped after 30 iterations."),
    };
  const valueOf = (v) => {
    const i = basicVars.indexOf(v);
    return i < 0 ? 0 : tableau[i][rhsCol];
  };
  const xValues = variables.map(valueOf);
  const zValue = tableau[constraintCount][rhsCol] * objectiveSign;
  html += stepBox(
    "Check the answer",
    equationBox(
      `${problem.max ? "Max" : "Min"} z = ${substituteText(problem.objective, variables, xValues)} = ${formatFraction(zValue)}`,
    ),
  );
  html += conclusionBox(
    `The ${problem.max ? "maximum" : "minimum"} value is <b>z = ${formatFraction(zValue)}</b> when ${variables.map((v, i) => `<b>${v} = ${formatFraction(xValues[i])}</b>`).join(", ")}. The variables not in the basis are 0.`,
  );
  return {
    ok: true,
    html,
    x: xValues,
    z: zValue,
  };
}

// Reads the objective and constraints typed by the user and checks them; throws a readable error if something is wrong.
// ===== Reading the inputs and running a page =====
function readProblem(pageId, needTwoVars) {
  const isMax = true;
  const // only maximization is supported (simplex cannot solve min type)
    objective = parseObjective($("#ob-" + pageId).value);
  const variables = Object.keys(objective).sort((a, b) =>
    a.localeCompare(b, undefined, {
      numeric: true,
    }),
  );
  const constraints = $("#cs-" + pageId)
    .value.split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const constraint = parseLine(line);
      if (!constraint || isNaN(constraint.rhs)) throw `Could not read the constraint: ${line}`;
      if (constraint.sign == "<") constraint.sign = "<=";
      if (constraint.sign == ">") constraint.sign = ">=";
      return constraint;
    });
  if (!variables.length) throw "Could not read the objective function. Example: 3x + 4y";
  if (!constraints.length) throw "Please enter at least one constraint.";
  if (variables.length >= 3 && !variables.every((v) => /^x\d+$/.test(v)))
    throw "For 3 or more variables, name them x1, x2, x3, ... (example: 3x1 + 2x2 + 4x3).";
  if (needTwoVars && variables.length != 2)
    throw "This page needs exactly two variables (for example x and y). Use the Simplex page for more variables.";
  constraints.forEach((constraint) =>
    Object.keys(constraint.coefficients).forEach((v) => {
      if (!variables.includes(v))
        throw `The variable ${v} in a constraint is not in the objective function.`;
    }),
  );
  return {
    max: isMax,
    objective,
    variables,
    constraints,
  };
}
// Runs a solver, shows its HTML (or the error message), then draws any graphs that were requested.
function runAndShow(pageId, buildHtml) {
  const outputBox = $("#out-" + pageId);
  try {
    outputBox.innerHTML = buildHtml();
  } catch (error) {
    outputBox.innerHTML = `<div class="res err">${error.message || error}</div>`;
  }
  pendingDrawings.splice(0).forEach((callback) => callback());
}
const RUNNERS = {};
// ===== forms =====
// Builds the input form of a page (objective, constraints, button) and fills in the first example.
function buildForm(pageId, options) {
  if (!$("#f-" + pageId)) return;
  $("#f-" + pageId).innerHTML =
    `<div class="card">` +
    (options.hideObjective
      ? ""
      : `<label for="ob-${pageId}">Objective function (Maximize z)</label><input id="ob-${pageId}">`) +
    `<label for="cs-${pageId}">${options.constraintsLabel}</label><textarea id="cs-${pageId}"></textarea><p><button class="btn" id="b-${pageId}">${options.buttonText}</button></p></div>`;
  const fillExample = (example) => {
    if ($("#ob-" + pageId)) $("#ob-" + pageId).value = example[1] || "";
    $("#cs-" + pageId).value = example[2];
  };
  fillExample(options.examples[0]);
  $("#b-" + pageId).onclick = RUNNERS[pageId];
}
// Example problems loaded into the forms: [name, objective, constraints].
const EXAMPLES = {
  soap: ["Soap (Ex. 4-1)", "6x + 4y", "3x + 2y <= 200\n3x + 4y <= 100", "Max"],
  bread: ["Bread (Worksheet D2)", "40x + 30y", "6x + 3y <= 150\n4x + 5y <= 120", "Max"],
  c4: ["Corner Ex. 4", "3x + 4y", "2x - 3y <= 5\n4x + y <= 3", "Max"],
  s2: ["Module 2 example", "8x + 10y", "2x + y <= 50\nx + 2y <= 70", "Max"],
  w1: ["Simplex Worksheet 1", "120x + 100y", "2x + 2y <= 8\n5x + 3y <= 15", "Max"],
  m3: [
    "3 variables",
    "3x1 + 2x2 + 4x3",
    "x1 + x2 + 2x3 <= 4\n2x1 + 3x3 <= 5\n2x1 + x2 + 3x3 <= 7",
    "Max",
  ],
};
const CONSTRAINT_HINT = "Constraints (use <=, >= or =). Non-negativity is added automatically.";

// ===== receive a model sent from the LP Model page =====
// When the LP Model page sends a problem to Solver/Simplex, fill the form and solve it right away.
function receiveSend() {
  try {
    const sent = JSON.parse(sessionStorage.getItem("lpSend") || "null");
    if (sent && sent.id == document.body.dataset.page) {
      sessionStorage.removeItem("lpSend");
      $("#ob-" + sent.id).value = sent.objective;
      $("#cs-" + sent.id).value = sent.cs;
      RUNNERS[sent.id]();
    }
  } catch {
    // nothing was sent, or the data was unreadable: just show the normal form
  }
}
