/** Tailwind config used only to build the stylesheet that ships inside exported static sites.
 *  It scans the Python exporter, which writes the same class names as the React renderer. */
export default {
  content: ["../backend/app/export/html_site.py"],
  corePlugins: {},
  theme: { extend: {} },
  plugins: [],
};
