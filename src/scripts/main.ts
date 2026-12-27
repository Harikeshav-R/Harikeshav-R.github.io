import { initCursor } from "./cursor";
import { initPreview } from "./preview";
import { initRules } from "./rules";
import { initSearch } from "./search";
import { initScrollEffects } from "./scroll";

// Order matters: preview creates #preview, which the scroll handler looks up.
initRules();
initPreview();
initCursor();
initSearch();
initScrollEffects();
