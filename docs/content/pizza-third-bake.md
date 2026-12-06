# Third pizza bake — December 6, 2026

Photo checklist for today's store-bought dough bake. The homemade dough experiment has its own draft.

- Dough after its final rise: get the whole pan and visible bubbles.
- Bare crust after prebaking: capture its color before adding toppings.
- Finished pizza: photograph the whole pizza, including the cheddar edges.
- Cut square: show the side of the crumb and the underside so we can compare the rise and browning.
- Optional: toppings laid out before baking.

Use landscape photos where practical. Record the dough brand and weight, room-temperature rest, oven setting, bake times, and what changed from the second bake. Add the actual results after dinner.

Upload the photos with `scripts/upload-photo.sh`, using the existing `2026-11-15-detroit-style-pizza-with-store-bought-dough` slug and dated basenames such as `proofed-dough-2026-12-06` and `finished-pizza-2026-12-06`. Keep the images out of Git.

Add the completed gallery directly below `## Bake photos`, before Second bake. Use the existing `recipe-bake` and `recipe-bake-grid` styles. Replace the markers below with the uploaded URLs and descriptions of the actual photos. Do not publish empty placeholders.

```html
<section class="recipe-bake" aria-labelledby="third-bake-photos">
  <header class="recipe-bake-heading">
    <h3 id="third-bake-photos">Third bake</h3>
    <p>December 6, 2026. [What changed and how it turned out.]</p>
  </header>
  <div class="recipe-bake-grid">
    <figure>
      <img src="[uploaded photo URL]" alt="[Description of the actual photo]" loading="lazy" decoding="async" />
      <figcaption>[Stage and observation.]</figcaption>
    </figure>
    <!-- Repeat for the other photos. -->
  </div>
</section>
```
