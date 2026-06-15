import dotenv from "dotenv";
import app from "./src/index.js";
import connectDB from "./src/config/db.js";

dotenv.config();
const PORT = process.env.PORT || 5000;

connectDB()
  .then(() => {
    app.listen(PORT, () => {
      console.log(`=================================`);
      console.log(`🛡️  Blackhole API Server   `);
      console.log(`=================================`);
      console.log(`🟢 Mode: ${process.env.NODE_ENV}`);
      console.log(`🚀 Server is running on port: ${PORT}`);
      console.log(`🔗 Local URL: http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.log("Database connection failed!", err);
  });
