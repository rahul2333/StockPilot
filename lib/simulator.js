function simulate(scenario, policy, startDay, endDay) {
  startDay = startDay || 0;
  endDay = endDay || scenario.days;
  var inventory = {};
  var pending = [];
  var metrics = { revenue: 0, costOfGoodsSold: 0, purchaseSpend: 0, stockoutUnits: 0, totalDemand: 0, wasteUnits: 0, wasteValue: 0, excessInventoryValue: 0, orders: 0, orderUnits: 0, cashShortfalls: 0, creditRiskBreaches: 0, creditIssued: 0, creditCollected: 0, perProduct: {} };
  scenario.products.forEach(function (product) {
    inventory[product.id] = [{ units: 20, expiryDay: product.shelfLife }];
    metrics.perProduct[product.id] = { name: product.name, soldUnits: 0, stockoutUnits: 0, orderUnits: 0, wasteUnits: 0, endingUnits: 0 };
  });
  for (var day = startDay; day < endDay; day += 1) {
    receiveOrders(day, pending, inventory, metrics);
    expireInventory(day, inventory, scenario.products, metrics);
    applyCreditEvents(day, scenario, metrics);
    scenario.products.forEach(function (product) {
      var sale = scenario.sales.find(function (item) { return item.day === day && item.productId === product.id; });
      var demand = sale ? sale.quantity : 0;
      var sold = consumeInventory(inventory[product.id], demand);
      var lost = demand - sold;
      metrics.totalDemand += demand;
      metrics.stockoutUnits += lost;
      metrics.revenue += sold * product.price;
      metrics.costOfGoodsSold += sold * product.unitCost;
      metrics.perProduct[product.id].soldUnits += sold;
      metrics.perProduct[product.id].stockoutUnits += lost;
      if (day % 3 === 0) placeReorder(day, scenario, policy, product, inventory, pending, metrics);
    });
  }
  scenario.products.forEach(function (product) {
    var units = inventory[product.id].reduce(function (sum, lot) { return sum + lot.units; }, 0);
    metrics.perProduct[product.id].endingUnits = units;
    metrics.excessInventoryValue += units * product.unitCost;
  });
  metrics.cost = metrics.costOfGoodsSold;
  metrics.profit = metrics.revenue - metrics.costOfGoodsSold - metrics.wasteValue;
  metrics.cashExposure = metrics.purchaseSpend;
  metrics.serviceLevel = metrics.totalDemand ? 1 - metrics.stockoutUnits / metrics.totalDemand : 1;
  return metrics;
}

function receiveOrders(day, pending, inventory, metrics) {
  pending.filter(function (order) { return order.arrivalDay <= day; }).forEach(function (order) {
    inventory[order.productId].push({ units: order.units, expiryDay: day + order.shelfLife });
    metrics.perProduct[order.productId].orderUnits += order.units;
  });
  for (var index = pending.length - 1; index >= 0; index -= 1) if (pending[index].arrivalDay <= day) pending.splice(index, 1);
}

function expireInventory(day, inventory, products, metrics) {
  products.forEach(function (product) {
    inventory[product.id] = inventory[product.id].filter(function (lot) {
      if (lot.expiryDay < day) {
        metrics.wasteUnits += lot.units;
        metrics.wasteValue += lot.units * product.unitCost;
        metrics.perProduct[product.id].wasteUnits += lot.units;
        return false;
      }
      return true;
    });
  });
}

function consumeInventory(lots, demand) {
  var sold = 0;
  lots.sort(function (left, right) { return left.expiryDay - right.expiryDay; });
  lots.forEach(function (lot) { var used = Math.min(lot.units, Math.max(0, demand - sold)); lot.units -= used; sold += used; });
  return sold;
}

function placeReorder(day, scenario, policy, product, inventory, pending, metrics) {
  var recent = scenario.sales.filter(function (sale) { return sale.productId === product.id && sale.day < day && sale.day >= Math.max(0, day - policy.rules.lookbackDays); });
  var average = recent.length ? recent.reduce(function (sum, sale) { return sum + sale.quantity; }, 0) / recent.length : 0;
  var multiplier = day % 7 >= 5 ? policy.rules.weekendMultiplier : 1;
  var coverage = product.leadTime + scenario.supplierDelayDays + 1;
  var target = Math.ceil(average * coverage * policy.rules.reorderMultiplier * multiplier);
  var onHand = inventory[product.id].reduce(function (sum, lot) { return sum + lot.units; }, 0);
  var pipeline = pending.filter(function (order) { return order.productId === product.id; }).reduce(function (sum, order) { return sum + order.units; }, 0);
  var order = Math.min(200, Math.max(0, target - onHand - pipeline));
  var orderValue = order * product.unitCost;
  if (!order || orderValue > policy.rules.maxOrderValue) return;
  if (orderValue > scenario.cashBudget - metrics.purchaseSpend) { metrics.cashShortfalls += 1; return; }
  pending.push({ productId: product.id, units: order, arrivalDay: day + product.leadTime + scenario.supplierDelayDays, shelfLife: product.shelfLife });
  metrics.orders += 1;
  metrics.orderUnits += order;
  metrics.purchaseSpend += orderValue;
}

function applyCreditEvents(day, scenario, metrics) {
  scenario.creditEvents.filter(function (event) { return event.day === day; }).forEach(function (event) {
    metrics.creditIssued += event.issued;
    metrics.creditCollected += event.collected;
    if (metrics.creditIssued - metrics.creditCollected > scenario.creditLimit) metrics.creditRiskBreaches += 1;
  });
}

module.exports = { simulate: simulate };
