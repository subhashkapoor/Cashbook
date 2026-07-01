import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const business = await prisma.business.create({ data: { name: "Sevenfold" } });

  const [travel, materials, labour, misc] = await Promise.all(
    ["Travel", "Materials", "Labour", "Miscellaneous"].map((name) =>
      prisma.category.create({ data: { name, businessId: business.id } })
    )
  );

  await prisma.customFieldDefinition.create({ data: { label: "Site Name", businessId: business.id } });

  const passwordHash = await bcrypt.hash("password123", 10);

  const admin = await prisma.user.create({
    data: {
      name: "Subhash Kapoor",
      email: "subhash@sevenfold.test",
      passwordHash,
      role: "PRIMARY_ADMIN",
      businessId: business.id,
    },
  });

  const ravi = await prisma.user.create({
    data: { name: "Ravi Kumar", email: "ravi@sevenfold.test", passwordHash, role: "EMPLOYEE", businessId: business.id },
  });

  const meeta = await prisma.user.create({
    data: { name: "Meeta", email: "meeta@sevenfold.test", passwordHash, role: "EMPLOYEE", businessId: business.id },
  });

  // A pending invitee who hasn't accepted yet — shows up in the Team screen under Pending Invitations.
  const painter = await prisma.user.create({
    data: { name: "Painter", phone: "+919720312964", role: "EMPLOYEE", businessId: business.id, isPending: true },
  });
  await prisma.invitation.create({ data: { businessId: business.id, userId: painter.id } });

  const goaTrip = await prisma.book.create({
    data: {
      name: "Goa Trip",
      businessId: business.id,
      createdById: admin.id,
      members: {
        create: [
          { userId: admin.id, role: "ADMIN" },
          { userId: ravi.id, role: "EMPLOYEE" },
        ],
      },
    },
  });

  const renovation = await prisma.book.create({
    data: {
      name: "Home Renovation",
      businessId: business.id,
      createdById: admin.id,
      members: {
        create: [
          { userId: admin.id, role: "ADMIN" },
          { userId: meeta.id, role: "EMPLOYEE" },
        ],
      },
    },
  });

  await prisma.entry.createMany({
    data: [
      {
        bookId: goaTrip.id,
        type: "CASH_IN",
        amountPaise: 5000000,
        note: "Trip fund collected from everyone",
        paymentMode: "UPI",
        createdById: admin.id,
      },
      {
        bookId: goaTrip.id,
        type: "CASH_OUT",
        amountPaise: 1200000,
        note: "Flight tickets",
        paymentMode: "UPI",
        categoryId: travel.id,
        createdById: admin.id,
      },
      {
        bookId: goaTrip.id,
        type: "CASH_OUT",
        amountPaise: 800000,
        note: "Resort booking advance",
        paymentMode: "Bank Transfer",
        categoryId: misc.id,
        createdById: ravi.id,
      },
      {
        bookId: renovation.id,
        type: "CASH_IN",
        amountPaise: 20000000,
        note: "Renovation budget",
        paymentMode: "Bank Transfer",
        createdById: admin.id,
      },
      {
        bookId: renovation.id,
        type: "CASH_OUT",
        amountPaise: 6500000,
        note: "Cement and tiles",
        paymentMode: "Cash",
        categoryId: materials.id,
        customFields: JSON.stringify({ "Site Name": "Paramount House" }),
        createdById: meeta.id,
      },
      {
        bookId: renovation.id,
        type: "CASH_OUT",
        amountPaise: 4000000,
        note: "Carpenter labour charges",
        paymentMode: "Cash",
        categoryId: labour.id,
        customFields: JSON.stringify({ "Site Name": "Paramount House" }),
        createdById: admin.id,
      },
    ],
  });

  console.log("Seed complete.");
  console.log("Primary admin login: subhash@sevenfold.test / password123");
  console.log("Employee login: ravi@sevenfold.test / password123");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
