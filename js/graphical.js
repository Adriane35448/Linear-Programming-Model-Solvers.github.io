// Graphical Method page (graphing linear inequalities)
RUNNERS.graphical = () =>
  runAndShow("graphical", () => {
    const constraints = $("#cs-graphical")
      .value.split("\n")
      .map((text) => text.trim())
      .filter(Boolean)
      .map((text) => {
        const constraint = parseLine(text);
        if (!constraint || isNaN(constraint.rhs)) throw `Could not read the inequality: ${text}`;
        return constraint;
      });
    if (!constraints.length) throw "Please enter at least one inequality.";
    let variables = [
      ...new Set(constraints.flatMap((constraint) => Object.keys(constraint.coefficients))),
    ].sort();
    if (variables.length > 2) throw "Use only two variables (x and y).";
    if (variables.length < 2) (variables.push(variables[0] == "x" ? "y" : "x"), variables.sort());
    const [xName, yName] = variables;
    const rawLines = $("#cs-graphical")
      .value.split("\n")
      .map((text) => text.trim())
      .filter(Boolean)
      .map((text) => text.replace("<=", "≤").replace(">=", "≥"));
    const inequalities = constraints.map((constraint, index) => ({
      xCoef: constraint.coefficients[xName] || 0,
      yCoef: constraint.coefficients[yName] || 0,
      sign: constraint.sign,
      rhs: constraint.rhs,
      text: rawLines[index],
    }));
    const view = viewForInequalities(inequalities);
    let html = "";
    inequalities.forEach((line, index) => {
      const testPoint = findTestPoint(line) || [0, 0];
      const value = line.xCoef * testPoint[0] + line.yCoef * testPoint[1];
      const isTrue = satisfies(value, line.sign, line.rhs);
      const isStrict = line.sign == "<" || line.sign == ">";
      html += stepBox(
        `Inequality ${index + 1}: ${line.text}`,
        `<p><b>Step 1:</b> Consider the equation.</p>` +
          equationBox(lineEquationText(line, xName, yName)) +
          `<p><b>Step 2:</b> Find the intercepts.</p>` +
          equationBox(interceptsText(line, xName, yName)) +
          `<p><b>Step 3:</b> Pick a test point not on the line: ${pointText(testPoint)}.</p>` +
          equationBox(
            `${line.text}\n${substituteLine(line, xName, yName, testPoint)} ${SIGN_SYMBOL[line.sign]} ${formatFraction(line.rhs)}\n${formatFraction(value)} ${SIGN_SYMBOL[line.sign]} ${formatFraction(line.rhs)}   →   ${isTrue}`,
          ) +
          (line.sign == "="
            ? conclusionBox(`The graph of ${line.text} is the line itself.`)
            : conclusionBox(
                `The statement is ${isTrue}, so the shaded region ${isTrue ? "contains" : "does not contain"} ${pointText(testPoint)}. The graph of <b>${line.text}</b> is the shaded region on that side of the line, <b>${isStrict ? "not including (dashed line)" : "including (solid line)"}</b> the line ${lineEquationText(line, xName, yName)}.`,
              )),
      );
    });
    const cornerPoints = [];
    inequalities.forEach((line) => {
      if (line.xCoef) cornerPoints.push([line.rhs / line.xCoef, 0]);
      if (line.yCoef) cornerPoints.push([0, line.rhs / line.yCoef]);
    });
    html += stepBox(
      inequalities.length > 1 ? "Graph of the system" : "Graph",
      graphHTML(inequalities, cornerPoints, null, view),
    );
    if (inequalities.length > 1) {
      let solutionPoints = [];
      for (let x = Math.ceil(view.x0 * 2) / 2; x <= view.x1; x += 0.5)
        for (let y = Math.ceil(view.y0 * 2) / 2; y <= view.y1; y += 0.5)
          if (
            inequalities.every((line) =>
              satisfies(line.xCoef * x + line.yCoef * y, line.sign, line.rhs),
            )
          )
            solutionPoints.push([x, y]);
      if (!solutionPoints.length)
        html += conclusionBox(
          "The shaded regions do not overlap, so the system has <b>no solution</b>.",
        );
      else {
        const centerX =
          solutionPoints.reduce((a, point) => a + point[0], 0) / solutionPoints.length;
        const centerY =
          solutionPoints.reduce((a, point) => a + point[1], 0) / solutionPoints.length;
        solutionPoints.sort(
          (point, q) =>
            Math.hypot(point[0] - centerX, point[1] - centerY) -
            Math.hypot(q[0] - centerX, q[1] - centerY),
        );
        const point = solutionPoints[0];
        html +=
          stepBox(
            "Check a point inside the common region",
            equationBox(
              inequalities
                .map(
                  (line, index) =>
                    `${String.fromCharCode(97 + index)}) ${line.text}:  ${substituteLine(line, xName, yName, point)} = ${formatFraction(line.xCoef * point[0] + line.yCoef * point[1])} ${SIGN_SYMBOL[line.sign]} ${formatFraction(line.rhs)}  ✓`,
                )
                .join("\n"),
            ),
          ) +
          conclusionBox(
            `The solution set of the system is the shaded region common to all the inequalities. The point ${pointText(point)} satisfies every inequality, so it is a solution of the system.`,
          );
      }
    }
    return html;
  });
buildForm("graphical", {
  hideObjective: 1,
  constraintsLabel: "Inequalities (one per line; use <, >, <=, >=). Several lines = a system.",
  buttonText: "Graph it",
  examples: [
    ["y > x + 2", 0, "y > x + 2"],
    ["y > 2x + 3", 0, "y > 2x + 3"],
    ["y >= -3x + 6", 0, "y >= -3x + 6"],
    ["x >= -4", 0, "x >= -4"],
    ["System 1", 0, "4x + y >= 8\nx <= 3"],
    ["System 2", 0, "3x + 2y <= 3\n4x + 5y >= 4"],
  ],
});
