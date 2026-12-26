import "./style.css";
import "./enrichi.css";
import { catalogue } from "./catalogue.ts";
import { formatPrix } from "./outils.ts";
import {
  ajouterAuPanier,
  nombreArticles,
  retirerDuPanier,
  totalPanier,
} from "./panier.ts";
import type { LignePanier, Produit } from "./types.ts";

// 1. Éléments de la page
function trouver<T extends HTMLElement>(selecteur: string): T {
  const element = document.querySelector<T>(selecteur);
  if (!element) {
    throw new Error(`Élément ${selecteur} introuvable : vérifiez index.html`);
  }
  return element;
}

const zoneCatalogue = trouver<HTMLDivElement>("#catalogue");
const listePanier = trouver<HTMLUListElement>("#lignes-panier");
const panierVide = trouver<HTMLParagraphElement>("#panier-vide");
const boutonVider = trouver<HTMLButtonElement>("#vider");
const zoneTotal = trouver<HTMLElement>("#total");
const compteur = trouver<HTMLSpanElement>("#compteur");
const champRecherche = trouver<HTMLInputElement>("#recherche");
const filtreCategorie = trouver<HTMLSelectElement>("#filtre-categorie");

// 2. État de l'application
let panier: LignePanier[] = [];

function changerPanier(nouveau: LignePanier[]): void {
  panier = nouveau;
  afficherPanier();
}

function creerBouton(texte: string, action: () => void, desactive = false): HTMLButtonElement {
  const bouton = document.createElement("button");
  bouton.type = "button";
  bouton.textContent = texte;
  bouton.disabled = desactive;
  bouton.addEventListener("click", action);
  return bouton;
}

// 3. Catalogue
function creerCarte(produit: Produit): HTMLElement {
  const carte = document.createElement("article");
  carte.className = "carte";

  const titre = document.createElement("h3");
  titre.textContent = produit.nom;

  const prix = document.createElement("p");
  prix.className = "prix";
  prix.textContent = formatPrix(produit.prix);

  const epuise = produit.stock === 0;
  const bouton = creerBouton(
    epuise ? "Épuisé" : "Ajouter au panier",
    () => changerPanier(ajouterAuPanier(panier, produit)),
    epuise,
  );

  carte.append(titre, prix, bouton);
  return carte;
}

function produitsAffiches(): Produit[] {
  const texte = champRecherche.value.trim().toLowerCase();
  const categorie = filtreCategorie.value;
  return catalogue.filter(
    (p) =>
      (categorie === "toutes" || p.categorie === categorie) &&
      p.nom.toLowerCase().includes(texte),
  );
}

function afficherCatalogue(): void {
  const produits = produitsAffiches();
  if (produits.length === 0) {
    zoneCatalogue.textContent = "Aucun produit ne correspond à votre recherche.";
    return;
  }
  zoneCatalogue.replaceChildren(...produits.map(creerCarte));
}

// 4. Panier
function creerLignePanier(ligne: LignePanier): HTMLLIElement {
  const { produit, quantite } = ligne;
  const li = document.createElement("li");
  li.textContent = `${quantite} x ${produit.nom} : ${formatPrix(produit.prix * quantite)} `;
  li.append(creerBouton("Retirer", () => changerPanier(retirerDuPanier(panier, produit.id))));
  return li;
}

function afficherPanier(): void {
  listePanier.replaceChildren(...panier.map(creerLignePanier));
  panierVide.hidden = panier.length > 0;
  boutonVider.disabled = panier.length === 0;

  zoneTotal.textContent = formatPrix(totalPanier(panier));
  compteur.textContent = String(nombreArticles(panier));
}

// 5. Événements
champRecherche.addEventListener("input", afficherCatalogue);
filtreCategorie.addEventListener("change", afficherCatalogue);

boutonVider.addEventListener("click", () => {
  if (confirm("Vider le panier ?")) changerPanier([]);
});

afficherCatalogue();
afficherPanier();
