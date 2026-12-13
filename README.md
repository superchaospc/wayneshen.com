# Wayne Cook Alone | Kitchen Shop

[wayneshen.com](https://wayneshen.com/) is the kitchen shop for Wayne Cook Alone. The catalog keeps the original order of all 32 products in eight categories, starting with cookbooks.

- Wayne fries an egg on the left of the banner. Sherry stir-fries vegetables at her own stove on the right. Both desktop and mobile layouts show the complete illustration.
- The header and footer link to YouTube, Instagram, Facebook and Threads as `@waynecookalone`. TikTok uses [@waynespricetag](https://www.tiktok.com/@waynespricetag).
- Product links retain the [previous storefront’s](https://github.com/superchaospc/wayneshen.com/tree/bbd532a) Amazon US tracking ID `weichaoshen-20`. The Associates disclosure appears beside the catalog and in the footer.

## Local preview

Run `python3 -m http.server 8000 --bind 127.0.0.1` from the repository root and open [localhost](http://127.0.0.1:8000/). GitHub Pages serves the root of `main` without a build step.

## Maintenance

Edit products in [index.html](index.html). When adding products, update the initial item count. Keep the social links in sync across the two navigation areas and structured data.

[shop.css](kitchen/shop.css) controls the layout. [shop.js](kitchen/shop.js) provides search and category filters. Bump both asset version strings in the HTML after changing either file. Check search, category counts, affiliate links and banner placement on mobile and desktop before publishing.

Barlow Condensed is distributed under the [SIL Open Font License](kitchen/fonts/OFL.txt).
