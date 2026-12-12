import bcrypt from "bcryptjs";
import { User } from "../models/User.js";
import { Item } from "../models/Item.js";
import { Claim } from "../models/Claim.js";
import { Notification } from "../models/Notification.js";

export async function seedDatabase({ reset = false } = {}) {
  if (reset) {
    await Promise.all([
      Notification.deleteMany({}),
      Claim.deleteMany({}),
      Item.deleteMany({}),
      User.deleteMany({}),
    ]);
  }

  const existingUsers = await User.countDocuments();
  if (existingUsers > 0 && !reset) {
    return { seeded: false, reason: "Database already contains users" };
  }

  const passwordHash = await bcrypt.hash("Campus123!", 10);

  const [student, staff] = await User.create([
    {
      name: "Jordan Lee",
      email: "student@campusfind.demo",
      phone: "+1 (555) 018-2940",
      role: "student",
      campus: "Northwood University",
      memberSince: "September 2025",
      passwordHash,
    },
    {
      name: "Morgan Rivera",
      email: "staff@campusfind.demo",
      phone: "+1 (555) 018-2941",
      role: "staff",
      campus: "Northwood University",
      memberSince: "August 2024",
      passwordHash,
    },
  ]);

  await Item.create([
    {
      code: "L-2048",
      kind: "lost",
      name: "Blue Hydro Flask",
      category: "Accessories",
      description: "Insulated bottle with a small mountain sticker.",
      brand: "Hydro Flask",
      colour: "Ocean blue",
      location: "North Library, 2nd floor",
      date: "2026-10-24",
      time: "14:30",
      status: "Searching",
      contact: student.email,
      image:
        "https://images.unsplash.com/photo-1602143407151-7111542de6e8?auto=format&fit=crop&w=700&q=80",
      reportedBy: student._id,
    },
    {
      code: "L-2041",
      kind: "lost",
      name: "Wireless Earbuds",
      category: "Electronics",
      description: "White earbuds in a matte charging case.",
      brand: "Apple",
      colour: "White",
      location: "Engineering Block",
      date: "2026-10-21",
      time: "11:00",
      status: "Matched",
      contact: student.email,
      image:
        "https://images.unsplash.com/photo-1606220945770-b5b6c2c55bf1?auto=format&fit=crop&w=700&q=80",
      reportedBy: student._id,
    },
    {
      code: "L-2034",
      kind: "lost",
      name: "Green Notebook",
      category: "Books & Notes",
      description: "A5 ruled notebook, initials on the inside cover.",
      brand: "Moleskine",
      colour: "Forest green",
      location: "Cafeteria",
      date: "2026-10-18",
      time: "12:15",
      status: "Searching",
      contact: student.email,
      image:
        "https://images.unsplash.com/photo-1531346878377-a5be20888e57?auto=format&fit=crop&w=700&q=80",
      reportedBy: student._id,
    },
  ]);

  const foundItems = await Item.create([
    {
      code: "F-3982",
      kind: "found",
      name: "Blue insulated bottle",
      category: "Accessories",
      description: "Blue metal water bottle, mountain decal on the side.",
      brand: "Hydro Flask",
      colour: "Blue",
      location: "North Library",
      date: "2026-10-25",
      time: "15:10",
      status: "Available",
      storage: "Student Services, shelf A3",
      secretQuestion: "What sticker is on the side of the bottle?",
      secretAnswer: "Small mountain decal",
      image:
        "https://images.unsplash.com/photo-1602143407151-7111542de6e8?auto=format&fit=crop&w=700&q=80",
      reportedBy: staff._id,
    },
    {
      code: "F-3976",
      kind: "found",
      name: "White wireless earbuds",
      category: "Electronics",
      description: "Earbuds and charging case found near the study area.",
      brand: "Apple",
      colour: "White",
      location: "Engineering Block, Lab 2",
      date: "2026-10-23",
      time: "09:45",
      status: "Claim pending",
      storage: "IT Help Desk",
      secretQuestion: "What is the Bluetooth device name?",
      secretAnswer: "Jordan's AirPods",
      image:
        "https://images.unsplash.com/photo-1606220945770-b5b6c2c55bf1?auto=format&fit=crop&w=700&q=80",
      reportedBy: staff._id,
    },
    {
      code: "F-3968",
      kind: "found",
      name: "Green ruled notebook",
      category: "Books & Notes",
      description: "Green A5 notebook left on a cafeteria table.",
      brand: "Moleskine",
      colour: "Green",
      location: "Cafeteria",
      date: "2026-10-19",
      time: "13:20",
      status: "Available",
      storage: "Student Services, shelf B1",
      secretQuestion: "What initials are written on the inside cover?",
      secretAnswer: "J.L.",
      image:
        "https://images.unsplash.com/photo-1531346878377-a5be20888e57?auto=format&fit=crop&w=700&q=80",
      reportedBy: staff._id,
    },
    {
      code: "F-3955",
      kind: "found",
      name: "Campus ID card",
      category: "Keys & Cards",
      description: "Northwood University student ID card found near the main quad.",
      brand: "Northwood",
      colour: "Blue & White",
      location: "Main Quad",
      date: "2026-10-15",
      time: "10:00",
      status: "Claim approved",
      storage: "Campus Security Desk",
      secretQuestion: "What are the last 4 digits of the student ID?",
      secretAnswer: "4821",
      image:
        "https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?auto=format&fit=crop&w=700&q=80",
      reportedBy: staff._id,
    },
  ]);

  const earbudsItem = foundItems.find((i) => i.code === "F-3976");
  const idCardItem = foundItems.find((i) => i.code === "F-3955");

  await Claim.create([
    {
      code: "C-1107",
      itemRef: earbudsItem._id,
      itemCode: earbudsItem.code,
      itemName: "Wireless earbuds",
      image: earbudsItem.image,
      claimant: student._id,
      claimantName: student.name,
      claimantEmail: student.email,
      status: "Pending",
      verification: "Awaiting review",
      submitted: "Oct 24, 2026",
    },
    {
      code: "C-1089",
      itemRef: idCardItem._id,
      itemCode: idCardItem.code,
      itemName: "Campus ID card",
      image: idCardItem.image,
      claimant: student._id,
      claimantName: student.name,
      claimantEmail: student.email,
      status: "Approved",
      verification: "Verified",
      submitted: "Oct 16, 2026",
      reviewedBy: staff._id,
    },
  ]);

  await Notification.create([
    {
      user: student._id,
      title: "We found a possible match",
      body: "A blue insulated bottle looks like your lost Hydro Flask.",
      icon: "match",
      unread: true,
      relatedItemCode: "F-3982",
      displayTime: "12 min ago",
    },
    {
      user: student._id,
      title: "Claim request received",
      body: "Your claim for Wireless earbuds is being reviewed.",
      icon: "claim",
      unread: true,
      relatedItemCode: "F-3976",
      displayTime: "2 hours ago",
    },
    {
      user: student._id,
      title: "Report updated",
      body: "Your Green Notebook report is still searching.",
      icon: "report",
      unread: false,
      relatedItemCode: "L-2034",
      displayTime: "Yesterday",
    },
    {
      user: staff._id,
      title: "New claim awaiting review",
      body: "Jordan Lee submitted a claim for White wireless earbuds (F-3976).",
      icon: "claim",
      unread: true,
      relatedItemCode: "F-3976",
      displayTime: "2 hours ago",
    },
  ]);

  return { seeded: true };
}
