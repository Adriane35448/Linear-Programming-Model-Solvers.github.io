// Simplex Method page
RUNNERS.simplex = () => runAndShow("simplex", () => solveSimplex(readProblem("simplex")).html);
buildForm("simplex", {
  constraintsLabel: "Constraints (≤ type, any number of variables)",
  buttonText: "Solve with Simplex",
  examples: [EXAMPLES.s2, EXAMPLES.w1, EXAMPLES.bread, EXAMPLES.m3],
});
receiveSend();
