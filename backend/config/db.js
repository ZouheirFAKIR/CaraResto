const mysql = require("mysql2/promise");

const db = mysql.createPool({
    host: process.env.DB_HOST,
    port: process.env.DB_PORT,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    dateStrings: true,

    ...(process.env.DB_SSL_CA ? {
        ssl: {
            ca: process.env.DB_SSL_CA.replace(/\\n/g, "\n"),
            rejectUnauthorized: true
        }
    } : {})
});

module.exports = db;