export interface ConversationMessage {
  role: 'user' | 'model';
  text: string;
}

interface UserContext {
  preferredColor?: string;
  preferredSize?: string;
  isAskingStyle?: boolean;
}

function extractUserContext(history: ConversationMessage[]): UserContext {
  const context: UserContext = {};
  const combinedHistory = history.map((h) => h.text.toLowerCase()).join(' ');

  if (combinedHistory.includes('black') || combinedHistory.includes('stealth')) {
    context.preferredColor = 'Stealth Black';
  } else if (combinedHistory.includes('white') || combinedHistory.includes('optic')) {
    context.preferredColor = 'Pure White';
  } else if (combinedHistory.includes('navy')) {
    context.preferredColor = 'Deep Navy Blue';
  } else if (combinedHistory.includes('royal') || combinedHistory.includes('blue')) {
    context.preferredColor = 'Signature Royal Blue';
  }

  if (combinedHistory.includes('3xl') || combinedHistory.includes('xxxl')) {
    context.preferredSize = '3XL';
  } else if (combinedHistory.includes('2xl') || combinedHistory.includes('xxl')) {
    context.preferredSize = '2XL';
  } else if (combinedHistory.includes('xl') || combinedHistory.includes('extra large')) {
    context.preferredSize = 'XL';
  } else if (combinedHistory.includes('large') || /\bl\b/.test(combinedHistory)) {
    context.preferredSize = 'Large (L)';
  } else if (combinedHistory.includes('medium') || /\bm\b/.test(combinedHistory)) {
    context.preferredSize = 'Medium (M)';
  } else if (combinedHistory.includes('small') || /\bs\b/.test(combinedHistory)) {
    context.preferredSize = 'Small (S)';
  } else if (combinedHistory.includes('xs') || combinedHistory.includes('extra small')) {
    context.preferredSize = 'Extra Small (XS)';
  }

  if (combinedHistory.includes('style') || combinedHistory.includes('outfit') || combinedHistory.includes('wear')) {
    context.isAskingStyle = true;
  }

  return context;
}

