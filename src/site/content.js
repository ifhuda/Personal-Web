import { createContext, useContext } from "react";

// The public site reads content from context so the admin dashboard can render
// the very same pages with unsaved draft data (live preview).
export const ContentContext = createContext(null);
export const useContent = () => useContext(ContentContext);

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function formatMonth(ym) {
  if (!ym) return "";
  const [y, m] = ym.split("-");
  return m ? `${MONTHS[Number(m) - 1]} ${y}` : y;
}

export function formatPeriod(start, end) {
  return `${formatMonth(start)} – ${end ? formatMonth(end) : "Present"}`;
}

export function isExpired(ym, now = new Date()) {
  if (!ym) return false;
  const [y, m] = ym.split("-").map(Number);
  return y * 12 + m - 1 < now.getFullYear() * 12 + now.getMonth();
}
