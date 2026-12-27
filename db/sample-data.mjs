// Made-up sample data. No real people or restaurants.

// Fixed ID of the sample customer whose orders can be reviewed. Matches lib/customer.ts.
export const SAMPLE_CUSTOMER = {
  id: "00000000-0000-4000-8000-000000000001",
  firstName: "Asha",
};

export const reviewers = [
  "Rohan", "Meera", "Kabir", "Ananya", "Vikram", "Farah", "Arjun", "Nisha",
  "Dev", "Priya", "Imran", "Leela", "Joseph", "Tara", "Sanjay", "Ritu",
  "Neel", "Zoya", "Karthik", "Divya", "Aman", "Pooja", "Rahul", "Isha",
];

// ratings: how many 5, 4, 3, 2 and 1 star reviews to create.
export const restaurants = [
  { name: "Copper Handi", cuisine: "North Indian", area: "Indiranagar", image: "curry", price: 700, minutes: 34, ratings: [19, 9, 3, 1, 1],
    menu: [["Butter chicken", "Tandoori chicken in tomato and butter gravy", 360], ["Paneer lababdar", "Paneer in a creamy onion and tomato gravy", 310], ["Dal makhani", "Black lentils simmered overnight", 260], ["Garlic naan", "Baked in the tandoor", 70]] },
  { name: "Tawa Junction", cuisine: "South Indian", area: "Jayanagar", image: "idli", price: 300, minutes: 22, ratings: [24, 8, 2, 0, 0],
    menu: [["Masala dosa", "Crisp dosa with spiced potato", 110], ["Ghee podi idli", "Idli tossed in ghee and gunpowder", 95], ["Medu vada", "Two vadas with sambar and chutney", 80], ["Filter coffee", "Served hot", 45]] },
  { name: "Dum & Degchi", cuisine: "Biryani", area: "Koramangala", image: "biryani", price: 600, minutes: 38, ratings: [14, 10, 6, 3, 1],
    menu: [["Chicken dum biryani", "Long-grain rice, slow cooked with chicken", 320], ["Mutton biryani", "Tender mutton, saffron and fried onion", 420], ["Vegetable biryani", "Seasonal vegetables and mint", 260], ["Mirchi ka salan", "Green chilli and peanut curry", 120]] },
  { name: "Slow Crust", cuisine: "Pizza", area: "HSR Layout", image: "pizza", price: 900, minutes: 31, ratings: [12, 11, 4, 2, 0],
    menu: [["Margherita", "Tomato, mozzarella and basil", 390], ["Pepperoni", "Pork pepperoni and mozzarella", 520], ["Mushroom and thyme", "Roasted mushrooms, garlic cream", 460], ["Garlic bread", "With a tomato dip", 180]] },
  { name: "Bun Theory", cuisine: "Burgers", area: "Whitefield", image: "burger", price: 650, minutes: 27, ratings: [6, 7, 7, 5, 3],
    menu: [["Classic chicken burger", "Grilled chicken, lettuce and pickles", 260], ["Double cheeseburger", "Two patties and cheddar", 340], ["Crispy paneer burger", "Paneer, slaw and chilli mayo", 240], ["Loaded fries", "Cheese sauce and jalapeños", 190]] },
  { name: "Kumo Rolls", cuisine: "Japanese", area: "Lavelle Road", image: "sushi", price: 1600, minutes: 42, ratings: [10, 4, 2, 1, 0],
    menu: [["Salmon nigiri", "Four pieces", 560], ["Prawn tempura roll", "Eight pieces with spicy mayo", 620], ["Avocado roll", "Eight pieces", 430], ["Miso soup", "Tofu, wakame and spring onion", 190]] },
  { name: "Lantern Lane", cuisine: "Chinese", area: "Church Street", image: "chinese", price: 800, minutes: 29, ratings: [4, 6, 5, 6, 4],
    menu: [["Chicken dumplings", "Six, steamed", 290], ["Hakka noodles", "Wok-tossed vegetables", 240], ["Chilli paneer", "Peppers and dark soy", 280], ["Egg fried rice", "With spring onion", 230]] },
  { name: "Green Ladle", cuisine: "Salads and bowls", area: "Sadashivanagar", image: "salad", price: 750, minutes: 25, ratings: [9, 9, 3, 0, 0],
    menu: [["Chickpea bowl", "Chickpeas, avocado and greens", 340], ["Grilled chicken bowl", "Brown rice, chicken and slaw", 390], ["Beetroot salad", "Beetroot, orange and walnuts", 310], ["Cold-pressed orange", "No added sugar", 150]] },
  { name: "Sugar Parade", cuisine: "Desserts", area: "Malleshwaram", image: "donuts", price: 400, minutes: 20, ratings: [13, 8, 5, 1, 1],
    menu: [["Sprinkle doughnut", "Chocolate glaze and rainbow sprinkles", 120], ["Dark chocolate doughnut", "Filled with ganache", 140], ["Mango cheesecake", "One slice", 220], ["Box of six", "Pick of the day", 620]] },
  { name: "Taco Mitra", cuisine: "Mexican", area: "Bellandur", image: "tacos", price: 700, minutes: 24, ratings: [2, 2, 0, 0, 0],
    menu: [["Chicken tacos", "Three, with salsa and lime", 320], ["Bean tacos", "Three, with black beans and corn", 270], ["Nachos", "Cheese, salsa and sour cream", 250]] },
  { name: "Ember & Skewer", cuisine: "Barbecue", area: "Frazer Town", image: "grill", price: 1100, minutes: 36, ratings: [0, 0, 0, 0, 0],
    menu: [["Mixed grill", "Chicken, lamb and vegetables", 640], ["Lamb skewers", "Cumin and chilli", 480], ["Smoked corn", "Butter and lime", 160]] },
];

// Index 0 is unused; index n holds comments for n stars.
export const comments = [
  [],
  ["Arrived cold and the packaging had leaked everywhere.", "Not what I ordered, and it tasted stale.", "Far too salty to finish.", "Undercooked. I had to throw it away."],
  ["Bland compared with last time.", "Small portion for the price.", "Oily, and the sides were soggy.", "Fine for one bite, then too greasy.", "The main was lukewarm and dry."],
  ["Good taste, portion was small.", "Decent, but nothing I would go out of my way for.", "Half the order was great, the other half was average.", "Okay for a weekday dinner.", "Nice flavour, a bit too spicy for us.", "Better when eaten straight away."],
  ["Really good, just a little heavy on the oil.", "Solid choice. Would order again.", "Fresh and filling.", "Great flavour, packaging could be better.", "Consistent every time I order.", "Generous portions and still warm.", "Lovely food, though the sides were forgettable.", "Family liked it. The kids finished everything."],
  ["Fresh, hot and well packed.", "Best I have had in this part of the city.", "Exactly as described and full of flavour.", "My new Friday order.", "Everything tasted freshly made.", "Perfectly cooked and not greasy at all.", "Ordered for six people and everyone asked where it was from.", "Third time ordering and it is still excellent.", "Great value for how much you get.", "Travelled well, still crisp when I opened it."],
];