export function generateConversationalReply(
  userQuery: string,
  history: ConversationMessage[] = []
): string {
  const q = userQuery.toLowerCase().trim();
  const context = extractUserContext(history);

  // 1. Greetings and Introduction
  if (/^(hi|hello|hey|good\s(morning|afternoon|evening)|yo|sup|greetings)\b/i.test(q) || q === 'hi' || q === 'hello' || q === 'hey') {
    return `Hello! Welcome to Modaline. I am your Modaline Virtual Stylist and Website Guide.\n\nWe specialize in engineered everyday apparel, centered around our signature **Plain Cotton-Polyester T-Shirt** starting at **₱299**.\n\nWhether you need help selecting your ideal size, exploring our **180 GSM** fabric, or styling an outfit for the weekend, I am right here with you. How can I help you today? You can also jump right into our **[Shop Basics](#shop)** showcase!`;
  }

  // 2. Who are you / Identity
  if (q.includes('who are you') || q.includes('what can you do') || q.includes('what are you') || q.includes('your name')) {
    return `I am the official Modaline Virtual Stylist and Website Tour Guide. My goal is to make your shopping experience seamless and tailored to your tastes.\n\nHere is how I can assist you:\n* **Product Details**: Answer questions on our **180 GSM Plain Cotton-Polyester T-Shirt** construction and durability.\n* **Sizing & Fit Advice**: Recommend the right size from **XS** to **3XL** based on your preferred drape.\n* **Outfit Styling**: Suggest combinations with denim, chinos, jackets, and accessories.\n* **Instant Navigation**: Launch you straight to the **[Modaline Essential Tee](/product/essential-tee)** page, **[Shop Basics](#shop)**, or your **[Shopping Cart](#cart)**.\n\nWhat would you like to explore first?`;
  }

  // 3. Brand Story / What is Modaline / Mission
  if (q.includes('what is modaline') || q.includes('tell me about modaline') || q.includes('about the brand') || q.includes('mission') || q.includes('story')) {
    return `Modaline was founded on a straightforward philosophy: high-grade, durable everyday essentials should be comfortable and genuinely accessible, without inflated designer markups.\n\nInstead of spreading ourselves thin with fast-fashion trends, we focus on engineering the ultimate everyday staple: our **Plain Cotton-Polyester T-Shirt** with a refined **180 GSM** weight. It is breathable for warm tropical weather, holds its shape wash after wash, and starts at an honest price of **₱299**.\n\nYou can read more on **[Our Mission & Fabric](#mission)** or see our core essentials at **[Shop Basics](#shop)**.`;
  }

  // 4. Fabric, Material, GSM, Quality, Comfort, Shrinkage
  if (
    q.includes('fabric') ||
    q.includes('material') ||
    q.includes('gsm') ||
    q.includes('cotton') ||
    q.includes('polyester') ||
    q.includes('quality') ||
    q.includes('weight') ||
    q.includes('comfort') ||
    q.includes('shrink') ||
    q.includes('stretch') ||
    q.includes('bacon') ||
    q.includes('collar') ||
    q.includes('hot') ||
    q.includes('breathable')
  ) {
    let response = `Our shirts are crafted from a custom **Plain Cotton-Polyester T-Shirt** blend engineered at a balanced **180 GSM** (Grams per Square Meter).\n\nHere is why this fabric combination stands out:\n* **180 GSM Balanced Weight**: Thick enough to ensure zero see-through opacity and a crisp drape, yet breathable and light enough for humid, tropical weather.\n* **Combed Cotton Softness**: Provides natural breathability and an ultra-soft hand feel against your skin.\n* **Polyester Durability**: Grants high tensile strength, anti-shrink properties, and excellent shape recovery through repeated washing.\n* **Reinforced Rib Collar**: Specially knit to lay flat on your collarbone and resist stretching or "bacon collar" over time.\n\n`;

    if (context.preferredColor) {
      response += `In our **${context.preferredColor}** colorway, the fabric maintains rich color depth that resists fading. Would you like to check out the size options on the **[Modaline Essential Tee](/product/essential-tee)** page?`;
    } else {
      response += `Would you like me to guide you to the **[Modaline Essential Tee](/product/essential-tee)** page to view our colorways, or would you like advice on sizing?`;
    }
    return response;
  }

  // 5. Sizing, Fit, Measurements, Chart
  if (
    q.includes('size') ||
    q.includes('sizing') ||
    q.includes('fit') ||
    q.includes('chart') ||
    q.includes('measurement') ||
    q.includes('small') ||
    q.includes('medium') ||
    q.includes('large') ||
    q.includes('xl') ||
    q.includes('xxl') ||
    q.includes('oversized') ||
    q.includes('regular fit')
  ) {
    return `Our **Plain Cotton-Polyester T-Shirts** feature a tailored regular fit based on standard Asian sizing, available across seven sizes:\n\n* **Extra Small (XS)**: ₱299\n* **Small (S)**: ₱299\n* **Medium (M)**: ₱299\n* **Large (L)**: ₱299\n* **Extra Large (XL)**: ₱319\n* **2XL**: ₱339\n* **3XL**: ₱359\n\n**Fit Recommendations**:\n- **Classic Regular Fit**: Choose your normal true-to-size for a clean, sharp silhouette that sits neatly on the shoulders.\n- **Relaxed / Streetwear Drape**: Size up by one size for a modern, slightly boxy drop-shoulder look that is perfect for casual layering.\n\nYou can select your exact size directly on the **[Modaline Essential Tee](/product/essential-tee)** page. What fit do you normally prefer?`;
  }

  // 6. Pricing, Costs, Payment
  if (
    q.includes('price') ||
    q.includes('cost') ||
    q.includes('how much') ||
    q.includes('peso') ||
    q.includes('₱') ||
    q.includes('299') ||
    q.includes('expensive') ||
    q.includes('cheap') ||
    q.includes('affordable')
  ) {
    return `We believe in transparent, honest pricing for everyday staples:\n\n* Sizes **Extra Small (XS)**, **Small (S)**, **Medium (M)**, and **Large (L)** are **₱299** each.\n* Size **Extra Large (XL)** is **₱319**.\n* Size **2XL** is **₱339**.\n* Size **3XL** is **₱359**.\n\nEvery shirt is crafted with **180 GSM Plain Cotton-Polyester** fabric engineered to outlast typical fast-fashion tees. You can add items to your cart directly from **[Shop Basics](#shop)** or view your current cart at **[Shopping Cart](#cart)**!`;
  }

  // 7. Colors, Colorways, Black, White, Navy, Royal Blue
  if (
    q.includes('color') ||
    q.includes('shade') ||
    q.includes('black') ||
    q.includes('white') ||
    q.includes('navy') ||
    q.includes('royal') ||
    q.includes('blue')
  ) {
    let reply = `We offer four timeless colorways for our **Plain Cotton-Polyester T-Shirt**:\n\n* **Stealth Black**: Deep, sleek, and universally versatile. Perfect for monochrome fits or layered underneath an overshirt.\n* **Pure White**: Crisp, clean optic white with zero transparency thanks to the **180 GSM** knit.\n* **Deep Navy Blue**: A rich, sophisticated dark shade that pairs effortlessly with tan chinos or slacks.\n* **Signature Royal Blue**: An energetic, vibrant statement color that adds excitement to everyday denim.\n\n`;

    if (q.includes('black')) {
      reply = `Our **Stealth Black** tee is a customer favorite. Because of our **180 GSM** fabric, it holds deep pigment that resists fading after repeated wash cycles. It pairs effortlessly with light denim or khaki chinos for an elevated casual look.\n\nWould you like to view it in size **${context.preferredSize || 'your size'}** on the **[Modaline Essential Tee](/product/essential-tee)** page?`;
    } else if (q.includes('white')) {
      reply = `Our **Pure White** tee is engineered with enough density at **180 GSM** to be completely opaque and non-see-through, solving one of the biggest problems with white basic tees. It looks crisp with dark trousers or relaxed shorts.\n\nWould you like to head to the **[Modaline Essential Tee](/product/essential-tee)** page to configure your size?`;
    } else if (q.includes('navy')) {
      reply = `Our **Deep Navy Blue** is a refined, classic hue that offers a softer, more subtle alternative to black. It looks sharp paired with beige chinos, gray trousers, or clean white sneakers.\n\nWould you like to check it out in **[Shop Basics](#shop)**?`;
    } else if (q.includes('royal')) {
      reply = `Our **Signature Royal Blue** is Modaline's vibrant statement colorway. It brings energy to everyday casual outfits and looks great paired with neutral bottoms like off-white shorts or stone trousers.\n\nWould you like to view it on the **[Modaline Essential Tee](/product/essential-tee)** page?`;
    } else {
      reply += `You can view all four colors live in our interactive 3D stack at **[Shop Basics](#shop)**, or configure your order on the **[Modaline Essential Tee](/product/essential-tee)** page!`;
    }

    return reply;
  }

  // 8. Outfit Styling, Fashion Advice, Pairing
  if (
    q.includes('style') ||
    q.includes('outfit') ||
    q.includes('wear') ||
    q.includes('pair') ||
    q.includes('match') ||
    q.includes('recommend') ||
    q.includes('suggestion') ||
    q.includes('pants') ||
    q.includes('shoes') ||
    q.includes('jacket') ||
    q.includes('hangout') ||
    q.includes('date') ||
    q.includes('office')
  ) {
    const activeColor = context.preferredColor || 'Stealth Black';
    return `Here are a few versatile styling concepts built around our **${activeColor}** **Plain Cotton-Polyester T-Shirt**:\n\n* **The Weekend Minimalist**: Pair your **${activeColor}** tee with light-wash relaxed denim and clean white low-top sneakers. The contrast gives a balanced, effortlessly cool aesthetic.\n* **The Smart Casual Layer**: Wear the tee under an unbuttoned olive overshirt or chore jacket, paired with slim-straight chinos and leather loafers or boots.\n* **The Warm-Weather Chill**: Combine with tailored linen shorts or neutral khaki shorts and slide sandals or canvas trainers. Our **180 GSM** fabric maintains its clean structure without clinging in heat.\n\nSince our shirts hold their shape neatly at the collar and hem, they look intentional whether tucked in or left out. Would you like to select your size on the **[Modaline Essential Tee](/product/essential-tee)** page?`;
  }

  // 9. Garment Care, Washing, Laundry, Ironing
  if (
    q.includes('care') ||
    q.includes('wash') ||
    q.includes('laundry') ||
    q.includes('iron') ||
    q.includes('dry') ||
    q.includes('fade') ||
    q.includes('maintenance')
  ) {
    return `To ensure your **Plain Cotton-Polyester T-Shirt** stays in pristine condition for years, follow these simple care guidelines:\n\n* **Washing**: Machine wash cold or lukewarm (up to 30°C) with like colors. Use a gentle cycle with mild detergent.\n* **Drying**: Hang dry in the shade to preserve the fabric fibers and prevent heat stress. If using a tumble dryer, use low heat.\n* **Ironing**: Iron on medium heat if needed. Thanks to the polyester blend, wrinkles naturally fall out easily.\n* **Bleaching**: Avoid chlorine bleach on colored garments to preserve pigment depth.\n\nFollowing these steps keeps your shirt feeling soft and your ribbed collar lying perfectly flat!`;
  }

  // 10. Website Tour / Navigation / Where to go
  if (
    q.includes('tour') ||
    q.includes('around') ||
    q.includes('navigate') ||
    q.includes('where') ||
    q.includes('pages') ||
    q.includes('explore') ||
    q.includes('show me')
  ) {
    return `Welcome to the Modaline virtual boutique! Here are the primary areas you can explore:\n\n* **[Shop Basics](#shop)**: Our interactive 3D stacked T-shirt showcase featuring **Stealth Black**, **Pure White**, **Deep Navy Blue**, and **Signature Royal Blue**.\n* **[Modaline Essential Tee](/product/essential-tee)**: The full product page with complete size selector (XS to 3XL), color switcher, and instant Add to Bag.\n* **[Our Mission & Fabric](#mission)**: Learn about our fabric engineering, **180 GSM** construction, and honest pricing philosophy.\n* **[Shopping Cart](#cart)**: View your selected items, size breakdown, and order total.\n* **[Contact](#contact)**: Get in touch with our team for inquiries and community support.\n\nClick any highlighted link above and I will take you there right away!`;
  }

  // 11. Ordering, Cart, Checkout, Shipping
  if (
    q.includes('order') ||
    q.includes('buy') ||
    q.includes('cart') ||
    q.includes('checkout') ||
    q.includes('purchase') ||
    q.includes('shipping') ||
    q.includes('delivery')
  ) {
    return `Ordering on Modaline is simple:\n\n1. Head over to the **[Modaline Essential Tee](/product/essential-tee)** page or explore **[Shop Basics](#shop)**.\n2. Choose your preferred color (**Stealth Black**, **Pure White**, **Deep Navy Blue**, or **Signature Royal Blue**).\n3. Select your size from **XS** to **3XL** (base price is **₱299** for XS-L, XL is **₱319**, 2XL is **₱339**, 3XL is **₱359**).\n4. Click **Add to Bag** to open your **[Shopping Cart](#cart)** and review your order!\n\nWould you like me to open the **[Modaline Essential Tee](/product/essential-tee)** page for you now?`;
  }

  // 12. Courtesy, Thanks, Goodbyes
  if (q.includes('thank') || q.includes('salamat') || q.includes('appreciate')) {
    return `You are very welcome! It is my pleasure to help. If you have any other questions about our **Plain Cotton-Polyester T-Shirt**, sizing, or styling, I am right here.\n\nEnjoy exploring **[Shop Basics](#shop)**!`;
  }

  if (q.includes('bye') || q.includes('goodbye') || q.includes('see you')) {
    return `Goodbye! Thank you for visiting Modaline. Feel free to come back whenever you need styling tips or everyday essentials. Have a wonderful day!`;
  }

  // 13. Smart Contextual Fallback for any other inquiry
  let response = `Thank you for asking! At Modaline, we focus on engineering the highest-quality everyday basics at honest prices. Our core piece is the **Plain Cotton-Polyester T-Shirt** in a balanced **180 GSM** weight, starting at **₱299**.\n\n`;

  if (context.preferredColor) {
    response += `Since you were looking at **${context.preferredColor}**, I can help you choose the right size or show you outfit combinations that make it stand out.\n\n`;
  }

  response += `Here are a few quick ways to explore:\n* Check out the **[Modaline Essential Tee](/product/essential-tee)** page to pick your size and color.\n* Visit **[Shop Basics](#shop)** to see all our colorways in 3D.\n* Read about our fabric technology at **[Our Mission & Fabric](#mission)**.\n\nFeel free to ask me any specific question about sizing, styling, or fabric care!`;

  return response;
}
