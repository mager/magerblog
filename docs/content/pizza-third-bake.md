# Third pizza bake — December 6, 2026

Notes and photo checklist for the December 6 store-bought dough bake. The homemade dough experiment has its own draft.

## Proofing routine

Mager's usual routine: **2 hours on the counter**, then the pan rests **on a pouf near the fireplace for 45 minutes**. Rotate the pan so the opposite side faces the fireplace, then give it **another 45 minutes**. This is **3½ hours before baking**, so allow roughly **4 hours through baking and the final rest**. The earlier 2 p.m. start in the recipe is a shorter schedule.

The first photo for this bake shows the oiled dough pressed into a rough rectangle in the pan, before it reaches the corners. Additional photos have not been added yet.

## Bake result

Reported on December 7: the pizza was “phenom.” After adding the mozzarella and toppings, Mager baked it for **10 minutes**, then **8–10 more minutes after the sauce went on**. These are now the recipe's finishing times.

The recipe keeps its **8–10-minute bare-crust prebake at 450°F convection**; the exact prebake duration used on this attempt was not reported. That gives a recipe range of **26–30 minutes total in the oven**, followed by the **5-minute rest**.

## Photo checklist

- Dough after its final rise: get the whole pan and visible bubbles.
- Bare crust after prebaking: capture its color before adding toppings.
- Finished pizza: photograph the whole pizza, including the cheddar edges.
- Cut square: show the side of the crumb and the underside so we can compare the rise and browning.
- Optional: toppings laid out before baking.

Use landscape photos where practical. Record the dough brand and weight, room-temperature rest, oven setting, bake times, and what changed from the second bake. The reported bake result is recorded above; add any further observations when available.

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
