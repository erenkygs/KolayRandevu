import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  const passwordHash = await bcrypt.hash("password123", 10);

  const business = await prisma.business.upsert({
    where: { slug: "berber-ahmet" },
    update: {},
    create: {
      name: "Berber Ahmet",
      slug: "berber-ahmet",
      phone: "0555 000 00 00",
      address: "Atatürk Cad. No:1, İstanbul",
    },
  });

  await prisma.user.upsert({
    where: { email: "ahmet@ustamrandevu.test" },
    update: {},
    create: {
      businessId: business.id,
      email: "ahmet@ustamrandevu.test",
      passwordHash,
      name: "Ahmet Usta",
      role: "OWNER",
    },
  });

  const staff1 = await prisma.staff.create({
    data: { businessId: business.id, name: "Ahmet Usta", phone: "0555 000 00 01" },
  });
  const staff2 = await prisma.staff.create({
    data: { businessId: business.id, name: "Mehmet Kalfa", phone: "0555 000 00 02" },
  });

  const haircut = await prisma.service.create({
    data: {
      businessId: business.id,
      name: "Saç Kesimi",
      durationMinutes: 30,
      price: 300,
      staff: { connect: [{ id: staff1.id }, { id: staff2.id }] },
    },
  });
  await prisma.service.create({
    data: {
      businessId: business.id,
      name: "Sakal Tıraşı",
      durationMinutes: 20,
      price: 150,
      staff: { connect: [{ id: staff1.id }] },
    },
  });
  await prisma.service.create({
    data: {
      businessId: business.id,
      name: "Saç + Sakal",
      durationMinutes: 45,
      price: 400,
      staff: { connect: [{ id: staff1.id }, { id: staff2.id }] },
    },
  });

  for (let day = 1; day <= 6; day += 1) {
    await prisma.workingHours.create({
      data: { businessId: business.id, dayOfWeek: day, startTime: "09:00", endTime: "19:00" },
    });
  }

  const customer = await prisma.customer.create({
    data: { businessId: business.id, name: "Test Müşteri", phone: "0555 111 22 33" },
  });

  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  tomorrow.setHours(10, 0, 0, 0);

  await prisma.appointment.create({
    data: {
      businessId: business.id,
      staffId: staff1.id,
      serviceId: haircut.id,
      customerId: customer.id,
      startTime: tomorrow,
      endTime: new Date(tomorrow.getTime() + haircut.durationMinutes * 60_000),
      status: "CONFIRMED",
    },
  });

  console.log("Seed tamamlandı. Giriş: ahmet@ustamrandevu.test / password123");
  console.log(`Halka açık randevu sayfası: /business/${business.slug}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
