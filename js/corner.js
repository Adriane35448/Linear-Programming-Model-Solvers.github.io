// Corner Principle page
RUNNERS.corner = () =>
  runAndShow("corner", () => {
    const problem = readProblem("corner", true);
    const geometry = findVertices(problem);
    const best = findBest(problem, geometry);
    return graphicalSolution(problem, geometry, best) + cornerSolution(problem, geometry, best);
  });
buildForm("corner", {
  constraintsLabel: CONSTRAINT_HINT + " Two variables.",
  buttonText: "Apply the corner principle",
  examples: [EXAMPLES.c4, EXAMPLES.soap, EXAMPLES.bread, EXAMPLES.w1],
});
receiveSend();
