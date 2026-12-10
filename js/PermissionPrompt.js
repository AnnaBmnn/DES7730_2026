/**
 * PermissionPrompt — translates the 8th Wall popup into French.
 *
 * On iPhone, the 8th Wall engine shows its own popup to ask for the
 * motion sensors ("AR requires access to device motion sensors").
 * Its text is written in English inside the engine, so we watch the page
 * and replace the text as soon as the popup appears.
 * The look of the popup is in style.css (.prompt-box-8w).
 */
const TRANSLATIONS = {
  'AR requires access to device motion sensors':
    "La réalité augmentée a besoin d'accéder aux capteurs de mouvement de votre appareil",
  Cancel: 'Annuler',
  Continue: 'Continuer',
};

function translate(root) {
  root.querySelectorAll('p, button').forEach((el) => {
    const text = el.textContent.trim();
    if (TRANSLATIONS[text]) el.textContent = TRANSLATIONS[text];
  });
}

export default function translatePermissionPrompt() {
  new MutationObserver((mutations) => {
    mutations.forEach(({ addedNodes }) => {
      addedNodes.forEach((node) => {
        if (node.classList?.contains('prompt-box-8w')) translate(node);
      });
    });
  }).observe(document.body, { childList: true });
}
