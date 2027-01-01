const ITEMS_DB = {
  tomatoes: {
    name: "Basket of Fresh Tomatoes (50kg)",
    originDefault: "Sokoto",
    labels: ["Jan", "Mar", "May", "Jul", "Sep", "Nov", "Now"],
    basePrices: [42000, 46000, 54000, 61000, 58000, 65000, 69000]
  },
  rice: {
    name: "50kg Bag of Rice",
    originDefault: "Lagos",
    labels: ["Jan", "Mar", "May", "Jul", "Sep", "Nov", "Now"],
    basePrices: [72000, 76000, 78500, 83000, 87500, 84500, 85000]
  },
  phone: {
    name: "Smartphone (128GB)",
    originDefault: "Lagos",
    labels: ["Jan", "Mar", "May", "Jul", "Sep", "Nov", "Now"],
    basePrices: [245000, 238000, 230000, 225000, 218000, 212000, 210000]
  }
};

const TRANSIT_DB = {
  keke: [250, 500],
  bus:  [200, 450],
  cab:  [1500, 3500]
};

const REPAIR_DB = [
  { keys: ["screen", "crack", "glass", "touch"], fault: "Display / Digitizer", part: 25000, labor: 5000 },
  { keys: ["battery", "drain", "charge"], fault: "Battery & Charging IC", part: 12000, labor: 4000 },
  { keys: ["fan", "heat", "noise"], fault: "Thermal & Fan Module", part: 9500, labor: 4500 }
];
