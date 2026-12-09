import { Suspense, lazy } from "react";
import { usePhone } from "./phone/usePhone";

// Two pages, each loaded only where it is shown: the phone page (src/phone) and the desktop scenes (DesktopApp),
// so a phone never downloads the desktop's code, three.js included.
const PhoneSite = lazy(() => import("./phone/PhoneSite"));
const DesktopApp = lazy(() => import("./DesktopApp"));

export function App() {
  const phone = usePhone();
  return <Suspense fallback={null}>{phone ? <PhoneSite /> : <DesktopApp />}</Suspense>;
}
