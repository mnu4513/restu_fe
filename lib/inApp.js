import { useEffect, useState } from "react";

// The Android customer app loads this site and adds this marker to its user agent.
// (The rider app uses "RestuRiderApp", which does not contain this string.)
export const CUSTOMER_APP_UA = "RestuApp/";

export function useInCustomerApp() {
  const [inApp, setInApp] = useState(false);
  useEffect(() => setInApp(navigator.userAgent.includes(CUSTOMER_APP_UA)), []);
  return inApp;
}
