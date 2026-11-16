import type { ImageKey, MenuCategory, MenuItem } from '../types';

function makeItem(
  id: string,
  cafeId: string,
  name: string,
  category: MenuCategory,
  price: number,
  description: string,
  imageKey: ImageKey,
  prepMins = 10,
  stock = 25,
  calories = 520,
  soldToday = 14
): MenuItem {
  return {
    id,
    cafeId,
    name,
    category,
    price,
    description,
    prepMins,
    stock,
    available: true,
    calories,
    imageKey,
    soldToday,
  };
}

export const INITIAL_MENU_ITEMS: MenuItem[] = [
  // =========================================================================
  // RBSB CAFE — MENU MASAKAN PANAS (Image 1: /assets/aistudio/image_409ecf0e.png)
  // =========================================================================
  // 1. NASI GORENG (29 items)
  makeItem('rbsb-ng-biasa', 'cafe-rbsb', 'N.G. Biasa', 'Nasi Goreng', 5.5, 'Classic wok-fried rice with egg, vegetables, and house seasoning.', 'ramen', 9, 35, 580, 44),
  makeItem('rbsb-ng-cina', 'cafe-rbsb', 'N.G. Cina', 'Nasi Goreng', 5.5, 'Chinese-style fragrant fried rice with diced chicken, egg, and mixed peas.', 'ramen', 9, 30, 560, 31),
  makeItem('rbsb-ng-kampung', 'cafe-rbsb', 'N.G. Kampung', 'Nasi Goreng', 6.0, 'Traditional village fried rice with anchovies, kangkung, and bird’s eye chili.', 'ramen', 10, 32, 620, 49),
  makeItem('rbsb-ng-cili-padi', 'cafe-rbsb', 'N.G. Cili Padi', 'Nasi Goreng', 6.0, 'Fiery pounded bird’s eye chili fried rice seared over high flame.', 'ramen', 10, 26, 590, 28),
  makeItem('rbsb-ng-pattaya', 'cafe-rbsb', 'N.G. Pattaya', 'Nasi Goreng', 7.0, 'Savory fried rice wrapped inside a golden folded omelette with chili sauce.', 'ramen', 11, 28, 690, 41),
  makeItem('rbsb-ng-usa', 'cafe-rbsb', 'N.G. USA', 'Nasi Goreng', 8.0, 'Fried rice served with red-cooked beef, fried egg, and crisp cucumber slices.', 'ramen', 13, 24, 780, 52),
  makeItem('rbsb-ng-daging-merah', 'cafe-rbsb', 'N.G. Daging Merah', 'Nasi Goreng', 7.0, 'Fried rice topped with tender braised beef in sweet-savory red chili gravy.', 'ramen', 12, 22, 710, 27),
  makeItem('rbsb-ng-ikan-masin', 'cafe-rbsb', 'N.G. Ikan Masin', 'Nasi Goreng', 6.0, 'Wok-tossed fried rice infused with crispy salted fish and crunchy kale.', 'ramen', 10, 25, 600, 23),
  makeItem('rbsb-ng-sardin', 'cafe-rbsb', 'N.G. Sardin', 'Nasi Goreng', 6.5, 'Tomato-braised sardine fried rice with sliced onions and lime.', 'ramen', 10, 20, 610, 16),
  makeItem('rbsb-ng-seafood', 'cafe-rbsb', 'N.G. Seafood (Satfood)', 'Nasi Goreng', 8.0, 'Loaded seafood fried rice with prawns, squid rings, and scallions.', 'poke', 12, 20, 680, 34),
  makeItem('rbsb-ng-ayam-goreng', 'cafe-rbsb', 'N.G. Ayam Goreng', 'Nasi Goreng', 7.0, 'Fragrant fried rice paired with crispy spiced fried chicken.', 'burger', 12, 28, 760, 45),
  makeItem('rbsb-ng-thai', 'cafe-rbsb', 'N.G. Thai', 'Nasi Goreng', 6.0, 'Thai-style aromatic fried rice with lime zest, garlic, and coriander.', 'ramen', 10, 24, 590, 21),
  makeItem('rbsb-ng-udang', 'cafe-rbsb', 'N.G. Udang', 'Nasi Goreng', 7.0, 'Wok-fired fried rice tossed with fresh tiger prawns and spring onion.', 'poke', 11, 20, 640, 19),
  makeItem('rbsb-ng-sotong', 'cafe-rbsb', 'N.G. Sotong', 'Nasi Goreng', 7.0, 'Savory fried rice stir-fried with tender squid rings and garlic chili.', 'poke', 11, 20, 630, 18),
  makeItem('rbsb-ng-tomyam', 'cafe-rbsb', 'N.G. Tomyam', 'Nasi Goreng', 6.5, 'Zesty lemongrass and kaffir lime tomyam paste fried rice.', 'ramen', 10, 26, 610, 33),
  makeItem('rbsb-ng-belacan-sotong', 'cafe-rbsb', 'N.G. Belacan Sotong', 'Nasi Goreng', 8.5, 'Shrimp-paste chili fried rice crowned with crispy spiced squid.', 'poke', 13, 18, 720, 22),
  makeItem('rbsb-ng-rbsb', 'cafe-rbsb', 'N.G. RBSB', 'Nasi Goreng', 8.0, 'RBSB house signature fried rice with chicken, prawn, fried egg, and keropok.', 'ramen', 12, 30, 790, 58),
  makeItem('rbsb-ng-paprik-ayam', 'cafe-rbsb', 'N.G. Paprik Ayam', 'Nasi Goreng', 7.0, 'Fried rice served alongside spicy-sweet stir-fried paprik chicken and veggies.', 'ramen', 12, 25, 700, 36),
  makeItem('rbsb-ng-paprik-daging', 'cafe-rbsb', 'N.G. Paprik Daging', 'Nasi Goreng', 7.0, 'Fried rice served alongside wok-seared beef paprik with long beans and carrots.', 'ramen', 12, 22, 720, 25),
  makeItem('rbsb-ng-ayam-kunyit', 'cafe-rbsb', 'N.G. Ayam Kunyit', 'Nasi Goreng', 7.0, 'Fried rice topped with crispy golden turmeric chicken, long beans, and onions.', 'ramen', 11, 28, 710, 42),
  makeItem('rbsb-ng-cendawan', 'cafe-rbsb', 'N.G. Cendawan', 'Nasi Goreng', 7.0, 'Savory mushroom fried rice finished with oyster sauce glaze.', 'ramen', 10, 20, 580, 15),
  makeItem('rbsb-ng-ayam-blackpepper', 'cafe-rbsb', 'N.G. Ayam Blackpepper', 'Nasi Goreng', 7.0, 'Fried rice paired with crushed black pepper chicken and bell peppers.', 'ramen', 12, 24, 700, 29),
  makeItem('rbsb-ng-bujang', 'cafe-rbsb', 'N.G. Bujang Kuah Sup / Tomyam', 'Nasi Goreng', 4.0, 'Student-budget plain fried rice served with warm clear soup or tomyam broth.', 'ramen', 8, 40, 480, 61),
  makeItem('rbsb-ng-blackpepper', 'cafe-rbsb', 'N.G. Blackpepper', 'Nasi Goreng', 5.5, 'Wok-fried rice tossed directly in aromatic cracked black pepper sauce.', 'ramen', 9, 25, 570, 17),
  makeItem('rbsb-ng-kerabu', 'cafe-rbsb', 'N.G. Kerabu', 'Nasi Goreng', 5.5, 'Fragrant herb fried rice with finely sliced lemongrass, torch ginger, and lime.', 'poke', 10, 22, 540, 19),
  makeItem('rbsb-ng-daging-kunyit', 'cafe-rbsb', 'N.G. Daging Kunyit', 'Nasi Goreng', 7.0, 'Fried rice crowned with tender turmeric-seared beef strips and sweet onions.', 'ramen', 12, 22, 720, 24),
  makeItem('rbsb-ng-telur-bistik', 'cafe-rbsb', 'N.G. Telur Bistik', 'Nasi Goreng', 8.0, 'Fried rice draped in an egg omelette topped with sweet-chili minced meat gravy.', 'ramen', 13, 20, 770, 28),
  makeItem('rbsb-ng-belacan', 'cafe-rbsb', 'N.G. Belacan', 'Nasi Goreng', 6.0, 'Spicy roasted shrimp-paste fried rice with crisp cucumber and chili.', 'ramen', 9, 24, 590, 21),
  makeItem('rbsb-ng-daging', 'cafe-rbsb', 'N.G. Daging', 'Nasi Goreng', 7.0, 'Savory wok-fried rice stir-fried with marinated sliced beef.', 'ramen', 11, 24, 680, 26),

  // 2. NASI & LAUK-PAUK (8 items)
  makeItem('rbsb-nasi-tomyam-ayam', 'cafe-rbsb', 'Nasi + Tomyam Ayam', 'Nasi & Lauk', 6.5, 'Steamed white rice served with hot & sour chicken tomyam soup.', 'ramen', 10, 28, 610, 35),
  makeItem('rbsb-nasi-tomyam-daging', 'cafe-rbsb', 'Nasi + Tomyam Daging', 'Nasi & Lauk', 7.5, 'Steamed white rice served with rich spicy-tangy beef tomyam soup.', 'ramen', 11, 24, 650, 28),
  makeItem('rbsb-nasi-sup-ayam', 'cafe-rbsb', 'Nasi + Sup Ayam', 'Nasi & Lauk', 6.5, 'Steamed white rice with spiced chicken broth, celery, and fried shallots.', 'ramen', 10, 28, 560, 30),
  makeItem('rbsb-nasi-sup-daging', 'cafe-rbsb', 'Nasi + Sup Daging', 'Nasi & Lauk', 7.5, 'Steamed white rice with slow-simmered beef soup and aromatic herbs.', 'ramen', 11, 24, 610, 26),
  makeItem('rbsb-nasi-paprik-ayam', 'cafe-rbsb', 'Nasi + Paprik Ayam', 'Nasi & Lauk', 6.5, 'Steamed white rice with savory chicken paprik, baby corn, and cauliflower.', 'ramen', 10, 26, 630, 32),
  makeItem('rbsb-nasi-paprik-daging', 'cafe-rbsb', 'Nasi + Paprik Daging', 'Nasi & Lauk', 7.5, 'Steamed white rice with tender beef paprik in rich chili-lime sauce.', 'ramen', 11, 22, 670, 23),
  makeItem('rbsb-nasi-ayam-bp', 'cafe-rbsb', 'Nasi + Ayam Blackpepper', 'Nasi & Lauk', 6.5, 'Steamed white rice paired with wok-glazed black pepper chicken.', 'ramen', 10, 26, 620, 29),
  makeItem('rbsb-nasi-daging-bp', 'cafe-rbsb', 'Nasi + Daging Blackpepper', 'Nasi & Lauk', 7.5, 'Steamed white rice paired with savory black pepper sliced beef.', 'ramen', 11, 22, 660, 24),

  // 3. TELUR & SAYUR (9 items under 'Sayur & Telur')
  makeItem('rbsb-telur-dadar', 'cafe-rbsb', 'Telur Dadar', 'Sayur & Telur', 2.0, 'Fluffy golden omelette with sliced shallots and mild red chili.', 'poke', 4, 45, 220, 39),
  makeItem('rbsb-telur-mata', 'cafe-rbsb', 'Telur Mata', 'Sayur & Telur', 1.0, 'Crispy-edged sunny-side-up fried egg.', 'poke', 3, 60, 140, 54),
  makeItem('rbsb-telur-bungkus', 'cafe-rbsb', 'Telur Bungkus', 'Sayur & Telur', 5.5, 'Omelette parcel stuffed with savory minced chicken, vegetables, and tomato gravy.', 'poke', 9, 24, 460, 22),
  makeItem('rbsb-telur-bistik', 'cafe-rbsb', 'Telur Bistik', 'Sayur & Telur', 5.5, 'Thick omelette topped with tangy minced meat and mixed peas sauce.', 'poke', 9, 24, 480, 20),
  makeItem('rbsb-sayur-sup', 'cafe-rbsb', 'Sup Sayur', 'Sayur & Telur', 5.0, 'Light clear vegetable soup with carrots, cabbage, and soft tofu.', 'poke', 7, 25, 190, 16),
  makeItem('rbsb-sayur-campur', 'cafe-rbsb', 'Sayur Campur', 'Sayur & Telur', 4.0, 'Wok-tossed mixed greens, cauliflower, baby corn, and garlic oyster sauce.', 'poke', 7, 28, 210, 24),
  makeItem('rbsb-sayur-kailan', 'cafe-rbsb', 'Kailan Ikan Masin', 'Sayur & Telur', 5.0, 'Crisp baby kailan stir-fried with aromatic salted fish and garlic.', 'poke', 8, 22, 240, 27),
  makeItem('rbsb-sayur-cendawan', 'cafe-rbsb', 'Sup Cendawan', 'Sayur & Telur', 5.0, 'Warm creamy mushroom soup seasoned with cracked pepper and herbs.', 'poke', 6, 22, 230, 18),
  makeItem('rbsb-sayur-kangkung', 'cafe-rbsb', 'Kangkung Belacan', 'Sayur & Telur', 5.0, 'Water spinach flash-fried in spicy roasted shrimp paste.', 'poke', 7, 26, 220, 31),

  // 4. MEE / BIHUN / MEGGI / KUEY TEOW (16 items)
  makeItem('rbsb-mee-goreng-biasa', 'cafe-rbsb', 'Mee / Bihun / Meggi / KT Goreng Biasa', 'Mee & Noodles', 5.0, 'Classic stir-fried noodles (choose Mee, Bihun, Meggi, or Kuey Teow) with greens & egg.', 'ramen', 9, 34, 560, 38),
  makeItem('rbsb-mee-goreng-mamak', 'cafe-rbsb', 'Mee / Bihun / Meggi / KT Goreng Mamak', 'Mee & Noodles', 6.5, 'Spiced Mamak-style wok noodles with tofu, chicken, beansprouts, and lime.', 'ramen', 10, 28, 640, 34),
  makeItem('rbsb-mee-ladna', 'cafe-rbsb', 'Mee / Bihun / Meggi / KT Ladna', 'Mee & Noodles', 8.0, 'Charred flat noodles drenched in silky white egg-drop seafood & vegetable gravy.', 'ramen', 12, 22, 680, 27),
  makeItem('rbsb-mee-kungfu', 'cafe-rbsb', 'Mee / Bihun / Meggi / KT Kungfu', 'Mee & Noodles', 8.0, 'Crispy pan-fried noodle nest smothered in rich savory egg & chicken gravy.', 'ramen', 12, 20, 710, 25),
  makeItem('rbsb-mee-rebus', 'cafe-rbsb', 'Mee / Bihun / Meggi / KT Rebus', 'Mee & Noodles', 7.0, 'Comforting tomato-spiced braised noodles with boiled egg and lime.', 'ramen', 10, 24, 590, 21),
  makeItem('rbsb-mee-hailam', 'cafe-rbsb', 'Mee / Bihun / Meggi / KT Hailam', 'Mee & Noodles', 8.0, 'Dark soy-braised Hailam noodles with chicken, prawns, and crisp choy sum.', 'ramen', 11, 22, 650, 23),
  makeItem('rbsb-mee-bandung', 'cafe-rbsb', 'Mee / Bihun / Meggi / KT Bandung', 'Mee & Noodles', 7.0, 'Rich spiced shrimp-and-peanut tomato broth noodles topped with egg.', 'ramen', 11, 22, 660, 24),
  makeItem('rbsb-mee-hongkong', 'cafe-rbsb', 'Mee / Bihun / Meggi / KT Hongkong', 'Mee & Noodles', 8.0, 'Hong Kong-style wok noodles with glossy oyster gravy and tender meats.', 'ramen', 12, 18, 670, 16),
  makeItem('rbsb-mee-kantonis', 'cafe-rbsb', 'Mee / Bihun / Meggi / KT Kantonis', 'Mee & Noodles', 8.0, 'Cantonese silky egg gravy noodles with seafood, chicken, and crisp greens.', 'ramen', 12, 20, 680, 19),
  makeItem('rbsb-mee-tomyam', 'cafe-rbsb', 'Mee / Bihun / Meggi / KT Tomyam', 'Mee & Noodles', 7.0, 'Hot and sour Thai tomyam noodle soup packed with chicken and herbs.', 'ramen', 10, 28, 560, 39),
  makeItem('rbsb-mee-sup', 'cafe-rbsb', 'Mee / Bihun / Meggi / KT Sup', 'Mee & Noodles', 6.5, 'Clear aromatic broth noodles topped with shredded chicken and fried shallots.', 'ramen', 9, 28, 510, 26),
  makeItem('rbsb-mee-mamak', 'cafe-rbsb', 'Mee / Bihun / Meggi / KT Mamak', 'Mee & Noodles', 6.5, 'Savory spiced Indian-Muslim style noodles with chili paste and lime.', 'ramen', 10, 24, 620, 22),
  makeItem('rbsb-mee-basah', 'cafe-rbsb', 'Mee / Bihun / Meggi / KT Basah', 'Mee & Noodles', 6.5, 'Saucy wet-style wok noodles simmered in dark soy and garlic.', 'ramen', 10, 26, 600, 28),
  makeItem('rbsb-char-kuey-teow', 'cafe-rbsb', 'Char Kuey Teow', 'Mee & Noodles', 6.0, 'Smoky wok-seared flat rice noodles with prawns, chives, and dark soy.', 'ramen', 9, 32, 630, 48),
  makeItem('rbsb-mee-special', 'cafe-rbsb', 'Mee / Bihun / Meggi / KT Special', 'Mee & Noodles', 8.5, 'Chef’s deluxe noodle platter loaded with chicken, prawns, squid, and fried egg.', 'ramen', 12, 20, 760, 31),
  makeItem('rbsb-mee-singapore', 'cafe-rbsb', 'Mee / Bihun / Meggi / KT Singapore', 'Mee & Noodles', 5.5, 'Light peppery white-fried noodles with egg, carrots, and spring onions.', 'ramen', 9, 25, 530, 20),

  // 5. WESTERN (5 items under 'Western & Grill')
  makeItem('rbsb-west-bolognese', 'cafe-rbsb', 'Spaghetti Bolognese', 'Western & Grill', 8.0, 'Al dente spaghetti tossed in slow-simmered beef tomato ragu & herbs.', 'pasta', 12, 24, 670, 33),
  makeItem('rbsb-west-carbonara', 'cafe-rbsb', 'Spaghetti Carbonara', 'Western & Grill', 8.0, 'Creamy parmesan and garlic spaghetti with sliced chicken strips & black pepper.', 'pasta', 12, 24, 710, 38),
  makeItem('rbsb-west-aglio-olio', 'cafe-rbsb', 'Spaghetti Aglio Olio', 'Western & Grill', 8.0, 'Extra-virgin olive oil spaghetti sautéed with roasted garlic, chili flakes, and herbs.', 'pasta', 11, 22, 610, 27),
  makeItem('rbsb-west-meatball', 'cafe-rbsb', 'Meatball Ala IKEA', 'Western & Grill', 8.0, 'Savory beef meatballs with creamy brown gravy, mashed potato, and berry jam.', 'pasta', 12, 20, 740, 41),
  makeItem('rbsb-west-chicken-chop', 'cafe-rbsb', 'Chicken Chop', 'Western & Grill', 8.0, 'Crispy golden breaded chicken cutlet with black pepper sauce, fries, and coleslaw.', 'burger', 13, 26, 820, 47),

  // 6. BURGER (10 items)
  makeItem('rbsb-burger-biasa', 'cafe-rbsb', 'Burger Ayam / Daging Biasa', 'Burgers', 4.0, 'Toasted sesame bun with grilled chicken or beef patty, lettuce, and house sauce.', 'burger', 7, 36, 480, 42),
  makeItem('rbsb-burger-special', 'cafe-rbsb', 'Burger Special', 'Burgers', 5.0, 'Juicy burger patty wrapped in a fluffy omelette layer with black pepper & chili sauce.', 'burger', 8, 32, 560, 49),
  makeItem('rbsb-burger-cheese', 'cafe-rbsb', 'Burger Cheese', 'Burgers', 5.0, 'Grilled chicken or beef patty topped with melted cheddar slice and mayo.', 'burger', 8, 30, 540, 36),
  makeItem('rbsb-burger-double', 'cafe-rbsb', 'Burger Double / Kwin', 'Burgers', 6.0, 'Double grilled patties stacked high with crisp veggies and signature sauces.', 'burger', 9, 26, 690, 33),
  makeItem('rbsb-burger-special-cheese', 'cafe-rbsb', 'Burger Special + Cheese', 'Burgers', 6.0, 'Egg-wrapped special burger layered with melted cheese slice and savory sauce.', 'burger', 9, 28, 630, 44),
  makeItem('rbsb-burger-double-plus', 'cafe-rbsb', 'Burger Double +', 'Burgers', 7.0, 'Double patty burger wrapped in fluffy egg omelette for extra bite.', 'burger', 10, 22, 760, 27),
  makeItem('rbsb-burger-special-cheese-double', 'cafe-rbsb', 'Burger Special + Cheese + Double', 'Burgers', 8.0, 'Ultimate street-style stack: double patty, omelette wrap, and melted cheese.', 'burger', 11, 20, 860, 39),
  makeItem('rbsb-burger-benjo', 'cafe-rbsb', 'Benjo', 'Burgers', 3.0, 'Classic Malaysian fried egg burger with crisp shredded cabbage and mayo.', 'burger', 5, 40, 360, 31),
  makeItem('rbsb-burger-benjo-cheese', 'cafe-rbsb', 'Benjo + Cheese', 'Burgers', 4.0, 'Warm fried egg burger topped with melted cheddar cheese slice.', 'burger', 6, 35, 420, 26),
  makeItem('rbsb-garlic-bread-soup', 'cafe-rbsb', 'Garlic Bread + Mushroom Soup', 'Burgers', 5.0, 'Toasted herb garlic bread slices served alongside warm creamy mushroom soup.', 'pasta', 7, 25, 450, 29),

  // =========================================================================
  // CAFE BIRUNI — ALBIRUNI TENDERS + AYAM GUNTING BIRUNI + MEGAPLAN CAFE
  // (Images 2, 3, 4)
  // =========================================================================
  // Image 2: Chicken Tender Albiruni + Corndog + Chicken Chop & Grill
  makeItem('biruni-tender-habanero', 'cafe-biruni', 'Set Fries Chicken Tender Harbanero', 'Chicken & Snacks', 7.0, 'Crispy golden chicken tenders glazed in spicy habanero sauce with fries & dip.', 'burger', 10, 28, 720, 46),
  makeItem('biruni-tender-korean', 'cafe-biruni', 'Set Fries Chicken Tender Korean', 'Chicken & Snacks', 7.0, 'Crunchy chicken tenders coated in sweet-spicy Korean yangnyeom glaze with fries.', 'burger', 10, 28, 730, 52),
  makeItem('biruni-tender-cheese', 'cafe-biruni', 'Set Fries Chicken Tender Cheese', 'Chicken & Snacks', 7.0, 'Crispy chicken tenders drizzled with rich nacho cheese sauce and golden fries.', 'burger', 10, 30, 760, 61),
  makeItem('biruni-tender-original', 'cafe-biruni', 'Set Fries Chicken Tender Original', 'Chicken & Snacks', 7.0, 'Classic crunchy chicken tenders served with salted fries and chili dipping sauce.', 'burger', 9, 30, 690, 41),
  makeItem('biruni-corndog-cheese', 'cafe-biruni', 'Corndog Cheese', 'Chicken & Snacks', 6.0, 'Golden crispy battered corndog topped with creamy drizzled cheddar cheese sauce.', 'burger', 7, 32, 520, 48),
  makeItem('biruni-corndog-korean', 'cafe-biruni', 'Corndog Korean', 'Chicken & Snacks', 6.0, 'Crunchy Korean street-style corndog finished with spicy-sweet sauce and cheese.', 'burger', 7, 32, 540, 44),
  makeItem('biruni-chicken-chop', 'cafe-biruni', 'Chicken Chop (Albiruni)', 'Western & Grill', 10.0, 'Crispy fried chicken chop served with savory brown gravy, butter rice, fries & salad.', 'burger', 13, 24, 860, 49),
  makeItem('biruni-chicken-chop-cheese', 'cafe-biruni', 'Chicken Chop Cheese (Albiruni)', 'Western & Grill', 10.0, 'Crispy chicken chop blanketed in creamy melted cheese sauce with rice & fries.', 'burger', 13, 24, 920, 55),
  makeItem('biruni-chicken-grill', 'cafe-biruni', 'Chicken Grill (Albiruni)', 'Western & Grill', 10.0, 'Sedap & Mengenyangkan: herb-marinated grilled chicken thigh with fries & mixed veggies.', 'burger', 14, 22, 790, 58),

  // Image 3: Ayam Gunting Biruni
  makeItem('biruni-ayam-gunting-rm5', 'cafe-biruni', 'Ayam Gunting Regular (Spicy / Ori)', 'Chicken & Snacks', 5.0, 'Rangup di luar, lembut di dalam! Crispy Taiwan-style cut chicken fillet (Spicy or Original).', 'burger', 8, 40, 490, 67),
  makeItem('biruni-ayam-gunting-rm10', 'cafe-biruni', 'Ayam Gunting Large (Spicy / Ori)', 'Chicken & Snacks', 10.0, 'Jumbo portion crispy Ayam Gunting Biruni dusted with Spicy or Original seasoning.', 'burger', 9, 32, 820, 54),
  makeItem('biruni-ayam-gunting-cheezy', 'cafe-biruni', 'Ayam Gunting Cheezy (NEW!)', 'Chicken & Snacks', 10.0, 'Best-selling large crispy Ayam Gunting drenched in warm melted cheese sauce (Spicy / Ori).', 'burger', 10, 28, 890, 72),
  makeItem('biruni-ayam-lidi', 'cafe-biruni', 'Ayam Lidi (1 Cucuk · Spicy / Ori)', 'Chicken & Snacks', 3.0, 'Crispy breaded chicken skewers fried golden on a stick — Spicy or Original.', 'burger', 6, 45, 290, 63),
  makeItem('biruni-sosej-ori', 'cafe-biruni', 'Sosej Jumbo Ori (Spicy / Ori)', 'Chicken & Snacks', 4.0, 'Crunchy battered jumbo chicken sausage dusted with Spicy or Original spice.', 'burger', 6, 36, 380, 38),
  makeItem('biruni-sosej-cheese', 'cafe-biruni', 'Sosej Jumbo Cheese (Spicy / Ori)', 'Chicken & Snacks', 5.0, 'Crispy coated jumbo sausage stuffed with oozing melted cheese center.', 'burger', 7, 34, 440, 49),

  // Image 4: Megaplan Cafe — Menu Masakan Panas (at Biruni)
  makeItem('biruni-mega-bistik-ayam', 'cafe-biruni', 'Nasi Putih + Telur Bistik (Ayam)', 'Nasi & Lauk', 7.0, 'Megaplan Cafe: steamed rice with chicken-filled omelette bistik in savory red sauce.', 'ramen', 11, 24, 690, 29),
  makeItem('biruni-mega-bungkus-ayam', 'cafe-biruni', 'Nasi Putih + Telur Bungkus (Ayam)', 'Nasi & Lauk', 7.0, 'Megaplan Cafe: steamed rice with folded omelette parcel stuffed with spiced chicken.', 'ramen', 11, 24, 670, 27),
  makeItem('biruni-mega-bistik-daging', 'cafe-biruni', 'Nasi Putih + Telur Bistik (Daging)', 'Nasi & Lauk', 7.5, 'Megaplan Cafe: steamed rice with minced beef telur bistik and mixed vegetables.', 'ramen', 12, 22, 720, 24),
  makeItem('biruni-mega-bungkus-daging', 'cafe-biruni', 'Nasi Putih + Telur Bungkus (Daging)', 'Nasi & Lauk', 7.5, 'Megaplan Cafe: steamed rice with golden omelette parcel filled with savory beef.', 'ramen', 12, 22, 700, 22),
  makeItem('biruni-mega-bujang-sup', 'cafe-biruni', 'Nasi Bujang Sup', 'Nasi & Lauk', 4.0, 'Megaplan Cafe student value meal: steamed white rice, fried egg, and warm clear soup.', 'ramen', 7, 35, 450, 45),
  makeItem('biruni-mega-bujang-tomyam', 'cafe-biruni', 'Nasi Bujang Tomyam', 'Nasi & Lauk', 4.5, 'Megaplan Cafe student value meal: steamed white rice, fried egg, and spicy tomyam broth.', 'ramen', 8, 35, 470, 51),
  makeItem('biruni-mega-lauk-ayam', 'cafe-biruni', 'Lauk Ayam Sahaja (Paprik/Merah/Kicap/Pedas)', 'Nasi & Lauk', 5.0, 'Megaplan Cafe ala-carte chicken dish cooked Paprik, Masak Merah, Kicap, or Pedas.', 'ramen', 9, 25, 390, 21),
  makeItem('biruni-mega-lauk-daging', 'cafe-biruni', 'Lauk Daging Sahaja (Paprik/Merah/Kicap/Pedas)', 'Nasi & Lauk', 5.5, 'Megaplan Cafe ala-carte beef dish cooked Paprik, Masak Merah, Kicap, or Pedas.', 'ramen', 10, 22, 430, 19),
  makeItem('biruni-mega-tomyam-ayam', 'cafe-biruni', 'Tomyam Ayam (Megaplan)', 'Nasi & Lauk', 5.5, 'Hot & sour chicken tomyam broth with cauliflower, carrots, and lemongrass.', 'ramen', 9, 25, 340, 28),
  makeItem('biruni-mega-tomyam-daging', 'cafe-biruni', 'Tomyam Daging (Megaplan)', 'Nasi & Lauk', 6.0, 'Aromatic beef tomyam soup infused with kaffir lime leaves and Thai chili.', 'ramen', 10, 22, 380, 23),
  makeItem('biruni-mega-sup-ayam', 'cafe-biruni', 'Sup Ayam (Megaplan)', 'Nasi & Lauk', 5.0, 'Comforting spiced chicken soup garnished with scallions and fried shallots.', 'ramen', 9, 25, 310, 20),
  makeItem('biruni-mega-sup-daging', 'cafe-biruni', 'Sup Daging (Megaplan)', 'Nasi & Lauk', 5.5, 'Slow-simmered tender beef broth with herbs and lime wedge.', 'ramen', 10, 22, 350, 18),
  makeItem('biruni-mega-telur-dadar', 'cafe-biruni', 'Telur Dadar (Add-on)', 'Sayur & Telur', 1.5, 'Megaplan Cafe add-on fluffy fried omelette.', 'poke', 4, 40, 210, 34),
  makeItem('biruni-mega-telur-mata', 'cafe-biruni', 'Telur Mata (Add-on)', 'Sayur & Telur', 1.0, 'Megaplan Cafe add-on sunny-side-up fried egg.', 'poke', 3, 50, 140, 48),
  makeItem('biruni-mega-nasi-putih', 'cafe-biruni', 'Nasi Putih (Add-on)', 'Sayur & Telur', 1.5, 'Extra portion of steamed fragrant white rice.', 'poke', 2, 60, 240, 42),
  makeItem('biruni-mega-kangkung-belacan', 'cafe-biruni', 'Kangkung Belacan (Megaplan)', 'Sayur & Telur', 4.0, 'Flash-fried water spinach tossed in spicy shrimp-paste chili.', 'poke', 7, 25, 200, 21),
  makeItem('biruni-mega-kangkung-biasa', 'cafe-biruni', 'Kangkung Biasa (Megaplan)', 'Sayur & Telur', 3.0, 'Light garlic stir-fried water spinach.', 'poke', 6, 25, 160, 15),
  makeItem('biruni-mega-sayur-campur', 'cafe-biruni', 'Sayur Campur (Megaplan)', 'Sayur & Telur', 3.5, 'Mixed broccoli, carrots, cauliflower, and sweet peas stir-fry.', 'poke', 7, 24, 180, 19),
  makeItem('biruni-mega-sup-sayur', 'cafe-biruni', 'Sup Sayur (Megaplan)', 'Sayur & Telur', 3.5, 'Warm clear mixed vegetable soup.', 'poke', 6, 24, 150, 14),

  // =========================================================================
  // CAFE UMAMAH, CAFE MEGA TRADING, CAFE AZDAH (CFS IIUM RM Pricing)
  // =========================================================================
  makeItem('item-matcha-oat', 'cafe-umamah', 'Iced Ceremonial Matcha Oat', 'Coffee & Tea', 6.5, 'First-harvest Uji matcha whisked over barista oat milk.', 'matcha', 4, 46, 190, 68),
  makeItem('item-butter-croissant', 'cafe-umamah', 'Cultured Butter Croissant', 'Bakery', 4.5, '27-layer sourdough laminated pastry baked fresh every hour.', 'matcha', 3, 15, 340, 53),
  makeItem('item-espresso-tonic', 'cafe-umamah', 'Cardamom Cold Brew & Pastry Set', 'Coffee & Tea', 8.9, 'Double cold-extracted roast paired with morning butter croissant.', 'matcha', 5, 14, 380, 27),
  makeItem('item-truffle-pasta', 'cafe-mega', 'Black Truffle Tagliatelle', 'Pasta', 12.5, 'Fresh egg ribbon pasta, aged Parmigiano-Reggiano, shaved black truffle.', 'pasta', 14, 12, 720, 31),
  makeItem('item-herb-alfredo', 'cafe-mega', 'Wild Mushroom Cream Pasta', 'Pasta', 10.8, 'Roasted cremini, thyme butter emulsion, cracked black pepper.', 'pasta', 13, 16, 640, 18),
  makeItem('item-salmon-poke', 'cafe-azdah', 'Atlantic Salmon Avocado Poke', 'Bowls', 13.5, 'Fresh salmon, edamame, pickled ginger, yuzu ponzu over sushi rice.', 'poke', 9, 19, 560, 38),
  makeItem('item-azdah-matcha', 'cafe-azdah', 'Azdah Iced Matcha & Croissant', 'Coffee & Tea', 7.5, 'Chilled ceremonial matcha paired with warm flaky butter pastry.', 'matcha', 5, 20, 410, 24),
];
