// LP Model page (mathematical formulation)
RUNNERS.lpmodel = () =>
  runAndShow("lpmodel", () => {
    const variableLines = $("#vr-lpmodel")
      .value.split("\n")
      .map((line) => line.trim())
      .filter(Boolean);
    const desc = {};
    const variables = [];
    variableLines.forEach((line) => {
      const match = line.match(/^([a-z]\d*)\s*=\s*(.+)$/i);
      if (!match)
        throw `Write each variable like: x = number of bath soaps (problem line: ${line})`;
      variables.push(match[1]);
      desc[match[1]] = match[2];
    });
    if (!variables.length) throw "Please define at least one decision variable.";
    if (variables.length >= 3 && !variables.every((v) => /^x\d+$/.test(v)))
      throw "For 3 or more variables, name them x1, x2, x3, ... (example: x1 = number of ...).";
    const objective = parseObjective($("#ob-lpmodel").value);
    const labels = [];
    const constraints = $("#cs-lpmodel")
      .value.split("\n")
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line, index) => {
        let label = "";
        const colonIndex = line.indexOf(":");
        if (colonIndex > 0) {
          label = line.slice(0, colonIndex).trim();
          line = line.slice(colonIndex + 1);
        }
        labels.push(label);
        const constraint = parseLine(line);
        if (!constraint || isNaN(constraint.rhs)) throw `Could not read the constraint: ${line}`;
        if (constraint.sign == "<") constraint.sign = "<=";
        if (constraint.sign == ">") constraint.sign = ">=";
        return constraint;
      });
    if (!Object.keys(objective).length || !constraints.length)
      throw "Please enter the objective function and at least one constraint.";
    [
      ...Object.keys(objective),
      ...constraints.flatMap((constraint) => Object.keys(constraint.coefficients)),
    ].forEach((v) => {
      if (!variables.includes(v))
        throw `The variable ${v} is not defined in the decision variables.`;
    });
    const problem = {
      max: true,
      objective,
      variables,
      constraints,
    };
    window.LASTM = {
      objective: $("#ob-lpmodel").value,
      cs: constraints.map((constraint) => constraintText(constraint, variables)).join("\n"),
    };
    return (
      modelHTML(problem, desc, labels, $("#me-lpmodel").value) +
      `<p><button class="btn" onclick="sendM('simplex')">Solve with Simplex</button>${variables.length == 2 ? `<button class="btn alt" onclick="sendM('solver')">Solve in the Solver</button>` : ""}</p>`
    );
  });
function sendM(id) {
  sessionStorage.setItem(
    "lpSend",
    JSON.stringify({
      id,
      ...window.LASTM,
    }),
  );
  location.href = id + ".html";
}
if ($("#f-lpmodel")) {
  $("#f-lpmodel").innerHTML =
    `<div class="card"><label for="me-lpmodel">What is being maximized?</label><input id="me-lpmodel"><label for="vr-lpmodel">Decision variables (one per line: name = meaning)</label><textarea id="vr-lpmodel"></textarea><label for="ob-lpmodel">Objective function</label><input id="ob-lpmodel"><label for="cs-lpmodel">Constraints (one per line: label: inequality)</label><textarea id="cs-lpmodel"></textarea><p><button class="btn" id="b-lpmodel">Formulate the model</button></p></div>`;
  const MODEL_EXAMPLES = [
    [
      "Soap (product mix)",
      "Max",
      "profit (in dollars)",
      "x = number of bath soaps\ny = number of laundry soaps",
      "6x + 4y",
      "Money (dollars): 3x + 2y <= 200\nTime (hours): 3x + 4y <= 100",
    ],
    [
      "Three products",
      "Max",
      "profit (in pesos)",
      "x1 = number of units of product A\nx2 = number of units of product B\nx3 = number of units of product C",
      "3x1 + 2x2 + 4x3",
      "Machine time (hours): x1 + x2 + 2x3 <= 4\nLabor (hours): 2x1 + 3x3 <= 5\nMaterial (kg): 2x1 + x2 + 3x3 <= 7",
    ],
    [
      "Bread (Rose)",
      "Max",
      "profit (in dollars)",
      "x = number of batches of bread A\ny = number of batches of bread B",
      "40x + 30y",
      "Oats (pounds): 6x + 3y <= 150\nFlour (pounds): 4x + 5y <= 120",
    ],
  ];
  const fillExample = (example) => {
    $("#me-lpmodel").value = example[2];
    $("#vr-lpmodel").value = example[3];
    $("#ob-lpmodel").value = example[4];
    $("#cs-lpmodel").value = example[5];
  };
  fillExample(MODEL_EXAMPLES[0]);
  $("#b-lpmodel").onclick = RUNNERS.lpmodel;
}
receiveSend();
