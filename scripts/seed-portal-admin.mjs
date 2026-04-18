import bcrypt from "bcryptjs";
import { MongoClient } from "mongodb";

const mongoUri = process.env.MONGODB_URI;
const databaseName = process.env.MONGODB_DB_NAME || "fezaWebsite";
const adminEmail = process.env.PORTAL_ADMIN_EMAIL?.trim().toLowerCase();
const adminPassword = process.env.PORTAL_ADMIN_PASSWORD;
const adminFullName = process.env.PORTAL_ADMIN_FULL_NAME?.trim() || "Portal Admin";

if (!mongoUri) {
  console.error("MONGODB_URI must be set before creating a portal admin account.");
  process.exit(1);
}

if (!adminEmail || !adminPassword) {
  console.error("PORTAL_ADMIN_EMAIL and PORTAL_ADMIN_PASSWORD must be set before creating a portal admin account.");
  process.exit(1);
}

const adminClientId = `admin-${adminEmail.replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "account"}`;
const now = new Date();

const client = new MongoClient(mongoUri, {
  maxPoolSize: 5,
  retryWrites: true,
});

try {
  await client.connect();

  const database = client.db(databaseName);
  const users = database.collection("portalUsers");
  const passwordHash = await bcrypt.hash(adminPassword, 12);

  await users.updateOne(
    { emailLower: adminEmail },
    {
      $set: {
        email: adminEmail,
        emailLower: adminEmail,
        fullName: adminFullName,
        clientId: adminClientId,
        role: "admin",
        passwordHash,
        updatedAt: now,
      },
      $setOnInsert: {
        createdAt: now,
      },
    },
    { upsert: true },
  );

  console.log("Portal admin account created or updated successfully.");
  console.log(`Email: ${adminEmail}`);
  console.log(`Name: ${adminFullName}`);
  console.log("The password was hashed before storing it in MongoDB.");
} catch (error) {
  console.error("Portal admin seed failed.", error);
  process.exitCode = 1;
} finally {
  await client.close();
}