// @ts-check
import starlight from "@astrojs/starlight";
import { defineConfig } from "astro/config";

// https://astro.build/config
export default defineConfig({
  // Served from the domain root via GitHub Pages; see public/CNAME.
  site: "https://docs.arkalinuxgui.org",
  integrations: [
    starlight({
      title: "Arka Linux GUI",
      defaultLocale: "root",
      locales: {
        root: {
          label: "English",
          lang: "en",
        },
        de: {
          label: "German",
          lang: "de",
        },
      },
      logo: {
        src: "./src/assets/alg-logo.png",
      },
      components: {
        // Relative path to the custom component.
        Head: "./src/components/Head.astro",
      },
      social: [
        {
          icon: "github",
          label: "GitHub",
          href: "https://github.com/arch-linux-gui",
        },
      ],
      sidebar: [
        {
          label: "Guides",
          items: [
            // Each item here is one entry in the navigation menu.
            { label: "Example Guide", slug: "guides/example" },
          ],
        },
        {
          label: "Reference",
          items: [{ autogenerate: { directory: "reference" } }],
        },
      ],
      customCss: ["./src/styles/custom.css"],
    }),
  ],
});
