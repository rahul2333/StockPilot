function simulate(scenario, policy, startDay, endDay) {
  var inventory = {};
  var cash = 100000;
  var metrics = { revenue: 0, costOfGoodsSold: 0, purchaseSpend: 0, stockoutUnits: 0, excessInventoryValue: 0, orders: 0, creditRiskBreaches: 0 };
  scenario.products.forEach(function (product) { inventory[product.id] = 20; });
  for (var day = startDay; day < endDay; day += 1) {
    scenario.products.forEach(function (product) {
      var demand = scenario.sales.filter(function (sale) { return sale.day === day && sale.productId === product.id; })[0].quantity;
      var available = inventory[product.id];
      var sold = Math.min(available, demand);
      inventory[product.id] -= sold;
      metrics.revenue += sold * product.price;
      metrics.costOfGoodsSold += sold * product.unitCost;
      metrics.stockoutUnits += demand - sold;
      if (day % 3 === 0) {
        var recent = scenario.sales.filter(function (sale) { return sale.productId === product.id && sale.day < day && sale.day >= Math.max(0, day - policy.rules.lookbackDays); });
        var average = recent.length ? recent.reduce(function (sum, sale) { return sum + sale.quantity; }, 0) / recent.length : 0;
        var multiplier = day % 7 >= 5 ? policy.rules.weekendMultiplier : 1;
        var order = Math.min(200, Math.ceil(average * policy.rules.reorderMultiplier * multiplier));
        var orderValue = order * product.unitCost;
        if (orderValue <= policy.rules.maxOrderValue && orderValue <= cash) {
          inventory[product.id] += order;
          cash -= orderValue;
          metrics.orders += order;
          metrics.purchaseSpend += orderValue;
        }
      }
    });
  }
  scenario.products.forEach(function (product) { metrics.excessInventoryValue += inventory[product.id] * product.unitCost; });
  metrics.cost = metrics.costOfGoodsSold;
  metrics.profit = metrics.revenue - metrics.costOfGoodsSold;
  metrics.cashExposure = metrics.purchaseSpend;
  return metrics;
}

module.exports = { simulate: simulate };
