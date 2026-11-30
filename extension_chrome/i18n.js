export function t(name, ...values) {
  return chrome.i18n.getMessage(name).replace(/\{(\d+)\}/g, (_, index) => String(values[Number(index)] ?? ""));
}

document.documentElement.lang = chrome.i18n.getUILanguage();
for (const node of document.querySelectorAll("[data-msg]")) node.textContent = t(node.dataset.msg);
for (const node of document.querySelectorAll("[data-label]")) node.setAttribute("aria-label", t(node.dataset.label));
for (const node of document.querySelectorAll("[data-placeholder]")) node.placeholder = t(node.dataset.placeholder);
