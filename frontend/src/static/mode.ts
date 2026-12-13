/** True in the GitHub Pages build (`vite build --mode static`): everything runs in the browser. */
export const IS_STATIC: boolean = import.meta.env.MODE === "static" || import.meta.env.VITE_STATIC === "true";
