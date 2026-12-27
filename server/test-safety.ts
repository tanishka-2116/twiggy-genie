import { getDishById } from "./src/services/catalog.service";

for (let i = 1; i <= 3000; i++) {
  const id = `D${String(i).padStart(4, "0")}`;
  const dish = getDishById(id);

  if (
    dish &&
    dish.allergens.some((a) =>
      a.toLowerCase().includes("peanut")
    )
  ) {
    console.log({
      id: dish.id,
      name: dish.name,
      allergens: dish.allergens,
    });
  }
}