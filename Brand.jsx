import { h } from "preact";
import logo from "./barolit.png";

const favicon = document.createElement("link");
favicon.rel = "icon";
favicon.href = logo;
document.head.append(favicon);

export function Brand() {
  return (
    <div class="brand">
      <img src={logo} alt="" width="48" height="48" />
      Baroli<span>Ofertas</span>
    </div>
  );
}
