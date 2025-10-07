// Utility functions for the extension
export function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
export function isElementInViewport(el) {
  const rect = el.getBoundingClientRect();
  return (
    rect.top >= 0 &&
    rect.left >= 0 &&
    rect.bottom <= (window.innerHeight || document.documentElement.clientHeight) &&
    rect.right <= (window.innerWidth || document.documentElement.clientWidth)
  );
}

export function getConfigForCurrentSite(siteConfigs) {
  const hostname = window.location.hostname;
  for (const domain in siteConfigs) {
    if (hostname.includes(domain)) {
      return siteConfigs[domain];
    }
  }
  return siteConfigs.default;
}
