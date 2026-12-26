import "./style.css";
import "./enrichi.css";
import { catalogue } from "./catalogue.ts";
import { estTri, formatPrix, panierVersTexte, texteVersPanier, trierProduits } from "./outils.ts";
import {
  CODE_PROMO,
  TAUX_REMISE,
  ajouterAuPanier,
  changerQuantite,
  codeValide,
  nombreArticles,
  quantiteDans,
  resumeCommande,
  retirerDuPanier,
} from "./panier.ts";
import type { LignePanier, Produit, Tri } from "./types.ts";

const CLE = "boutique-panier";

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
const zoneSousTotal = trouver<HTMLElement>("#sous-total");
const zoneRemise = trouver<HTMLElement>("#remise");
const zoneLivraison = trouver<HTMLElement>("#livraison");
const zoneTotal = trouver<HTMLElement>("#total");
const compteur = trouver<HTMLSpanElement>("#compteur");
const champRecherche = trouver<HTMLInputElement>("#recherche");
const filtreCategorie = trouver<HTMLSelectElement>("#filtre-categorie");
const choixTri = trouver<HTMLSelectElement>("#tri");
const formulairePromo = trouver<HTMLFormElement>("#form-promo");
const champPromo = trouver<HTMLInputElement>("#code-promo");
const messagePromo = trouver<HTMLParagraphElement>("#message-promo");

// 2. État de l'application
let panier: LignePanier[] = texteVersPanier(localStorage.getItem(CLE), catalogue);
let tri: Tri = "aucun";
let codePromo = "";

function changerPanier(nouveau: LignePanier[]): void {
  panier = nouveau;
  localStorage.setItem(CLE, panierVersTexte(panier));
  afficherPanier();
  afficherCatalogue();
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

  const reste = produit.stock - quantiteDans(panier, produit.id);
  const stock = document.createElement("p");
  stock.className = "stock";
  let texte = "Ajouter au panier";

  if (produit.stock === 0) {
    stock.textContent = "Rupture de stock";
    texte = "Épuisé";
  } else if (reste === 0) {
    stock.textContent = "Tout le stock est dans votre panier";
    texte = "Stock atteint";
  } else if (reste <= 3) {
    stock.textContent = `Plus que ${reste} disponible(s)`;
  } else {
    stock.textContent = `En stock : ${reste}`;
  }

  const bouton = creerBouton(texte, () => changerPanier(ajouterAuPanier(panier, produit)), reste === 0);

  carte.append(titre, prix, stock, bouton);
  return carte;
}

function produitsAffiches(): Produit[] {
  const texte = champRecherche.value.trim().toLowerCase();
  const categorie = filtreCategorie.value;
  const filtres = catalogue.filter(
    (p) =>
      (categorie === "toutes" || p.categorie === categorie) &&
      p.nom.toLowerCase().includes(texte),
  );
  return trierProduits(filtres, tri);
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

  const texte = document.createElement("span");
  texte.textContent = `${produit.nom} : ${formatPrix(produit.prix * quantite)}`;

  const nombre = document.createElement("strong");
  nombre.textContent = String(quantite);

  const actions = document.createElement("div");
  actions.className = "actions";
  actions.append(
    creerBouton("-", () => changerPanier(changerQuantite(panier, produit.id, -1))),
    nombre,
    creerBouton(
      "+",
      () => changerPanier(changerQuantite(panier, produit.id, 1)),
      quantite >= produit.stock,
    ),
    creerBouton("Retirer", () => changerPanier(retirerDuPanier(panier, produit.id))),
  );

  li.append(texte, actions);
  return li;
}

function afficherPanier(): void {
  listePanier.replaceChildren(...panier.map(creerLignePanier));
  panierVide.hidden = panier.length > 0;
  boutonVider.disabled = panier.length === 0;

  const resume = resumeCommande(panier, codePromo);
  zoneSousTotal.textContent = formatPrix(resume.sousTotal);
  zoneRemise.textContent = formatPrix(resume.remise);
  zoneLivraison.textContent = resume.livraison === 0 ? "Offerte" : formatPrix(resume.livraison);
  zoneTotal.textContent = formatPrix(resume.total);
  compteur.textContent = String(nombreArticles(panier));
}

// 5. Événements
champRecherche.addEventListener("input", afficherCatalogue);
filtreCategorie.addEventListener("change", afficherCatalogue);

choixTri.addEventListener("change", () => {
  const valeur = choixTri.value;
  if (estTri(valeur)) {
    tri = valeur;
    afficherCatalogue();
  }
});

boutonVider.addEventListener("click", () => {
  if (confirm("Vider le panier ?")) changerPanier([]);
});

formulairePromo.addEventListener("submit", (evenement) => {
  evenement.preventDefault();
  const valide = codeValide(champPromo.value);
  codePromo = valide ? champPromo.value : "";
  messagePromo.textContent = valide
    ? `Code ${CODE_PROMO} appliqué : ${TAUX_REMISE * 100} % de remise.`
    : "Code inconnu.";
  afficherPanier();
});

afficherCatalogue();
afficherPanier();
