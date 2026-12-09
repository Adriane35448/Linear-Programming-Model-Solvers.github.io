// Reviewer page: module downloads and YouTube tutorial links
// Each "file" points to the module in the /modules folder of the project.
const MODS = [
  {
    n: 1,
    t: "Linear Programming",
    d: "Inequalities, formulation, graphical method",
    file: "../modules/module1.pdf",
    name: "Module-1-Linear-Programming.pdf",
    q: "linear programming graphical method",
  },
  {
    n: 2,
    t: "Simplex Method",
    d: "Slack variables, tableaus, pivoting",
    file: "../modules/module2.pdf",
    name: "Module-2-Simplex-Method.pdf",
    q: "simplex method linear programming",
  },
  {
    n: 3,
    t: "Two-Phase and Big-M Method",
    d: "Artificial variables, ≥ and = constraints",
    file: "../modules/module3.pdf",
    name: "Module-3-Two-Phase-and-Big-M.pdf",
    q: "big m method two phase method",
  },
  {
    n: 4,
    t: "Duality (Dual Method)",
    d: "Primal and dual problem formulation",
    file: "../modules/module4.pdf",
    name: "Module-4-Duality.pdf",
    q: "duality linear programming dual simplex",
  },
  {
    n: 5,
    t: "LP Formulation and Review",
    d: "Word problems, feasible region, simplex review (slides)",
    file: "../modules/module5.pptx",
    name: "Module-5-LP-Formulation-and-Review.pptx",
    q: "linear programming tutorial",
  },
];
if ($("#rv"))
  $("#rv").innerHTML = MODS.map(
    (m) =>
      `<div class="card"><span class="tag">Module ${m.n}</span><h3>${m.t}</h3><p class="mut">${m.d}</p><p><a class="btn" href="${m.file}" download="${m.name}">⬇ Download</a></p><a href="https://www.youtube.com/results?search_query=${encodeURIComponent(m.q)}" target="_blank" rel="noopener">▶ Watch tutorial on YouTube</a></div>`,
  ).join("");
