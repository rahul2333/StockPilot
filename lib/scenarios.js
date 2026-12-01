var DAY_COUNT = 84;

function createScenario(seed) {
  var random = seeded(seed || 42);
  var products = [
    { id: 'rice-5kg', name: 'Rice 5kg', unitCost: 280, price: 340, shelfLife: 180, leadTime: 3 },
    { id: 'oil-1l', name: 'Cooking Oil 1L', unitCost: 120, price: 155, shelfLife: 365, leadTime: 4 },
    { id: 'biscuits', name: 'Biscuits', unitCost: 18, price: 25, shelfLife: 45, leadTime: 2 }
  ];
  var sales = [];
  products.forEach(function (product, productIndex) {
    for (var day = 0; day < DAY_COUNT; day += 1) {
      var weekend = day % 7 >= 5 ? 1.35 : 1;
      var season = 1 + Math.sin(day / 9) * 0.18;
      var base = productIndex === 0 ? 5 : productIndex === 1 ? 8 : 20;
      var quantity = Math.max(0, Math.round(base * weekend * season * (0.8 + random() * 0.4)));
      sales.push({ day: day, productId: product.id, quantity: quantity });
    }
  });
  return { seed: seed || 42, days: DAY_COUNT, products: products, sales: sales };
}

function seeded(seed) {
  var value = seed;
  return function () {
    value = (value * 9301 + 49297) % 233280;
    return value / 233280;
  };
}

module.exports = { createScenario: createScenario };
