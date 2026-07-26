require("dotenv").config();
const mongoose = require("mongoose");
const Client = require("../models/Client");

const counterSchema = new mongoose.Schema({
  _id: { type: String, required: true },
  seq: { type: Number, default: 0 },
});
const Counter = mongoose.models.Counter || mongoose.model("Counter", counterSchema);

async function main() {
  const uri = process.env.MONGO_URI || process.env.MONGODB_URI;
  if (!uri) {
    throw new Error("MONGO_URI or MONGODB_URI environment variable is required.");
  }

  console.log("Connecting to MongoDB...");
  await mongoose.connect(uri);

  // Find all clients with legacy or altered file numbers starting with FB-CLIENT-
  const alteredClients = await Client.find({ fileNo: /^FB-CLIENT-/ });
  console.log(`Found ${alteredClients.length} client(s) with FB-CLIENT- file number format.`);

  for (const client of alteredClients) {
    const oldFileNo = client.fileNo;
    const match = oldFileNo.match(/^FB-CLIENT-(\d+)$/);
    let newFileNo;

    if (oldFileNo === "FB-CLIENT-0012") {
      // Specific fix for the altered record FB-CLIENT-0012 -> FB/CL/112
      newFileNo = "FB/CL/112";
    } else if (match) {
      const num = Number(match[1]);
      // If sequence is 12 (from padStart 0012), map to 112, otherwise FB/CL/<num>
      const seqNum = num === 12 ? 112 : num;
      newFileNo = `FB/CL/${seqNum}`;
    } else {
      newFileNo = oldFileNo.replace(/^FB-CLIENT-/, "FB/CL/");
    }

    client.fileNo = newFileNo;
    await client.save();
    console.log(`Migrated client '${client.legalName}' fileNo: ${oldFileNo} -> ${newFileNo}`);
  }

  // Calculate highest numeric sequence across all clients
  const allClients = await Client.find({ fileNo: /^FB\/CL\/\d+$/ }).select("fileNo").lean();
  let maxSeq = 0;
  for (const c of allClients) {
    const match = c.fileNo.match(/^FB\/CL\/(\d+)$/);
    if (match) {
      const num = Number(match[1]);
      if (num > maxSeq) maxSeq = num;
    }
  }

  if (maxSeq > 0) {
    await Counter.updateOne(
      { _id: "clientFileNo" },
      { $max: { seq: maxSeq } },
      { upsert: true }
    );
    console.log(`Updated clientFileNo counter sequence floor to: ${maxSeq}`);
  }

  console.log("Migration completed successfully.");
}

main()
  .catch((error) => {
    console.error("Migration error:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
