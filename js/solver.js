// Solver page
RUNNERS.solver = () =>
  runAndShow("solver", () => {
    const problem = readProblem("solver", true);
    const geometry = findVertices(problem);
    const best = findBest(problem, geometry);
    const simplexResult = solveSimplex(problem);
    let summary = "";
    if (best.point) {
      const agree = simplexResult.ok && Math.abs(simplexResult.z - best.value) < 1e-6;
      summary =
        sectionTitle("Final Summary") +
        `<div class="sc"><table><tr><th>Method</th><th>Optimal point (${problem.variables.join(", ")})</th><th>z</th></tr><tr><td>Graphical / Corner Principle</td><td>${pointText(best.point)}</td><td>${formatFraction(best.value)}</td></tr><tr><td>Simplex</td><td>${simplexResult.ok ? pointText(simplexResult.x) : "not applicable"}</td><td>${simplexResult.ok ? formatFraction(simplexResult.z) : "-"}</td></tr></table></div>` +
        conclusionBox(
          `${agree ? "Both methods agree. " : ""}The ${problem.max ? "maximum" : "minimum"} value of z = ${objectiveText(problem)} is <b>${formatFraction(best.value)}</b>, reached when ${problem.variables.map((variable, index) => `<b>${variable} = ${formatFraction(best.point[index])}</b>`).join(" and ")}.`,
        );
    }
    return (
      sectionTitle("Part 1: LP Model") +
      modelHTML(problem) +
      sectionTitle("Part 2: Graphical Method") +
      graphicalSolution(problem, geometry, best) +
      sectionTitle("Part 3: Corner Principle") +
      cornerSolution(problem, geometry, best) +
      sectionTitle("Part 4: Simplex Method") +
      simplexResult.html +
      summary
    );
  });
buildForm("solver", {
  constraintsLabel: CONSTRAINT_HINT + " Two variables.",
  buttonText: "Solve everything",
  examples: [EXAMPLES.c4, EXAMPLES.soap, EXAMPLES.bread, EXAMPLES.w1],
});
receiveSend();
