/* Aura Tula — store data. Edit in /admin, then Export & upload (see README.md). */
(function (global) {
  var data = {
    settings: {
      businessName: "AURA TULA",
      tagline: "All-natural skincare, made in small batches",
      upiId: "",
      upiName: "AURA TULA",
      whatsapp: "919953790988",
      email: "",
      shippingFee: 79,
      freeShippingOver: 499,
      announcement: "Free shipping on orders over \u20B9499 \u00B7 100% natural \u00B7 Handmade in small batches",
      showAnnouncement: true,
      adminHash: "d6ca20b1dffe7c04e9a9cdf9a65240d5d3ba4d647b1db9d99619653f7e43effa"
    },
    products: [
      {
        id: "neem-tea-tree-soap",
        name: "Neem & Tea Tree Soap",
        category: "Soaps",
        price: 149, mrp: 199, stock: 40, unit: "100 g bar",
        badge: "Bestseller",
        image: "assets/img/neem-soap.jpg",
        short: "Cold-pressed neem and tea tree bar for oily, acne-prone skin.",
        description: "A hard-milled, cold-pressed bar made with neem leaf extract, tea tree oil and coconut oil. Cleans deeply without stripping, helps calm breakouts and leaves skin feeling squeaky clean. Suitable for face and body, all skin types.",
        ingredients: "Coconut oil, neem extract, tea tree oil, castor oil, olive oil, lye (saponified), vitamin E.",
        active: true
      },
      {
        id: "turmeric-glow-cream",
        name: "Turmeric Glow Face Cream",
        category: "Creams",
        price: 399, mrp: 549, stock: 25, unit: "50 g jar",
        badge: "Bestseller",
        image: "assets/img/turmeric-cream.jpg",
        short: "Daily moisturiser with turmeric and saffron for an even, lit-from-within glow.",
        description: "A rich yet non-greasy daily cream whipped with turmeric, saffron strands and cold-pressed almond oil. Intensely moisturises, visibly improves dullness and gives skin a warm, healthy glow. Use morning and night on a clean face.",
        ingredients: "Turmeric extract, saffron, almond oil, shea butter, aloe vera, beeswax, vitamin E. No parabens, no mineral oil.",
        active: true
      },
      {
        id: "aloe-vera-shampoo",
        name: "Aloe Vera Gentle Shampoo",
        category: "Shampoo",
        price: 299, mrp: 399, stock: 30, unit: "200 ml bottle",
        badge: "",
        image: "",
        short: "Sulphate-free everyday shampoo that cleanses gently and calms the scalp.",
        description: "A gentle, sulphate-free shampoo with fresh aloe vera pulp, amla and shikakai. Cleanses without drying, reduces itch and build-up, and leaves hair soft and manageable. Safe for coloured and treated hair. Use 2\u20133 times a week.",
        ingredients: "Aloe vera pulp, amla extract, shikakai, reetha, coconut-derived cleansers, lavender oil. No sulphates, no parabens.",
        active: true
      },
      {
        id: "coconut-milk-conditioner",
        name: "Coconut Milk Conditioner",
        category: "Conditioner",
        price: 349, mrp: 449, stock: 20, unit: "200 ml bottle",
        badge: "New",
        image: "assets/img/coconut-conditioner.jpg",
        short: "Creamy coconut conditioner that detangles, softens and adds shine.",
        description: "A creamy rinse-off conditioner with coconut milk, kokum butter and argan oil. Melts through tangles, repairs dry ends and restores shine without weighing hair down. Massage into lengths after shampoo, leave 3 minutes, rinse well.",
        ingredients: "Coconut milk, kokum butter, argan oil, aloe vera, plant-based emulsifier, vanilla essential oil.",
        active: true
      },
      {
        id: "rose-clay-soap",
        name: "Rose & Pink Clay Soap",
        category: "Soaps",
        price: 169, mrp: 219, stock: 35, unit: "100 g bar",
        badge: "",
        image: "assets/img/rose-soap.jpg",
        short: "French pink clay and rose petals for a soft, polished, lightly fragranced cleanse.",
        description: "A gentle polishing bar with French pink clay, dried rose petals and rose geranium oil. Buffs away dullness, evens texture and leaves a soft natural scent. Ideal for normal to sensitive skin.",
        ingredients: "Olive oil, coconut oil, pink clay, rose petals, rose geranium oil, shea butter (saponified).",
        active: true
      },
      {
        id: "shea-body-cream",
        name: "Shea Butter Body Cream",
        category: "Creams",
        price: 449, mrp: 599, stock: 15, unit: "150 g jar",
        badge: "Premium",
        image: "assets/img/face-pack.jpg",
        short: "Whipped shea and kokum butter cream for deep, lasting body moisture.",
        description: "A whipped body cream that sinks in fast and keeps skin soft for 24 hours. Made with unrefined shea butter, kokum butter and calendula-infused oil. Perfect for dry elbows, knees and winter skin. A little goes a long way.",
        ingredients: "Shea butter, kokum butter, calendula oil, sweet almond oil, vitamin E, lavender oil.",
        active: true
      },
      {
        id: "hibiscus-hair-oil",
        name: "Hibiscus Growth Hair Oil",
        category: "Hair Care",
        price: 329, mrp: 429, stock: 28, unit: "100 ml bottle",
        badge: "",
        image: "assets/img/hibiscus-oil.jpg",
        short: "Warm-infused hibiscus, bhringraj and curry leaf oil for stronger, shinier hair.",
        description: "A traditional warm-infused hair oil with hibiscus flowers, bhringraj, curry leaves and cold-pressed sesame oil. Massage into the scalp 2\u20133 times a week to support growth, reduce hair fall from breakage and add deep shine. Wash out after at least 1 hour.",
        ingredients: "Sesame oil, hibiscus, bhringraj, curry leaves, amla, fenugreek. No mineral oil, no synthetic fragrance.",
        active: true
      },
      {
        id: "multani-face-pack",
        name: "Multani Mitti Face Pack",
        category: "Creams",
        price: 199, mrp: 249, stock: 22, unit: "100 g pack",
        badge: "",
        image: "assets/img/shea-cream.jpg",
        short: "Multani mitti, sandalwood and turmeric pack for instant freshness and glow.",
        description: "A ready-to-mix powder pack of Multani mitti (Fuller\u2019s earth), sandalwood and turmeric, blended with dried rose and orange peel. Mix with rose water or curd, apply 15 minutes, rinse. Skin feels instantly clean, cool and bright.",
        ingredients: "Multani mitti, sandalwood powder, turmeric, rose petals, orange peel, gram flour.",
        active: true
      }
    ]
  };
  global.AURA_DEFAULT_DATA = data;
  if (typeof module !== "undefined" && module.exports) module.exports = data;
})(typeof window !== "undefined" ? window : globalThis);
