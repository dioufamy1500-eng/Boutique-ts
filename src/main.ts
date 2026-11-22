import "./style.css";
import { catalogue } from "./catalogue.ts";

console.log("La boutique démarre");
console.log(catalogue);

import { formatPrix } from "./outils.ts";
console.log(formatPrix(62000));