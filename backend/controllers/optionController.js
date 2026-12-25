// Options de reservation : une option sans prix n'est pas proposee.
const { action } = require("../services/transaction");

const listerOptions = action(async (req, conn) => {
    const [r] = await conn.query(
        "SELECT idOption, nom, prix FROM option_location WHERE actif = TRUE AND prix IS NOT NULL ORDER BY idOption"
    );
    return { data: r };
});
module.exports = { listerOptions };
