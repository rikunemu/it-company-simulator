import { openOffice } from "./officeHome";

void openOffice();

const switcher = document.querySelector<HTMLButtonElement>("#switchOffice")!;
const studio = location.hash === "#studio";
switcher.textContent = studio ? "従来版へ" : "新オフィスへ";
switcher.onclick = () => {
  history.replaceState(null, "", studio ? "#office" : "#studio");
  location.reload();
};
