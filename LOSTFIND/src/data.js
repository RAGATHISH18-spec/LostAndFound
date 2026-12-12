export const seedLostItems = [
  { id: "L-2048", name: "Blue Hydro Flask", category: "Accessories", description: "Insulated bottle with a small mountain sticker.", brand: "Hydro Flask", colour: "Ocean blue", location: "North Library, 2nd floor", date: "2026-10-24", time: "2:30 PM", status: "Searching", image: "https://images.unsplash.com/photo-1602143407151-7111542de6e8?auto=format&fit=crop&w=700&q=80" },
  { id: "L-2041", name: "Wireless Earbuds", category: "Electronics", description: "White earbuds in a matte charging case.", brand: "Apple", colour: "White", location: "Engineering Block", date: "2026-10-21", time: "11:00 AM", status: "Matched", image: "https://images.unsplash.com/photo-1606220945770-b5b6c2c55bf1?auto=format&fit=crop&w=700&q=80" },
  { id: "L-2034", name: "Green Notebook", category: "Books & Notes", description: "A5 ruled notebook, initials on the inside cover.", brand: "Moleskine", colour: "Forest green", location: "Cafeteria", date: "2026-10-18", time: "12:15 PM", status: "Searching", image: "https://images.unsplash.com/photo-1531346878377-a5be20888e57?auto=format&fit=crop&w=700&q=80" },
];

export const seedFoundItems = [
  { id: "F-3982", name: "Blue insulated bottle", category: "Accessories", description: "Blue metal water bottle, mountain decal on the side.", brand: "Hydro Flask", colour: "Blue", location: "North Library", date: "2026-10-25", time: "3:10 PM", status: "Available", storage: "Student Services, shelf A3", image: "https://images.unsplash.com/photo-1602143407151-7111542de6e8?auto=format&fit=crop&w=700&q=80", match: 96 },
  { id: "F-3976", name: "White wireless earbuds", category: "Electronics", description: "Earbuds and charging case found near the study area.", brand: "Apple", colour: "White", location: "Engineering Block, Lab 2", date: "2026-10-23", time: "9:45 AM", status: "Claim pending", storage: "IT Help Desk", image: "https://images.unsplash.com/photo-1606220945770-b5b6c2c55bf1?auto=format&fit=crop&w=700&q=80", match: 89 },
  { id: "F-3968", name: "Green ruled notebook", category: "Books & Notes", description: "Green A5 notebook left on a cafeteria table.", brand: "Moleskine", colour: "Green", location: "Cafeteria", date: "2026-10-19", time: "1:20 PM", status: "Available", storage: "Student Services, shelf B1", image: "https://images.unsplash.com/photo-1531346878377-a5be20888e57?auto=format&fit=crop&w=700&q=80", match: 82 },
];

export const seedClaims = [
  { id: "C-1107", item: "Wireless earbuds", itemId: "F-3976", submitted: "Oct 24, 2026", status: "Pending", verification: "Awaiting review", image: seedFoundItems[1].image },
  { id: "C-1089", item: "Campus ID card", itemId: "F-3955", submitted: "Oct 16, 2026", status: "Approved", verification: "Verified", image: "https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?auto=format&fit=crop&w=700&q=80" },
];

export const seedNotifications = [
  { id: 1, title: "We found a possible match", body: "A blue insulated bottle looks like your lost Hydro Flask.", time: "12 min ago", unread: true, icon: "match" },
  { id: 2, title: "Claim request received", body: "Your claim for Wireless earbuds is being reviewed.", time: "2 hours ago", unread: true, icon: "claim" },
  { id: 3, title: "Report updated", body: "Your Green Notebook report is still searching.", time: "Yesterday", unread: false, icon: "report" },
];

export const monthlyReports = [
  { month: "Jun", found: 18, returned: 12 },
  { month: "Jul", found: 24, returned: 16 },
  { month: "Aug", found: 19, returned: 14 },
  { month: "Sep", found: 31, returned: 23 },
  { month: "Oct", found: 28, returned: 21 },
  { month: "Nov", found: 35, returned: 27 },
];
