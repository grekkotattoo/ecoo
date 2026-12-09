import { continueRender, delayRender, staticFile } from "remotion";
import { FONT_DISPLAY, FONT_UI } from "./theme";

let done = false;
/** Registra las tipografías locales (OFL) una sola vez por pestaña. */
export const loadFonts = () => {
  if (done || typeof document === "undefined") return;
  done = true;
  const h = delayRender("fuentes");
  Promise.all([
    new FontFace(FONT_DISPLAY, `url(${staticFile("fonts/Anton.woff")})`).load(),
    new FontFace(FONT_UI, `url(${staticFile("fonts/Inter-SemiBold.otf")})`, { weight: "600" }).load(),
    new FontFace(FONT_UI, `url(${staticFile("fonts/Inter-Bold.otf")})`, { weight: "700" }).load(),
    new FontFace(FONT_UI, `url(${staticFile("fonts/Inter-ExtraBold.otf")})`, { weight: "800" }).load(),
  ])
    .then((fs) => {
      fs.forEach((f) => (document.fonts as unknown as { add: (x: FontFace) => void }).add(f));
      continueRender(h);
    })
    .catch((e) => {
      console.error(e);
      continueRender(h);
    });
};
