const CUSTOMER_COOKIE_NAME = 'once_more_customer';

export function setCookie(name, value, days = 30) {
  if (typeof document === 'undefined') return;
  const maxAge = days * 24 * 60 * 60;
  const encoded = encodeURIComponent(JSON.stringify(value));
  document.cookie = `${name}=${encoded}; path=/; max-age=${maxAge}; SameSite=Lax`;
}

export function getCookie(name) {
  if (typeof document === 'undefined') return null;
  const prefix = `${name}=`;
  const parts = document.cookie.split(';');
  for (let i = 0; i < parts.length; i++) {
    const part = parts[i].trim();
    if (part.startsWith(prefix)) {
      const raw = part.slice(prefix.length);
      try {
        return JSON.parse(decodeURIComponent(raw));
      } catch {
        return null;
      }
    }
  }
  return null;
}

export function deleteCookie(name) {
  if (typeof document === 'undefined') return;
  document.cookie = `${name}=; path=/; max-age=0; SameSite=Lax`;
}

export function getCustomerCookie() {
  return getCookie(CUSTOMER_COOKIE_NAME);
}

export function setCustomerCookie(customer) {
  if (!customer) return;
  setCookie(
    CUSTOMER_COOKIE_NAME,
    {
      id: customer.id,
      name: customer.name,
      mobile: customer.mobile,
      email: customer.email || '',
    },
    30
  );
}

export function clearCustomerCookie() {
  deleteCookie(CUSTOMER_COOKIE_NAME);
}
