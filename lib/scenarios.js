var DAY_COUNT = 84;

function createScenario(seed, options) {
  options = options || {};
  var random = seeded(seed || 42);
  var products = [
    { id: 'rice-5kg', name: 'Rice 5kg', category: 'Staples', unitCost: 280, price: 340, shelfLife: 180, leadTime: 3 },
    { id: 'oil-1l', name: 'Cooking Oil 1L', category: 'Staples', unitCost: 120, price: 155, shelfLife: 365, leadTime: 4 },
    { id: 'biscuits', name: 'Biscuits', category: 'Packaged', unitCost: 18, price: 25, shelfLife: 45, leadTime: 2 },
    { id: 'milk-1l', name: 'Milk 1L', category: 'Dairy', unitCost: 28, price: 38, shelfLife: 7, leadTime: 1 }
  ];
  var sales = [];
  products.forEach(function (product, productIndex) {
    for (var day = 0; day < DAY_COUNT; day += 1) {
      var weekend = day % 7 >= 5 ? 1.35 : 1;
      var season = 1 + Math.sin(day / 9) * 0.18;
      var festival = (options.festivalDays || []).indexOf(day) >= 0 ? (options.festivalMultiplier || 1) : 1;
      var base = [5, 8, 20, 12][productIndex];
      var quantity = Math.max(0, Math.round(base * weekend * season * festival * (0.8 + random() * 0.4)));
      sales.push({ day: day, productId: product.id, quantity: quantity });
    }
  });
  var creditEvents = [];
  for (var creditDay = 7; creditDay < DAY_COUNT; creditDay += 14) {
    creditEvents.push({ day: creditDay, issued: 600, collected: creditDay >= 21 ? 450 : 0 });
  }
  var scenario = { id: options.id || 'scenario-' + (seed || 42), name: options.name || 'Normal demand', seed: seed || 42, days: DAY_COUNT, cashBudget: options.cashBudget || 100000, creditLimit: options.creditLimit || 5000, supplierDelayDays: options.supplierDelayDays || 0, products: products, sales: sales, creditEvents: creditEvents };
  scenario.totalDemand = sales.reduce(function (sum, sale) { return sum + sale.quantity; }, 0);
  return scenario;
}

function catalog() {
  return [
    createScenario(42, { id: 'normal-demand', name: 'Normal demand' }),
    createScenario(43, { id: 'festival-spike', name: 'Festival spike', festivalDays: [35, 36, 37, 38, 39, 40, 41, 42], festivalMultiplier: 1.55 }),
    createScenario(44, { id: 'supplier-delay', name: 'Supplier delay', supplierDelayDays: 3 }),
    createScenario(45, { id: 'cash-constrained', name: 'Cash-constrained shop', cashBudget: 40000, creditLimit: 3500 })
  ];
}

function seeded(seed) {
  var value = seed;
  return function () { value = (value * 9301 + 49297) % 233280; return value / 233280; };
}

module.exports = { createScenario: createScenario, catalog: catalog };
