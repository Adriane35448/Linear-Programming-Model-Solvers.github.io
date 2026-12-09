// Shared by every page: DOM shortcuts and the mobile menu button
const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
if ($("#mb")) $("#mb").onclick = () => $("#nv").classList.toggle("open");
