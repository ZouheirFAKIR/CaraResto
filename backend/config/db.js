const mysql = require("mysql2/promise");

const isVercel = process.env.VERCEL === "1";

if (isVercel && !process.env.DB_SSL_CA) {
    throw new Error("DB_SSL_CA manquant sur Vercel");
}

const db = mysql.createPool({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    dateStrings: true,

    ssl: isVercel
        ? {
              ca: process.env.DB_SSL_CA.replace(/\\n/g, "\n"),
              rejectUnauthorized: true
          }
        : undefined
});

console.log("MySQL SSL active:", isVercel);

module.exports = db;
